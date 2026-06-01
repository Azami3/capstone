import os, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
os.environ.setdefault('DJANGO_SETTINGS_MODULE','config.settings')
import django
django.setup()
from requests_app.models import Status
from requests_app.serializers import StatusSerializer
qs = Status.objects.all()
print('count:', qs.count())
ser = StatusSerializer(qs, many=True)
print(ser.data)
