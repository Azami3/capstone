"""
Display sample chart data with axis labels.
Run with: python manage.py shell -c "exec(open('sample_charts.py').read())"
"""

from requests_app.models import Request, Requester, Status
from django.db.models import Count, F
from django.db.models.functions import TruncMonth
from collections import defaultdict
import json

print("\n" + "="*70)
print("SAMPLE CHART DATA WITH AXIS LABELS")
print("="*70)

# 1. Status Distribution (Pie Chart)
print("\n\n1. STATUS DISTRIBUTION PIE CHART")
print("-" * 70)

status_breakdown = Request.objects.values('status__status_name').annotate(count=Count('request_id')).order_by('-count')
total_count = Request.objects.count() or 1

status_chart = {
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
    status_chart['labels'].append(status_name)
    status_chart['data'].append(percentage)

print(json.dumps(status_chart, indent=2))

# 2. Request Types Bar Chart
print("\n\n2. REQUEST TYPES BAR CHART")
print("-" * 70)

request_type_breakdown = Request.objects.values('request_type').annotate(count=Count('request_id')).order_by('-count')

request_type_chart = {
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
    request_type_chart['x_axis']['data'].append(type_name)
    request_type_chart['data'].append(count)

print(json.dumps(request_type_chart, indent=2))

# 3. Barangay Bar Chart
print("\n\n3. BARANGAY BAR CHART")
print("-" * 70)

barangay_breakdown = Request.objects.filter(
    requester__barangay__isnull=False
).values('requester__barangay').annotate(count=Count('request_id')).order_by('-count')

barangay_choices_dict = dict(Requester._meta.get_field('barangay').choices)

barangay_chart = {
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

for barangay_item in barangay_breakdown[:10]:  # Show top 10
    barangay_code = barangay_item['requester__barangay']
    barangay_name = barangay_choices_dict.get(barangay_code, barangay_code)
    barangay_chart['x_axis']['data'].append(barangay_name)
    barangay_chart['data'].append(barangay_item['count'])

print(json.dumps(barangay_chart, indent=2))

# 4. Monthly by Type Stacked Bar Chart
print("\n\n4. MONTHLY REQUESTS BY TYPE (STACKED BAR CHART)")
print("-" * 70)

monthly_by_type = Request.objects.annotate(
    month=TruncMonth('submitted_at')
).values('month', 'request_type').annotate(count=Count('request_id')).order_by('month', 'request_type')

monthly_type_dict = defaultdict(dict)
all_months = set()
all_types = set()

for item in monthly_by_type:
    month_str = item['month'].strftime('%Y-%m') if item['month'] else 'Unknown'
    request_type = item['request_type']
    monthly_type_dict[month_str][request_type] = item['count']
    all_months.add(month_str)
    all_types.add(request_type)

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

for req_type in sorted(all_types):
    series_data = []
    for month in sorted(all_months):
        series_data.append(monthly_type_dict[month].get(req_type, 0))
    monthly_type_chart['series'].append({
        'name': req_type.replace('_', ' ').title(),
        'data': series_data
    })

print(json.dumps(monthly_type_chart, indent=2))

print("\n" + "="*70)
print("✓ All chart data includes clear X and Y axis labels!")
print("="*70 + "\n")
