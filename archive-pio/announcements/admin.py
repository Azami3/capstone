from django.contrib import admin
from .models import Announcement, AnnouncementAttachment


class AnnouncementAttachmentInline(admin.TabularInline):
    model = AnnouncementAttachment
    extra = 0


@admin.register(Announcement)
class AnnouncementAdmin(admin.ModelAdmin):
    list_display = ('title', 'category', 'pinned', 'pin_until', 'created_at')
    list_filter = ('pinned', 'category')
    inlines = [AnnouncementAttachmentInline]
