from rest_framework import serializers
from .models import FileType, MediaFile


class FileTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = FileType
        fields = '__all__'


class MediaFileSerializer(serializers.ModelSerializer):
    type = serializers.SerializerMethodField()
    file_url = serializers.SerializerMethodField()
    
    class Meta:
        model = MediaFile
        fields = '__all__'
        extra_kwargs = {
            'request': {'required': False, 'allow_null': True},
        }
    
    def get_type(self, obj):
        """Get the computed file type"""
        return obj.get_file_type()
    
    def get_file_url(self, obj):
        """Get the full URL for the file"""
        if obj.file_path:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.file_path.url)
            # Fallback if no request context
            return f"/media/{obj.file_path.name}"
        return None
