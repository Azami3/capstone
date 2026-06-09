from django.contrib import admin

from .models import AccidentReport, DisasterReport


@admin.register(AccidentReport)
class AccidentReportAdmin(admin.ModelAdmin):
    list_display = ('accident_type', 'barangay', 'severity', 'injured_count', 'fatality_count', 'date_reported')
    list_filter = ('accident_type', 'severity', 'barangay', 'date_reported')
    search_fields = ('description', 'barangay')


@admin.register(DisasterReport)
class DisasterReportAdmin(admin.ModelAdmin):
    list_display = ('disaster_type', 'barangay', 'severity', 'affected_families', 'active_advisory', 'date_reported')
    list_filter = ('disaster_type', 'severity', 'barangay', 'active_advisory', 'date_reported')
    search_fields = ('description', 'barangay')
