import os
import sys
from pathlib import Path

# Ensure project root is on PYTHONPATH
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
import django
django.setup()

from logs.models import ActivityLog

qs = ActivityLog.objects.all()
print('ActivityLog count:', qs.count())
for l in qs[:30]:
    user = l.user.username if l.user else 'System'
    print(l.created_at.isoformat(), user, l.action, (l.description or '')[:120])
