from datetime import datetime

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, serializers
from django.db.models import Count, Sum, F
from django.db.models.functions import TruncMonth
from requests_app.models import Request, Requester, BARANGAY_CHOICES
from logs.models import ActivityLog
from users.models import User
from .models import AccidentReport, DisasterReport
from collections import defaultdict


class DashboardStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        total_requests = Request.objects.count()
        total_requesters = Requester.objects.count()
        total_users = User.objects.count()

        # Basic status breakdown
        status_breakdown = Request.objects.values(
            'status__status_name'
        ).annotate(count=Count('request_id')).order_by('-count')

        # Overall monthly trend
        monthly_trend = Request.objects.annotate(
            month=TruncMonth('submitted_at')
        ).values('month').annotate(
            count=Count('request_id')
        ).order_by('month')

        top_requesters = Requester.objects.annotate(
            request_count=Count('requests')
        ).order_by('-request_count')[:5].values(
            'agency_name', 'request_count'
        )

        recent_activities = ActivityLog.objects.all()[:10].values(
            'action', 'description', 'created_at', 'user__username'
        )

        # Get geo data from requests with requester location info and request type
        geo_data = Request.objects.filter(
            requester__latitude__isnull=False,
            requester__longitude__isnull=False
        ).values(
            'request_id',
            'request_type',
            'details',
            'submitted_at',
            'status__status_name',
            requester_name=F('requester__contact_person'),
            agency_name=F('requester__agency_name'),
            address=F('requester__address'),
            requester_barangay_display=F('requester__barangay'),
            latitude=F('requester__latitude'),
            longitude=F('requester__longitude'),
            status_name=F('status__status_name')
        )

        # Request type breakdown
        request_type_breakdown = Request.objects.values(
            'request_type'
        ).annotate(count=Count('request_id')).order_by('-count')

        # ===== GRANULAR ANALYTICS =====
        
        # 1. Monthly trend by request type
        monthly_by_type = Request.objects.annotate(
            month=TruncMonth('submitted_at')
        ).values('month', 'request_type').annotate(
            count=Count('request_id')
        ).order_by('month', 'request_type')

        # Format monthly_by_type for easier consumption and charting
        monthly_type_dict = defaultdict(dict)
        all_months = set()
        all_types = set()
        
        for item in monthly_by_type:
            month_str = item['month'].strftime('%Y-%m') if item['month'] else 'Unknown'
            request_type = item['request_type']
            monthly_type_dict[month_str][request_type] = item['count']
            all_months.add(month_str)
            all_types.add(request_type)
        
        # Create structured chart data for monthly by type
        monthly_type_chart = {
            'chart_type': 'stacked_bar_chart',
            'title': 'Monthly Requests by Type',
            'x_axis': {
                'label': 'Month',
                'data': sorted(all_months)
            },
            'y_axis': {
                'label': 'Number of Requests',
                'type': 'linear'
            },
            'series': []
        }
        
        # Add series for each request type
        for req_type in sorted(all_types):
            series_data = []
            for month in sorted(all_months):
                series_data.append(monthly_type_dict[month].get(req_type, 0))
            monthly_type_chart['series'].append({
                'name': req_type.replace('_', ' ').title(),
                'data': series_data
            })

        # 2. Detailed status breakdown with percentages (pie chart format)
        total_count = Request.objects.count() or 1
        status_detailed = []
        status_chart_data = {
            'chart_type': 'pie_chart',
            'title': 'Request Distribution by Status',
            'labels': [],
            'data': [],
            'x_axis': {'label': 'Status'},
            'y_axis': {'label': 'Percentage (%)'}
        }
        
        for status_item in status_breakdown:
            count = status_item['count']
            percentage = round((count / total_count) * 100, 2)
            status_name = status_item['status__status_name'] or 'Unknown'
            status_detailed.append({
                'status': status_name,
                'count': count,
                'percentage': percentage
            })
            status_chart_data['labels'].append(status_name)
            status_chart_data['data'].append(percentage)

        # 3. Barangay breakdown (bar chart format)
        barangay_breakdown = Request.objects.filter(
            requester__barangay__isnull=False
        ).values('requester__barangay').annotate(
            count=Count('request_id')
        ).order_by('-count')

        # Get barangay display names
        barangay_choices_dict = dict(Requester._meta.get_field('barangay').choices)
        barangay_detailed = []
        barangay_chart_data = {
            'chart_type': 'bar_chart',
            'title': 'Requests by Barangay',
            'x_axis': {
                'label': 'Barangay',
                'data': []
            },
            'y_axis': {
                'label': 'Number of Requests',
                'type': 'linear'
            },
            'data': []
        }
        
        for barangay_item in barangay_breakdown:
            barangay_code = barangay_item['requester__barangay']
            barangay_name = barangay_choices_dict.get(barangay_code, barangay_code)
            percentage = round((barangay_item['count'] / total_count) * 100, 2)
            count = barangay_item['count']
            
            barangay_detailed.append({
                'barangay': barangay_name,
                'barangay_code': barangay_code,
                'count': count,
                'percentage': percentage
            })
            
            barangay_chart_data['x_axis']['data'].append(barangay_name)
            barangay_chart_data['data'].append(count)
        
        # Request type chart data
        request_type_chart_data = {
            'chart_type': 'bar_chart',
            'title': 'Requests by Type',
            'x_axis': {
                'label': 'Request Type',
                'data': []
            },
            'y_axis': {
                'label': 'Number of Requests',
                'type': 'linear'
            },
            'data': []
        }
        
        for req_type in request_type_breakdown:
            count = req_type['count']
            type_name = req_type['request_type'].replace('_', ' ').title()
            request_type_chart_data['x_axis']['data'].append(type_name)
            request_type_chart_data['data'].append(count)

        return Response({
            'total_requests': total_requests,
            'total_requesters': total_requesters,
            'total_users': total_users,
            'status_breakdown': list(status_breakdown),
            'status_detailed': status_detailed,
            'monthly_trend': list(monthly_trend),
            'monthly_by_type': dict(monthly_type_dict),
            'monthly_type_chart': monthly_type_chart,
            'status_chart': status_chart_data,
            'top_requesters': list(top_requesters),
            'recent_activities': list(recent_activities),
            'geo_data': list(geo_data),
            'request_type_breakdown': list(request_type_breakdown),
            'request_type_chart': request_type_chart_data,
            'barangay_breakdown': barangay_detailed,
            'barangay_chart': barangay_chart_data,
            'charts': {
                'monthly_by_type': monthly_type_chart,
                'status_distribution': status_chart_data,
                'request_types': request_type_chart_data,
                'barangays': barangay_chart_data,
            }
        })


