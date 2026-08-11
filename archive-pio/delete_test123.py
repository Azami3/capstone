import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from requests_app.models import Request

# Find and delete test123 requests from Bamban
reqs = Request.objects.filter(requester__agency_name='test123', requester__barangay='bamban')
print(f"Found {reqs.count()} requests")
for r in reqs:
    print(f"Deleting: Request ID {r.request_id}, Agency: {r.requester.agency_name}, Barangay: {r.requester.barangay}")
    r.delete()
print("Done!")
