from rest_framework import serializers
from .models import Announcement, AnnouncementAttachment


class AnnouncementAttachmentSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = AnnouncementAttachment
        fields = ('attachment_id', 'name', 'url')

    def get_url(self, obj):
        request = self.context.get('request')
        if not obj.file:
            return None
        return request.build_absolute_uri(obj.file.url) if request else obj.file.url


class AnnouncementSerializer(serializers.ModelSerializer):
    attachments = AnnouncementAttachmentSerializer(many=True, read_only=True)

    class Meta:
        model = Announcement
        fields = ('announcement_id', 'title', 'body', 'category', 'pinned', 'pin_until', 'created_at', 'department', 'attachments')

    def create(self, validated_data):
        # attachments handled in the view because they come in request.FILES
        return Announcement.objects.create(**validated_data)
