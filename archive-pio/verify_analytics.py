"""
Verify that granular analytics are working correctly.
Run with: python manage.py shell -c "exec(open('verify_analytics.py').read())"
"""

from requests_app.models import Request, Requester
from django.db.models import Count, F
from django.db.models.functions import TruncMonth
from collections import defaultdict
import json

print("\n" + "="*60)
print("GRANULAR ANALYTICS VERIFICATION")
print("="*60)

# 1. Monthly trend by request type
print("\n1. MONTHLY TREND BY REQUEST TYPE:")
print("-" * 60)

monthly_by_type = Request.objects.annotate(
    month=TruncMonth('submitted_at')
).values('month', 'request_type').annotate(
    count=Count('request_id')
).order_by('month', 'request_type')

monthly_type_dict = defaultdict(dict)
for item in monthly_by_type:
    month_str = item['month'].strftime('%Y-%m') if item['month'] else 'Unknown'
    request_type = item['request_type']
    monthly_type_dict[month_str][request_type] = item['count']

for month in sorted(monthly_type_dict.keys()):
    print(f"\n  {month}:")
    for req_type, count in sorted(monthly_type_dict[month].items()):
        print(f"    - {req_type}: {count}")

# 2. Detailed status breakdown
print("\n\n2. DETAILED STATUS BREAKDOWN:")
print("-" * 60)

status_breakdown = Request.objects.values(
    'status__status_name'
).annotate(count=Count('request_id')).order_by('-count')

total_count = Request.objects.count() or 1
for status_item in status_breakdown:
    count = status_item['count']
    percentage = round((count / total_count) * 100, 2)
    print(f"  {status_item['status__status_name']}: {count} ({percentage}%)")

# 3. Barangay breakdown
print("\n\n3. BARANGAY BREAKDOWN:")
print("-" * 60)

barangay_breakdown = Request.objects.filter(
    requester__barangay__isnull=False
).values('requester__barangay').annotate(
    count=Count('request_id')
).order_by('-count')

barangay_choices_dict = dict(Requester._meta.get_field('barangay').choices)

for barangay_item in barangay_breakdown:
    barangay_code = barangay_item['requester__barangay']
    barangay_name = barangay_choices_dict.get(barangay_code, barangay_code)
    percentage = round((barangay_item['count'] / total_count) * 100, 2)
    print(f"  {barangay_name}: {barangay_item['count']} ({percentage}%)")

# 4. Request type breakdown
print("\n\n4. REQUEST TYPE BREAKDOWN:")
print("-" * 60)

request_type_breakdown = Request.objects.values(
    'request_type'
).annotate(count=Count('request_id')).order_by('-count')

for req_type in request_type_breakdown:
    count = req_type['count']
    percentage = round((count / total_count) * 100, 2)
    print(f"  {req_type['request_type']}: {count} ({percentage}%)")

# Summary
print("\n\n" + "="*60)
print("SUMMARY")
print("="*60)
print(f"Total Requests: {Request.objects.count()}")
print(f"Total Requesters: {Requester.objects.count()}")
print(f"Unique Request Types: {Request.objects.values('request_type').distinct().count()}")
print(f"Unique Statuses: {Request.objects.values('status__status_name').distinct().count()}")
print(f"Unique Barangays: {Request.objects.filter(requester__barangay__isnull=False).values('requester__barangay').distinct().count()}")
print("="*60 + "\n")
