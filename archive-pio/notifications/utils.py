import logging

from django.core.mail import send_mail
from django.conf import settings
from .models import Notification

logger = logging.getLogger(__name__)


def send_notification(user=None, message='', notification_type='general', recipient_email=None, send_email=True):
    notification = None

    if user is not None:
        # Save to database when a registered user is available
        notification = Notification.objects.create(
            user=user,
            message=message,
            notification_type=notification_type,
            email_sent=False
        )

    # Determine destination email address
    to_email = recipient_email or (user.email if user and user.email else None)
    if send_email and to_email:
        try:
            recipient_name = None
            if user is not None:
                recipient_name = getattr(user, 'name', None) or getattr(user, 'username', None)

            from_email = getattr(settings, 'EMAIL_HOST_USER', None) or getattr(settings, 'DEFAULT_FROM_EMAIL', None)

            send_mail(
                subject=f'ARCHIVE-PIO — {notification_type.replace("_", " ").title()}',
                message=f'''
Dear {recipient_name or 'Citizen'},

{message}

---
This is an automated message from ARCHIVE-PIO.
Public Information Office of Gumaca, Quezon.
Please do not reply to this email.
                ''',
                from_email=from_email,
                recipient_list=[to_email],
                fail_silently=False,
            )
            if notification is not None:
                notification.email_sent = True
                notification.save()
        except Exception as e:
            extra = ''
            if 'Application-specific password required' in str(e) or 'InvalidSecondFactor' in str(e):
                extra = ' Gmail requires an app-specific password or OAuth for SMTP; update EMAIL_HOST_PASSWORD accordingly.'
            logger.exception('Email failed for %s: %s%s', to_email, e, extra)

    return notification