from django.utils import timezone
from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action
from .models import Announcement, AnnouncementAttachment
from .serializers import AnnouncementSerializer, AnnouncementAttachmentSerializer


class AnnouncementViewSet(viewsets.ModelViewSet):
    serializer_class = AnnouncementSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        expired = Announcement.objects.filter(pinned=True, pin_until__isnull=False, pin_until__lt=timezone.now())
        if expired.exists():
            expired.update(pinned=False)
        return Announcement.objects.all().order_by('-pinned', '-created_at')

    def create(self, request, *args, **kwargs):
        # Accept multipart/form-data with optional 'attachments' file inputs
        data = {
            'title': request.data.get('title', ''),
            'body': request.data.get('body', ''),
            'category': request.data.get('category', 'General'),
            'pinned': request.data.get('pinned', 'false') in ['true', 'True', '1', True],
            'pin_until': request.data.get('pin_until') or None,
            'department': request.data.get('department', 'Office of the Mayor'),
        }
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        announcement = serializer.save()

        files = request.FILES.getlist('attachments')
        for f in files:
            AnnouncementAttachment.objects.create(announcement=announcement, file=f, name=f.name)

        out = self.get_serializer(announcement, context={'request': request})
        headers = self.get_success_headers(out.data)
        return Response(out.data, status=status.HTTP_201_CREATED, headers=headers)

    @action(detail=True, methods=['post'])
    def attachments(self, request, pk=None):
        announcement = self.get_object()
        files = request.FILES.getlist('files')
        created = []
        for f in files:
            att = AnnouncementAttachment.objects.create(announcement=announcement, file=f, name=f.name)
            created.append(AnnouncementAttachmentSerializer(att, context={'request': request}).data)
        return Response(created, status=status.HTTP_201_CREATED)