def month_key(value):
    return value.strftime('%Y-%m') if value else 'Unknown'


def risk_label(count, high_text, medium_text, low_text):
    if count >= 5:
        return high_text
    if count >= 2:
        return medium_text
    return low_text


def serialize_distribution(queryset, field_name, choices):
    labels = dict(choices)
    counts = {
        row[field_name]: row['count']
        for row in queryset.values(field_name).annotate(count=Count('id'))
    }
    return [
        {'type': label, 'count': counts.get(value, 0)}
        for value, label in choices
    ]


def serialize_monthly(queryset, date_field='date_reported'):
    rows = queryset.annotate(month=TruncMonth(date_field)).values('month').annotate(total=Count('id')).order_by('month')
    return [{'month': month_key(row['month']), 'total': row['total']} for row in rows]


def serialize_heatmap(queryset):
    def get_intensity(row):
        severity = getattr(row, 'severity', 'low')
        # Map severity to intensity value
        severity_map = {
            'severe': 0.95,
            'moderate': 0.7,
            'medium': 0.65,
            'low': 0.4,
            'minor': 0.4,
        }
        return severity_map.get(severity, 0.7)
    
    return [
        {
            'lat': float(row.latitude),
            'lng': float(row.longitude),
            'intensity': get_intensity(row),
            'severity': getattr(row, 'severity', 'unknown'),
        }
        for row in queryset
        if row.latitude is not None and row.longitude is not None
    ]


