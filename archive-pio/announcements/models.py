from django.db import models
from django.utils import timezone


class Announcement(models.Model):
    announcement_id = models.AutoField(primary_key=True)
    title = models.CharField(max_length=255)
    body = models.TextField()
    category = models.CharField(max_length=64, default='General')
    pinned = models.BooleanField(default=False)
    pin_until = models.DateTimeField(null=True, blank=True, help_text='Optional expiration date/time for pinned announcements')
    created_at = models.DateTimeField(auto_now_add=True)
    department = models.CharField(max_length=255, default='Office of the Mayor', blank=True)

    class Meta:
        ordering = ['-pinned', '-created_at']

    def save(self, *args, **kwargs):
        if self.pin_until and self.pin_until < timezone.now():
            self.pinned = False
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Announcement: {self.title}"


def announcement_attachment_path(instance, filename):
    return f'announcements/{instance.announcement.announcement_id}/{filename}'


class AnnouncementAttachment(models.Model):
    attachment_id = models.AutoField(primary_key=True)
    announcement = models.ForeignKey(Announcement, related_name='attachments', on_delete=models.CASCADE)
    file = models.FileField(upload_to=announcement_attachment_path)
    name = models.CharField(max_length=255, blank=True)

    def __str__(self):
        return self.name or self.file.name
