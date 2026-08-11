"""
Test script to generate sample request data and verify analytics endpoints.
Run with: python manage.py shell < test_analytics.py
"""

from requests_app.models import Request, Requester, Status, Platform
from users.models import User
from django.utils import timezone
from datetime import datetime, timedelta
import random

# Request type choices
REQUEST_TYPES = [
    'social_media',
    'image_editing',
    'printed_media',
    'photo_coverage',
    'video_coverage',
    'video_editing',
    'radio_program',
    'live_streaming',
    'citizen_complaint'
]

# Barangay options (from models)
BARANGAYS = [
    'adia_bitaog', 'anonangin', 'bagong_buhay', 'bamban', 'bantad',
    'batong_dalig', 'biga', 'binambang', 'buensuceso', 'bungahan',
    'butaguin', 'calumangin', 'camohaguin', 'casasahan_ibaba', 'casasahan_ilaya'
]

def generate_test_data():
    """Generate 50 sample requests across May and June 2026"""
    
    print("Generating test data...")
    
    # Ensure statuses exist
    statuses = ['pending', 'approved', 'rejected', 'completed']
    for status_name in statuses:
        Status.objects.get_or_create(status_name=status_name)
    
    # Get or create a test requester
    requester, created = Requester.objects.get_or_create(
        email='test@example.com',
        defaults={
            'agency_name': 'Test Agency',
            'contact_person': 'Test Contact',
            'contact_number': '09123456789',
            'address': '123 Main St',
            'barangay': 'bagong_buhay'
        }
    )
    
    # Generate requests
    for i in range(50):
        # Random dates across May and June 2026
        days_back = random.randint(0, 60)
        submitted_date = timezone.now() - timedelta(days=days_back)
        
        # Create request
        request_type = random.choice(REQUEST_TYPES)
        status = Status.objects.order_by('?').first()
        
        Request.objects.create(
            requester=requester,
            request_type=request_type,
            status=status,
            details=f'Sample request #{i+1} for {request_type}',
            submitted_at=submitted_date
        )
    
    print(f"✓ Generated 50 sample requests")
    
    # Generate additional requesters from different barangays
    print("Generating requesters from different barangays...")
    for idx, barangay in enumerate(BARANGAYS[:10]):
        Requester.objects.get_or_create(
            email=f'agency{idx+1}@example.com',
            defaults={
                'agency_name': f'Agency {idx+1}',
                'contact_person': f'Contact {idx+1}',
                'contact_number': f'0912345678{idx}',
                'address': f'Address {idx+1}',
                'barangay': barangay
            }
        )
    
    # Create requests from new requesters
    all_requesters = Requester.objects.all()
    for requester in all_requesters[1:]:
        for _ in range(random.randint(3, 8)):
            days_back = random.randint(0, 60)
            submitted_date = timezone.now() - timedelta(days=days_back)
            request_type = random.choice(REQUEST_TYPES)
            status = Status.objects.order_by('?').first()
            
            Request.objects.create(
                requester=requester,
                request_type=request_type,
                status=status,
                details=f'Request from {requester.agency_name}',
                submitted_at=submitted_date
            )
    
    print(f"✓ Generated requests from {Requester.objects.count()} requesters")
    print(f"✓ Total requests in database: {Request.objects.count()}")
    print("\nAnalytics Summary:")
    print(f"  - Total Requests: {Request.objects.count()}")
    print(f"  - Total Requesters: {Requester.objects.count()}")
    
    # Show status breakdown
    status_counts = Request.objects.values('status__status_name').annotate(count=0)
    from django.db.models import Count
    status_counts = Request.objects.values('status__status_name').annotate(count=Count('request_id'))
    print("\n  Status Breakdown:")
    for status in status_counts:
        print(f"    - {status['status__status_name']}: {status['count']}")
    
    # Show request type breakdown
    type_counts = Request.objects.values('request_type').annotate(count=Count('request_id')).order_by('-count')
    print("\n  Request Type Breakdown (top 5):")
    for req_type in type_counts[:5]:
        print(f"    - {req_type['request_type']}: {req_type['count']}")
    
    # Show barangay breakdown
    barangay_counts = Request.objects.filter(
        requester__barangay__isnull=False
    ).values('requester__barangay').annotate(count=Count('request_id')).order_by('-count')
    print("\n  Barangay Breakdown:")
    for barangay in barangay_counts[:5]:
        print(f"    - {barangay['requester__barangay']}: {barangay['count']}")

if __name__ == '__main__':
    generate_test_data()
    print("\n✓ Test data generation complete!")
