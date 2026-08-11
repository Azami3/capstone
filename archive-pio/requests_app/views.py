import logging

from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Count, Q
from django.db.models.functions import TruncMonth
from django.http import HttpResponse
from django.utils import timezone
from .models import (Requester, Status, Platform, Request,
                     Approval, Attachment, Publication, ProcessingLog)
from .serializers import (RequesterSerializer, StatusSerializer,
                          PlatformSerializer, RequestSerializer,
                          ApprovalSerializer, AttachmentSerializer,
                          PublicationSerializer, ProcessingLogSerializer)
from logs.utils import log_action
from notifications.models import Notification
from notifications.utils import send_notification
from django.contrib.auth import get_user_model
from users.permissions import IsStaffOrAdmin, IsOwnerOrStaff
import openpyxl

logger = logging.getLogger(__name__)
from openpyxl.styles import Font, Alignment
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from io import BytesIO

User = get_user_model()


class RequesterViewSet(viewsets.ModelViewSet):
    queryset = Requester.objects.all()
    serializer_class = RequesterSerializer

    def initialize_request(self, request, *args, **kwargs):
        if getattr(self, 'action', None) is None and request.method == 'POST':
            self.action = 'create'
        return super().initialize_request(request, *args, **kwargs)

    def get_authenticators(self):
        if getattr(self, 'action', None) == 'create':
            return []
        return super().get_authenticators()

    def get_permissions(self):
        if getattr(self, 'action', None) == 'create':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = Requester.objects.all()
        if not user.is_authenticated:
            return queryset.none()
        # Citizens only see their own information
        if hasattr(user, 'role') and user.role and user.role.role_name == 'citizen':
            return queryset.filter(email=user.email)
        return queryset

    def perform_create(self, serializer):
        instance = serializer.save()
        if self.request.user.is_authenticated:
            log_action(self.request.user, 'CREATE REQUESTER',
                       f'Added requester: {instance.agency_name}')

    def perform_update(self, serializer):
        instance = serializer.save()
        if self.request.user.is_authenticated:
            log_action(self.request.user, 'UPDATE REQUESTER',
                       f'Updated requester: {instance.agency_name}')

    def perform_destroy(self, instance):
        if self.request.user.is_authenticated:
            log_action(self.request.user, 'DELETE REQUESTER',
                       f'Deleted requester: {instance.agency_name}')
        instance.delete()

    @action(detail=False, methods=['get'], permission_classes=[permissions.AllowAny])
    def barangays(self, request):
        """
        Returns the barangay code/display list for frontend registration and forms.
        """
        barangay_choices = Requester._meta.get_field('barangay').choices
        return Response([
            {'value': code, 'label': label}
            for code, label in barangay_choices
        ])


class StatusViewSet(viewsets.ModelViewSet):
    queryset = Status.objects.all()
    serializer_class = StatusSerializer
    permission_classes = [permissions.IsAuthenticated]


class PlatformViewSet(viewsets.ModelViewSet):
    queryset = Platform.objects.all()
    serializer_class = PlatformSerializer
    permission_classes = [permissions.IsAuthenticated]


