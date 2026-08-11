from rest_framework import viewsets, permissions
from .models import FileType, MediaFile
from .serializers import FileTypeSerializer, MediaFileSerializer
from logs.utils import log_action


class FileTypeViewSet(viewsets.ModelViewSet):
    queryset = FileType.objects.all()
    serializer_class = FileTypeSerializer
    permission_classes = [permissions.IsAuthenticated]


class MediaFileViewSet(viewsets.ModelViewSet):
    queryset = MediaFile.objects.all()
    serializer_class = MediaFileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        # Extract category from request data, default to 'media' if not provided
        category = self.request.data.get('category', 'media')
        instance = serializer.save(category=category)
        
        # Capture file size from the uploaded file
        if instance.file_path:
            instance.file_size = instance.file_path.size
            instance.save(update_fields=['file_size'])
        log_action(self.request.user, 'UPLOAD MEDIA',
                   f'Uploaded media: {instance.file_name} ({instance.file_size} bytes, category: {instance.category})')

    def perform_destroy(self, instance):
        log_action(self.request.user, 'DELETE MEDIA',
                   f'Deleted media: {instance.file_name}')
        instance.delete()
