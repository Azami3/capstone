import os, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
os.environ.setdefault('DJANGO_SETTINGS_MODULE','config.settings')
import django
django.setup()
from logs.utils import log_action
from django.contrib.auth import get_user_model
User = get_user_model()
user = User.objects.filter(username='admin').first()
log_action(user, 'TEST ACTION', 'Created test activity log from script')
print('created test log')
