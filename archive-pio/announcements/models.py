from django.db import models


class Announcement(models.Model):
    announcement_id = models.AutoField(primary_key=True)
    title = models.CharField(max_length=255)
    body = models.TextField()
    category = models.CharField(max_length=64, default='General')
    pinned = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    department = models.CharField(max_length=255, default='Office of the Mayor', blank=True)

    class Meta:
        ordering = ['-pinned', '-created_at']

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
