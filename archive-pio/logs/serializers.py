from django.contrib.auth import get_user_model
from rest_framework import serializers
from .models import ActivityLog


User = get_user_model()


class ActivityLogUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email']


class ActivityLogSerializer(serializers.ModelSerializer):
    user = ActivityLogUserSerializer(read_only=True)

    class Meta:
        model = ActivityLog
        fields = ['log_id', 'user', 'action', 'description', 'created_at']
