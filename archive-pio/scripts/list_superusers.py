import os, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
os.environ.setdefault('DJANGO_SETTINGS_MODULE','config.settings')
import django
django.setup()
from django.contrib.auth import get_user_model
User = get_user_model()
for u in User.objects.filter(is_superuser=True):
    print('superuser:', u.username, u.email)
print('count:', User.objects.filter(is_superuser=True).count())
