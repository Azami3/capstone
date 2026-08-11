from rest_framework import serializers
from .models import (Requester, Status, Platform, Request,
                     Approval, Attachment, Publication, ProcessingLog)


class RequesterSerializer(serializers.ModelSerializer):
    barangay_display = serializers.CharField(
        source='get_barangay_display', read_only=True
    )

    class Meta:
        model = Requester
        fields = '__all__'


class StatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Status
        fields = '__all__'


class PlatformSerializer(serializers.ModelSerializer):
    class Meta:
        model = Platform
        fields = '__all__'


class RequestSerializer(serializers.ModelSerializer):
    request_type_display = serializers.CharField(
        source='get_request_type_display', read_only=True
    )
    requester_name = serializers.SerializerMethodField(read_only=True)
    requester_email = serializers.CharField(
        source='requester.email', read_only=True, allow_null=True
    )
    requester_barangay_display = serializers.CharField(
        source='requester.get_barangay_display', read_only=True
    )
    status_display = serializers.CharField(
        source='status.status_name', read_only=True, allow_null=True
    )
    status_name = serializers.CharField(
        source='status.status_name', read_only=True, allow_null=True
    )
    attachments = serializers.SerializerMethodField()

    class Meta:
        model = Request
        fields = '__all__'

    def get_requester_name(self, obj):
        if obj.requester and obj.requester.contact_person:
            return obj.requester.contact_person
        if obj.requester and obj.requester.agency_name:
            return obj.requester.agency_name
        return obj.requester.email if obj.requester else None
    
    def get_attachments(self, obj):
        """Get all attachments for this request"""
        attachments = obj.attachments.all()
        serializer = AttachmentSerializer(attachments, many=True, context=self.context)
        return serializer.data


class ApprovalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Approval
        fields = '__all__'


class AttachmentSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()
    requester_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Attachment
        fields = '__all__'
    
    def get_file_url(self, obj):
        """Get the full URL for the attachment file"""
        if obj.file_path:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.file_path.url)
            # Fallback if no request context
            return f"/media/{obj.file_path.name}"
        return None

    def get_requester_name(self, obj):
        if obj.request and obj.request.requester:
            requester = obj.request.requester
            if requester.contact_person:
                return requester.contact_person
            if requester.agency_name:
                return requester.agency_name
            return requester.email
        return None


class PublicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Publication
        fields = '__all__'


class ProcessingLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProcessingLog
        fields = '__all__'
