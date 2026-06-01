import os, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
os.environ.setdefault('DJANGO_SETTINGS_MODULE','config.settings')
import django
django.setup()
from requests_app.models import Status

defaults = ['pending','approved','rejected']
for name in defaults:
    obj, created = Status.objects.get_or_create(status_name=name)
    print(('Created' if created else 'Exists'), obj.status_id, obj.status_name)
print('Done')