class RequestViewSet(viewsets.ModelViewSet):
    queryset = Request.objects.all()
    serializer_class = RequestSerializer

    def initialize_request(self, request, *args, **kwargs):
        if getattr(self, 'action', None) is None and request.method == 'POST':
            self.action = 'create'
        return super().initialize_request(request, *args, **kwargs)

    def get_authenticators(self):
        if getattr(self, 'action', None) == 'create':
            return []
        return super().get_authenticators()

    def get_permissions(self):
        if getattr(self, 'action', None) == 'create':
            return [permissions.AllowAny()]
        return [IsOwnerOrStaff()]

    def get_queryset(self):
        queryset = Request.objects.all().order_by('-submitted_at')
        user = self.request.user
        if not user.is_authenticated:
            return queryset.none()
        request_type = self.request.query_params.get('request_type')
        status = self.request.query_params.get('status')
        search = self.request.query_params.get('search')
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')

        # Citizens only see their own requests
        if hasattr(user, 'role') and user.role and user.role.role_name == 'citizen':
            queryset = queryset.filter(requester__email=user.email)

        if request_type:
            queryset = queryset.filter(request_type=request_type)
        if status:
            queryset = queryset.filter(status__status_name=status)
        if search:
            queryset = queryset.filter(details__icontains=search)
        if date_from:
            queryset = queryset.filter(submitted_at__date__gte=date_from)
        if date_to:
            queryset = queryset.filter(submitted_at__date__lte=date_to)

        return queryset

    def perform_create(self, serializer):
        status_obj = serializer.validated_data.get('status')
        if not status_obj:
            status_obj = Status.objects.filter(status_name__iexact='pending').first()
            if not status_obj:
                status_obj = Status.objects.create(status_name='pending')

        instance = serializer.save(status=status_obj)

        # Notify admin users when a new request is submitted.
        admin_users = User.objects.filter(
            Q(is_staff=True)
            | Q(is_superuser=True)
            | Q(role__role_name__in=['staff', 'admin', 'administrator', 'superadmin'])
        ).distinct()
        for admin_user in admin_users:
            try:
                Notification.objects.create(
                    user=admin_user,
                    message=f'New request #{instance.request_id} has been submitted and is awaiting review.',
                    notification_type='request_submitted'
                )
            except Exception as e:
                logger.exception('Failed to create notification for admin %s: %s', admin_user.pk, e)

        if self.request.user.is_authenticated:
            log_action(self.request.user, 'CREATE REQUEST',
                       f'Submitted request #{instance.request_id}: {instance.get_request_type_display()}')
            send_notification(
                user=self.request.user,
                message=f'Your request #{instance.request_id} ({instance.get_request_type_display()}) has been successfully submitted and is now pending review.',
                notification_type='request_submitted'
            )

    def perform_update(self, serializer):
        instance = serializer.save()
        if self.request.user.is_authenticated:
            log_action(self.request.user, 'UPDATE REQUEST',
                       f'Updated request #{instance.request_id}')
            send_notification(
                user=self.request.user,
                message=f'Your request #{instance.request_id} ({instance.get_request_type_display()}) has been updated.',
                notification_type='request_updated'
            )

    def perform_destroy(self, instance):
        if self.request.user.is_authenticated:
            log_action(self.request.user, 'DELETE REQUEST',
                       f'Deleted request #{instance.request_id}')
        instance.delete()

    @action(detail=False, methods=['get'], permission_classes=[IsStaffOrAdmin])
    def analytics(self, request):
        """
        Returns a breakdown of requests by Barangay.
        """
        stats = Request.objects.values('requester__barangay').annotate(
            total=Count('request_id')
        ).order_by('-total')

        # Format the data for the frontend
        formatted_stats = []
        # Create a dictionary of current choices for lookup
        choices_dict = dict(Requester._meta.get_field('barangay').choices)

        for entry in stats:
            b_code = entry['requester__barangay']
            formatted_stats.append({
                'barangay': choices_dict.get(b_code, b_code or 'Unknown'),
                'count': entry['total']
            })

        return Response(formatted_stats)

    @action(detail=False, methods=['get'], permission_classes=[IsStaffOrAdmin])
    def monthly_summary(self, request):
        """
        Returns monthly request totals by status.
        """
        stats = Request.objects.annotate(month=TruncMonth('submitted_at')).values(
            'month', 'status__status_name'
        ).annotate(total=Count('request_id')).order_by('month')

        month_map = {}
        for entry in stats:
            month_key = entry['month'].strftime('%Y-%m') if entry['month'] else 'Unknown'
            status_name = (entry['status__status_name'] or 'Pending').lower()
            if month_key not in month_map:
                month_map[month_key] = {'month': month_key, 'approved': 0, 'pending': 0, 'rejected': 0, 'count': 0}
            if status_name in month_map[month_key]:
                month_map[month_key][status_name] = entry['total']
            month_map[month_key]['count'] += entry['total']

        sorted_months = sorted(month_map.keys())
        result = [month_map[key] for key in sorted_months]
        return Response(result)

    @action(detail=False, methods=['get'], permission_classes=[IsStaffOrAdmin])
    def analytics_by_type(self, request):
        """
        Returns request breakdown by type and status.
        """
        stats = Request.objects.values('request_type', 'status__status_name').annotate(
            count=Count('request_id')
        ).order_by('-count')

        type_map = {}
        for entry in stats:
            req_type = entry['request_type'] or 'Unknown'
            status = (entry['status__status_name'] or 'Pending').lower()
            
            if req_type not in type_map:
                type_map[req_type] = {'type': req_type, 'total': 0, 'approved': 0, 'pending': 0, 'rejected': 0}
            
            if status in type_map[req_type]:
                type_map[req_type][status] = entry['count']
            type_map[req_type]['total'] += entry['count']

        return Response(list(type_map.values()))

    @action(detail=False, methods=['get'], permission_classes=[IsStaffOrAdmin])
    def performance_metrics(self, request):
        """
        Returns performance metrics: avg resolution time, completion rate, SLA metrics.
        """
        from datetime import timedelta
        
        total_requests = Request.objects.count()
        approved_requests = Request.objects.filter(status__status_name__icontains='approve').count()
        rejected_requests = Request.objects.filter(status__status_name__icontains='reject').count()
        pending_requests = Request.objects.filter(status__status_name__icontains='pending').count()

        completion_rate = (approved_requests / total_requests * 100) if total_requests > 0 else 0
        rejection_rate = (rejected_requests / total_requests * 100) if total_requests > 0 else 0

        # Calculate average resolution time
        resolved_requests = Request.objects.filter(
            status__status_name__in=['Approved', 'Rejected']
        ).values_list('submitted_at', 'updated_at')
        
        total_duration = timedelta()
        for submitted, updated in resolved_requests:
            if submitted and updated:
                total_duration += (updated - submitted)
        
        avg_resolution_days = (total_duration.total_seconds() / 86400 / max(len(resolved_requests), 1)) if resolved_requests else 0

        return Response({
            'total_requests': total_requests,
            'approved': approved_requests,
            'rejected': rejected_requests,
            'pending': pending_requests,
            'completion_rate': round(completion_rate, 2),
            'rejection_rate': round(rejection_rate, 2),
            'avg_resolution_days': round(avg_resolution_days, 1),
            'sla_on_track': pending_requests < total_requests * 0.2  # SLA: < 20% pending
        })

    @action(detail=False, methods=['get'], permission_classes=[IsStaffOrAdmin])
    def comparison_analytics(self, request):
        """
        Returns month-over-month and year-over-year comparisons.
        Query params: ?comparison_type=mom  (mom or yoy)
        """
        from datetime import datetime, timedelta
        
        comparison_type = request.query_params.get('comparison_type', 'mom')
        current_month = timezone.now()
        
        if comparison_type == 'yoy':
            compare_month = current_month - timedelta(days=365)
            label = 'year-over-year'
        else:
            compare_month = current_month - timedelta(days=30)
            label = 'month-over-month'

        current_stats = Request.objects.filter(
            submitted_at__year=current_month.year,
            submitted_at__month=current_month.month
        ).values('status__status_name').annotate(count=Count('request_id'))

        compare_stats = Request.objects.filter(
            submitted_at__year=compare_month.year,
            submitted_at__month=compare_month.month
        ).values('status__status_name').annotate(count=Count('request_id'))

        current_map = {s['status__status_name']: s['count'] for s in current_stats}
        compare_map = {s['status__status_name']: s['count'] for s in compare_stats}

        return Response({
            'comparison_type': label,
            'current_period': current_map,
            'comparison_period': compare_map,
            'growth_rate': round(((sum(current_map.values()) - sum(compare_map.values())) / max(sum(compare_map.values()), 1) * 100), 2)
        })

    @action(detail=False, methods=['get'], permission_classes=[IsStaffOrAdmin])
    def filtered_analytics(self, request):
        """
        Returns filtered analytics based on query parameters.
        Query params: ?start_date=2026-01-01&end_date=2026-12-31&status=approved&type=rescue
        """
        queryset = Request.objects.all()
        
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        status_filter = request.query_params.get('status')
        type_filter = request.query_params.get('type')

        if start_date:
            queryset = queryset.filter(submitted_at__gte=start_date)
        if end_date:
            queryset = queryset.filter(submitted_at__lte=end_date)
        if status_filter:
            queryset = queryset.filter(status__status_name__icontains=status_filter)
        if type_filter:
            queryset = queryset.filter(request_type__icontains=type_filter)

        by_status = queryset.values('status__status_name').annotate(count=Count('request_id')).order_by('-count')
        by_type = queryset.values('request_type').annotate(count=Count('request_id')).order_by('-count')
        by_barangay = queryset.values('requester__barangay').annotate(count=Count('request_id')).order_by('-count')

        return Response({
            'total_count': queryset.count(),
            'by_status': list(by_status),
            'by_type': list(by_type),
            'by_barangay': list(by_barangay),
            'filters_applied': {
                'start_date': start_date,
                'end_date': end_date,
                'status': status_filter,
                'type': type_filter
            }
        })

    @action(detail=False, methods=['get'], permission_classes=[IsStaffOrAdmin])
    def trend_analysis(self, request):
        """
        Returns trend analysis: growth rates, forecasting data, and insights.
        """
        from datetime import datetime, timedelta
        
        # Get last 3 months data
        months_data = []
        for i in range(3, 0, -1):
            month = timezone.now() - timedelta(days=30*i)
            count = Request.objects.filter(
                submitted_at__year=month.year,
                submitted_at__month=month.month
            ).count()
            months_data.append({
                'month': month.strftime('%Y-%m'),
                'count': count
            })

        # Calculate growth trend
        growth_rate = 0
        if len(months_data) >= 2 and months_data[-2]['count'] > 0:
            growth_rate = ((months_data[-1]['count'] - months_data[-2]['count']) / months_data[-2]['count'] * 100)

        # Simple forecast for next month
        avg_monthly = sum(m['count'] for m in months_data) / len(months_data) if months_data else 0
        forecasted_next = avg_monthly * (1 + growth_rate / 100) if growth_rate else avg_monthly

        return Response({
            'historical_data': months_data,
            'average_monthly': round(avg_monthly, 1),
            'growth_rate_percent': round(growth_rate, 2),
            'forecasted_next_month': round(forecasted_next, 0),
            'trend': 'increasing' if growth_rate > 0 else ('decreasing' if growth_rate < 0 else 'stable')
        })

    @action(detail=False, methods=['get'], permission_classes=[IsStaffOrAdmin])
    def export_excel(self, request):
        """
        Exports all requests to an Excel spreadsheet.
        """
        queryset = self.get_queryset()
        
        workbook = openpyxl.Workbook()
        sheet = workbook.active
        sheet.title = "PIO Requests"
        
        # Define headers
        headers = [
            'Request ID', 'Agency/Requester', 'Contact Person', 
            'Barangay', 'Request Type', 'Status', 'Submitted At'
        ]
        
        # Style headers
        for col_num, column_title in enumerate(headers, 1):
            cell = sheet.cell(row=1, column=col_num)
            cell.value = column_title
            cell.font = Font(bold=True)
            cell.alignment = Alignment(horizontal='center')
            
        # Add data
        for row_num, obj in enumerate(queryset, 2):
            sheet.cell(row=row_num, column=1).value = obj.request_id
            sheet.cell(row=row_num, column=2).value = obj.requester.agency_name
            sheet.cell(row=row_num, column=3).value = obj.requester.contact_person
            sheet.cell(row=row_num, column=4).value = obj.requester.get_barangay_display()
            sheet.cell(row=row_num, column=5).value = obj.get_request_type_display()
            sheet.cell(row=row_num, column=6).value = obj.status.status_name if obj.status else 'Pending'
            sheet.cell(row=row_num, column=7).value = obj.submitted_at.strftime('%Y-%m-%d %H:%M')
            
        # Adjust column widths
        for col in sheet.columns:
            max_length = 0
            column = col[0].column_letter
            for cell in col:
                try:
                    if len(str(cell.value)) > max_length:
                        max_length = len(str(cell.value))
                except:
                    pass
            adjusted_width = (max_length + 2)
            sheet.column_dimensions[column].width = adjusted_width

        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        )
        response['Content-Disposition'] = f'attachment; filename=PIO_Requests_{timezone.now().strftime("%Y%m%d")}.xlsx'
        workbook.save(response)
        
        log_action(request.user, 'EXPORT EXCEL', 'Exported requests to Excel')
        return response

    @action(detail=True, methods=['get'], permission_classes=[IsOwnerOrStaff])
    def export_pdf(self, request, pk=None):
        """
        Generates a PDF report for a specific request.
        """
        obj = self.get_object()
        buffer = BytesIO()
        p = canvas.Canvas(buffer, pagesize=letter)
        width, height = letter
        
        # Header
        p.setFont("Helvetica-Bold", 16)
        p.drawCentredString(width/2, height - 50, "PUBLIC INFORMATION OFFICE (PIO)")
        p.setFont("Helvetica", 12)
        p.drawCentredString(width/2, height - 70, "Gumaca, Quezon, Philippines")
        p.line(50, height - 80, width - 50, height - 80)
        
        # Request Info
        p.setFont("Helvetica-Bold", 14)
        p.drawString(50, height - 110, f"OFFICIAL REQUEST REPORT #{obj.request_id}")
        
        p.setFont("Helvetica-Bold", 11)
        p.drawString(50, height - 140, "REQUESTER DETAILS")
        p.setFont("Helvetica", 11)
        p.drawString(60, height - 160, f"Agency/Name: {obj.requester.agency_name}")
        p.drawString(60, height - 175, f"Contact Person: {obj.requester.contact_person}")
        p.drawString(60, height - 190, f"Contact Number: {obj.requester.contact_number}")
        p.drawString(60, height - 205, f"Address: {obj.requester.address}, {obj.requester.get_barangay_display()}")
        
        p.setFont("Helvetica-Bold", 11)
        p.drawString(50, height - 235, "REQUEST INFORMATION")
        p.setFont("Helvetica", 11)
        p.drawString(60, height - 255, f"Type: {obj.get_request_type_display()}")
        p.drawString(60, height - 270, f"Status: {obj.status.status_name if obj.status else 'Pending'}")
        p.drawString(60, height - 285, f"Submitted At: {obj.submitted_at.strftime('%B %d, %Y %I:%M %p')}")
        
        p.setFont("Helvetica-Bold", 11)
        p.drawString(50, height - 315, "DETAILS / DESCRIPTION")
        p.setFont("Helvetica", 11)
        text_object = p.beginText(60, height - 335)
        text_object.setFont("Helvetica", 11)
        # Wrap text manually or use platypus for better wrapping
        details = obj.details or "No details provided."
        lines = [details[i:i+85] for i in range(0, len(details), 85)]
        for line in lines:
            text_object.textLine(line)
        p.drawText(text_object)
        
        # Approvals
        p.setFont("Helvetica-Bold", 11)
        curr_y = height - 450
        p.drawString(50, curr_y, "APPROVAL STATUS")
        curr_y -= 20
        approvals = obj.approvals.all()
        if approvals:
            for app in approvals:
                p.setFont("Helvetica", 11)
                p.drawString(60, curr_y, f"Status: {app.approval_status.upper()}")
                p.drawString(60, curr_y - 15, f"Remarks: {app.remarks or 'No remarks'}")
                p.drawString(60, curr_y - 30, f"Processed By: {app.approved_by.username if app.approved_by else 'N/A'}")
                curr_y -= 50
        else:
            p.drawString(60, curr_y, "Status: PENDING REVIEW")
            
        # Footer
        p.setFont("Helvetica-Oblique", 9)
        p.drawCentredString(width/2, 50, f"Generated on {timezone.now().strftime('%Y-%m-%d %H:%M:%S')} - Archive-PIO System")
        
        p.showPage()
        p.save()
        
        buffer.seek(0)
        log_action(request.user, 'EXPORT PDF', f'Generated PDF for Request #{obj.request_id}')
        
        response = HttpResponse(buffer, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename=Request_{obj.request_id}_Report.pdf'
        return response


class ApprovalViewSet(viewsets.ModelViewSet):
    queryset = Approval.objects.all()
    serializer_class = ApprovalSerializer
    permission_classes = [IsStaffOrAdmin]

    def perform_create(self, serializer):
        instance = serializer.save(approved_by=self.request.user)
        log_action(self.request.user, 'CREATE APPROVAL',
                   f'Approval #{instance.approval_id}: {instance.approval_status}')

        if instance.approval_status in ('approved', 'rejected'):
            status_obj = Status.objects.filter(status_name__iexact=instance.approval_status).first()
            if not status_obj:
                status_obj = Status.objects.create(status_name=instance.approval_status)
            instance.request.status = status_obj
            instance.request.save(update_fields=['status'])

        # Find the citizen user who submitted the request (match by requester email)
        requester_email = instance.request.requester.email
        citizen = User.objects.filter(email=requester_email).first()

        if instance.approval_status == 'approved':
            message = (
                f'Good news! Your request #{instance.request.request_id} '
                f'({instance.request.get_request_type_display()}) '
                f'has been APPROVED.\n\nRemarks: {instance.remarks or "None"}'
            )
            notification_type = 'request_approved'
        elif instance.approval_status == 'rejected':
            message = (
                f'Your request #{instance.request.request_id} '
                f'({instance.request.get_request_type_display()}) '
                f'has been REJECTED.\n\nRemarks: {instance.remarks or "None"}'
            )
            notification_type = 'request_rejected'
        else:
            message = (
                f'Your request #{instance.request.request_id} '
                f'is now PENDING approval.'
            )
            notification_type = 'general'

        send_notification(
            user=citizen,
            message=message,
            notification_type=notification_type,
            recipient_email=requester_email
        )

    def perform_update(self, serializer):
        instance = serializer.save()
        log_action(self.request.user, 'UPDATE APPROVAL',
                   f'Updated approval #{instance.approval_id}: {instance.approval_status}')


class AttachmentViewSet(viewsets.ModelViewSet):
    queryset = Attachment.objects.all()
    serializer_class = AttachmentSerializer

    def initialize_request(self, request, *args, **kwargs):
        if getattr(self, 'action', None) is None and request.method == 'POST':
            self.action = 'create'
        return super().initialize_request(request, *args, **kwargs)

    def get_authenticators(self):
        if getattr(self, 'action', None) == 'create':
            return []
        return super().get_authenticators()

    def get_permissions(self):
        if getattr(self, 'action', None) == 'create':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        uploader = self.request.user if self.request.user.is_authenticated else None
        instance = serializer.save(uploaded_by=uploader)
        if self.request.user.is_authenticated:
            log_action(self.request.user, 'UPLOAD ATTACHMENT',
                       f'Uploaded: {instance.file_name}')


class PublicationViewSet(viewsets.ModelViewSet):
    queryset = Publication.objects.all()
    serializer_class = PublicationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        instance = serializer.save(published_by=self.request.user)
        log_action(self.request.user, 'CREATE PUBLICATION',
                   f'Published to {instance.platform}')


class ProcessingLogViewSet(viewsets.ModelViewSet):
    queryset = ProcessingLog.objects.all()
    serializer_class = ProcessingLogSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        instance = serializer.save(processed_by=self.request.user)
        log_action(self.request.user, 'PROCESSING LOG',
                   f'Step: {instance.process_step}')