def serialize_barangay_ranking(queryset, label_high, label_medium, label_low):
    labels = dict(queryset.model._meta.get_field('barangay').choices)
    rows = queryset.values('barangay').annotate(count=Count('id')).order_by('-count')
    return [
        {
            'barangay': labels.get(row['barangay'], row['barangay']),
            'count': row['count'],
            'label': risk_label(row['count'], label_high, label_medium, label_low),
        }
        for row in rows
    ]


def normalize_barangay(value):
    if not value:
        return None
    normalized = value.strip().lower()
    for code, display in BARANGAY_CHOICES:
        if normalized == code.lower() or normalized == display.lower():
            return code
    return None


def normalize_accident_type(value):
    if not value:
        return None
    normalized = value.strip().lower().replace(' ', '_')
    valid = {choice[0] for choice in AccidentReport.ACCIDENT_TYPE_CHOICES}
    return normalized if normalized in valid else None


def normalize_severity(value):
    if not value:
        return None
    normalized = value.strip().lower()
    valid = {choice[0] for choice in AccidentReport.SEVERITY_CHOICES}
    return normalized if normalized in valid else None


def normalize_disaster_type(value):
    if not value:
        return None
    normalized = value.strip().lower().replace(' ', '_')
    valid = {choice[0] for choice in DisasterReport.DISASTER_TYPE_CHOICES}
    return normalized if normalized in valid else None


def normalize_disaster_severity(value):
    if not value:
        return None
    normalized = value.strip().lower()
    valid = {choice[0] for choice in DisasterReport.SEVERITY_CHOICES}
    return normalized if normalized in valid else None


class AccidentAnalyticsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        queryset = AccidentReport.objects.all()
        type_distribution = serialize_distribution(queryset, 'accident_type', AccidentReport.ACCIDENT_TYPE_CHOICES)
        barangays = serialize_barangay_ranking(queryset, 'High Risk', 'Medium Risk', 'Low Risk')
        severity_distribution = serialize_distribution(queryset, 'severity', AccidentReport.SEVERITY_CHOICES)
        most_common = max(type_distribution, key=lambda item: item['count'], default={'type': 'No Data', 'count': 0})

        return Response({
            'cards': {
                'total': queryset.count(),
                'injured': queryset.aggregate(total=Sum('injured_count'))['total'] or 0,
                'fatalities': queryset.aggregate(total=Sum('fatality_count'))['total'] or 0,
                'most_common_type': most_common['type'] if most_common['count'] else 'No Data',
                'high_risk_barangays': len([row for row in barangays if row['label'] == 'High Risk']),
            },
            'monthly': serialize_monthly(queryset),
            'heatmap': serialize_heatmap(queryset),
            'type_distribution': type_distribution,
            'barangays': barangays,
            'severity_distribution': severity_distribution,
        })

    def post(self, request):
        accident_type = normalize_accident_type(request.data.get('accident_type'))
        barangay = normalize_barangay(request.data.get('barangay'))
        severity = normalize_severity(request.data.get('severity')) or 'minor'
        date_str = request.data.get('date_reported')
        description = request.data.get('description', '')

        if not accident_type:
            return Response({'detail': 'Invalid accident type.'}, status=400)
        if not barangay:
            return Response({'detail': 'Invalid barangay. Use a valid barangay code or name.'}, status=400)
        if not date_str:
            return Response({'detail': 'Date reported is required.'}, status=400)

        try:
            date_reported = datetime.strptime(date_str, '%Y-%m-%d').date()
        except ValueError:
            return Response({'detail': 'Invalid date format. Use YYYY-MM-DD.'}, status=400)

        try:
            injured_count = int(request.data.get('injured_count', 0) or 0)
            fatality_count = int(request.data.get('fatality_count', 0) or 0)
        except (TypeError, ValueError):
            return Response({'detail': 'Injured count and fatality count must be numbers.'}, status=400)

        report = AccidentReport.objects.create(
            accident_type=accident_type,
            barangay=barangay,
            severity=severity,
            injured_count=max(injured_count, 0),
            fatality_count=max(fatality_count, 0),
            description=description,
            date_reported=date_reported,
        )

        return Response({
            'detail': 'Accident report created successfully.',
            'accident_id': report.id,
        }, status=201)


class DisasterAnalyticsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        queryset = DisasterReport.objects.all()
        type_distribution = serialize_distribution(queryset, 'disaster_type', DisasterReport.DISASTER_TYPE_CHOICES)
        barangays = serialize_barangay_ranking(queryset, 'High Impact', 'Medium Impact', 'Low Impact')
        severity_distribution = serialize_distribution(queryset, 'severity', DisasterReport.SEVERITY_CHOICES)
        most_common = max(type_distribution, key=lambda item: item['count'], default={'type': 'No Data', 'count': 0})

        return Response({
            'cards': {
                'total': queryset.count(),
                'active_advisories': queryset.filter(active_advisory=True).count(),
                'affected_families': queryset.aggregate(total=Sum('affected_families'))['total'] or 0,
                'most_common_disaster': most_common['type'] if most_common['count'] else 'No Data',
                'high_risk_barangays': len([row for row in barangays if row['label'] == 'High Impact']),
            },
            'monthly': serialize_monthly(queryset),
            'heatmap': serialize_heatmap(queryset),
            'type_distribution': type_distribution,
            'barangays': barangays,
            'severity_distribution': severity_distribution,
        })

    def post(self, request):
        disaster_type = normalize_disaster_type(request.data.get('disaster_type'))
        barangay = normalize_barangay(request.data.get('barangay'))
        severity = normalize_disaster_severity(request.data.get('severity')) or 'low'
        date_str = request.data.get('date_reported')
        description = request.data.get('description', '')
        active_advisory_raw = request.data.get('active_advisory', False)
        active_advisory = str(active_advisory_raw).lower() in ['true', '1', 'yes', 'on']

        if not disaster_type:
            return Response({'detail': 'Invalid disaster type.'}, status=400)
        if not barangay:
            return Response({'detail': 'Invalid barangay. Use a valid barangay code or name.'}, status=400)
        if not date_str:
            return Response({'detail': 'Date reported is required.'}, status=400)

        try:
            date_reported = datetime.strptime(date_str, '%Y-%m-%d').date()
        except ValueError:
            return Response({'detail': 'Invalid date format. Use YYYY-MM-DD.'}, status=400)

        try:
            affected_families = int(request.data.get('affected_families', 0) or 0)
            evacuated_persons = int(request.data.get('evacuated_persons', 0) or 0)
        except (TypeError, ValueError):
            return Response({'detail': 'Affected families and evacuated persons must be numbers.'}, status=400)

        report = DisasterReport.objects.create(
            disaster_type=disaster_type,
            barangay=barangay,
            severity=severity,
            affected_families=max(affected_families, 0),
            evacuated_persons=max(evacuated_persons, 0),
            active_advisory=active_advisory,
            description=description,
            date_reported=date_reported,
        )

        return Response({
            'detail': 'Disaster report created successfully.',
            'disaster_id': report.id,
        }, status=201)


class PredictiveDisasterAdvisoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        queryset = DisasterReport.objects.all()
        barangays = serialize_barangay_ranking(queryset, 'High Impact', 'Medium Impact', 'Low Impact')
        type_distribution = serialize_distribution(queryset, 'disaster_type', DisasterReport.DISASTER_TYPE_CHOICES)
        most_common = max(type_distribution, key=lambda item: item['count'], default={'type': 'Flood', 'count': 0})
        severe_count = queryset.filter(severity='severe').count()
        recent_count = queryset.order_by('-date_reported')[:10].count()
        score = queryset.count() + severe_count * 2 + recent_count
        risk_level = 'High' if score >= 12 else 'Medium' if score >= 4 else 'Low'
        confidence = min(95, 45 + queryset.count() * 5 + severe_count * 8)
        affected = [row['barangay'] for row in barangays[:4]]

        return Response({
            'risk_level': risk_level,
            'confidence_score': confidence,
            'forecast_period': 'Next 72 hours',
            'disaster_type': most_common['type'] if most_common['count'] else 'Flood',
            'affected_barangays': affected,
            'recommended_actions': [
                'Publish Flood Advisory',
                'Publish Rainfall Advisory',
                'Update Evacuation Center Information',
                'Coordinate with MDRRMO',
                'Publish Emergency Hotline Information',
            ],
        })
