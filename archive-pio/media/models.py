from django.db import models


class FileType(models.Model):
    file_type_id = models.AutoField(primary_key=True)
    file_type_name = models.CharField(max_length=50)

    def __str__(self):
        return self.file_type_name


class MediaFile(models.Model):
    CATEGORY_CHOICES = [
        ('media', 'Media'),
        ('document', 'Document'),
    ]
    
    file_id = models.AutoField(primary_key=True)
    request = models.ForeignKey(
        'requests_app.Request',
        on_delete=models.CASCADE, related_name='media_files', null=True, blank=True
    )
    file_type = models.ForeignKey(
        FileType, on_delete=models.SET_NULL, null=True
    )
    file_name = models.CharField(max_length=255)
    file_path = models.FileField(upload_to='media_files/%Y/%m/')
    file_size = models.BigIntegerField(default=0, help_text="File size in bytes")
    category = models.CharField(
        max_length=20, 
        choices=CATEGORY_CHOICES, 
        default='media',
        help_text="Category of the file (media or document)"
    )
    description = models.TextField(blank=True, null=True, help_text="Optional description for the file")
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def get_file_type(self):
        """Determine file type based on file extension and MIME type"""
        if not self.file_name:
            return 'other'
        
        name_lower = self.file_name.lower()
        
        # Check image types
        if name_lower.endswith(('.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg')):
            return 'image'
        
        # Check video types
        if name_lower.endswith(('.mp4', '.avi', '.mov', '.mkv', '.webm', '.flv', '.wmv')):
            return 'video'
        
        # Check document types
        if name_lower.endswith(('.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv')):
            return 'document'
        
        return 'other'

    def __str__(self):
        return self.file_name
