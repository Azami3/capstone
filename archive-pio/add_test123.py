import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from requests_app.models import Request, Requester, Status

# Create or get a requester from Bamban
requester, created = Requester.objects.get_or_create(
    agency_name='test123',
    barangay='bamban',
    defaults={
        'contact_person': 'Test User',
        'contact_number': '09123456789',
        'email': 'test@example.com',
        'address': 'Bamban Barangay'
    }
)

print(f"Requester: {requester.agency_name} (Created: {created})")
print(f"Barangay: {requester.barangay}")

# Get or create a default status
status, _ = Status.objects.get_or_create(
    status_name='approved',
    defaults={'status_description': 'Approved'}
)

# Create a new request
request = Request.objects.create(
    requester=requester,
    status=status,
    request_type='social_media',
    details='Test request for Bamban mapping verification'
)

print(f"Created Request ID: {request.request_id}")
print(f"Type: {request.get_request_type_display()}")
print(f"Status: {status.status_name}")
print("Done! Check your map now!")
