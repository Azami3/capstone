from decimal import Decimal

from django.db import models

from requests_app.models import BARANGAY_CHOICES, BARANGAY_COORDINATES


class AccidentReport(models.Model):
    ACCIDENT_TYPE_CHOICES = [
        ('motorcycle_accident', 'Motorcycle Accident'),
        ('vehicle_collision', 'Vehicle Collision'),
        ('pedestrian_accident', 'Pedestrian Accident'),
        ('bicycle_accident', 'Bicycle Accident'),
        ('other', 'Other'),
    ]

    SEVERITY_CHOICES = [
        ('minor', 'Minor'),
        ('moderate', 'Moderate'),
        ('severe', 'Severe'),
    ]

    accident_type = models.CharField(max_length=50, choices=ACCIDENT_TYPE_CHOICES)
    barangay = models.CharField(max_length=100, choices=BARANGAY_CHOICES)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES, default='minor')
    injured_count = models.PositiveIntegerField(default=0)
    fatality_count = models.PositiveIntegerField(default=0)
    description = models.TextField(blank=True)
    date_reported = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if (not self.latitude or not self.longitude) and self.barangay in BARANGAY_COORDINATES:
            lat, lng = BARANGAY_COORDINATES[self.barangay]
            self.latitude = Decimal(str(lat))
            self.longitude = Decimal(str(lng))
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.get_accident_type_display()} - {self.get_barangay_display()}"


class DisasterReport(models.Model):
    DISASTER_TYPE_CHOICES = [
        ('flood', 'Flood'),
        ('strong_wind', 'Strong Wind'),
        ('landslide', 'Landslide'),
        ('fire', 'Fire'),
        ('storm_surge', 'Storm Surge'),
        ('other', 'Other'),
    ]

    SEVERITY_CHOICES = [
        ('low', 'Low'),
        ('moderate', 'Moderate'),
        ('severe', 'Severe'),
    ]

    disaster_type = models.CharField(max_length=50, choices=DISASTER_TYPE_CHOICES)
    barangay = models.CharField(max_length=100, choices=BARANGAY_CHOICES)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES, default='low')
    affected_families = models.PositiveIntegerField(default=0)
    evacuated_persons = models.PositiveIntegerField(default=0)
    active_advisory = models.BooleanField(default=False)
    description = models.TextField(blank=True)
    date_reported = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if (not self.latitude or not self.longitude) and self.barangay in BARANGAY_COORDINATES:
            lat, lng = BARANGAY_COORDINATES[self.barangay]
            self.latitude = Decimal(str(lat))
            self.longitude = Decimal(str(lng))
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.get_disaster_type_display()} - {self.get_barangay_display()}"
