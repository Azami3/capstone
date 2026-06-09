from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions
from django.db.models import Count, Sum
from django.db.models.functions import TruncMonth
from requests_app.models import Request, Requester
from logs.models import ActivityLog
from users.models import User
from .models import AccidentReport, DisasterReport


class DashboardStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        total_requests = Request.objects.count()
        total_requesters = Requester.objects.count()
        total_users = User.objects.count()

        status_breakdown = Request.objects.values(
            'status__status_name'
        ).annotate(count=Count('request_id'))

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
        from django.db.models import F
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

        request_type_breakdown = Request.objects.values(
            'request_type'
        ).annotate(count=Count('request_id')).order_by('-count')

        return Response({
            'total_requests': total_requests,
            'total_requesters': total_requesters,
            'total_users': total_users,
            'status_breakdown': list(status_breakdown),
            'monthly_trend': list(monthly_trend),
            'top_requesters': list(top_requesters),
            'recent_activities': list(recent_activities),
            'geo_data': list(geo_data),
            'request_type_breakdown': list(request_type_breakdown),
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
    return [
        {
            'lat': float(row.latitude),
            'lng': float(row.longitude),
            'intensity': 0.85,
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
