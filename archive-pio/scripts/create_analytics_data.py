import os
import sys
from pathlib import Path
from datetime import datetime, timedelta
import random

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

import django
django.setup()

from dashboard.models import DisasterReport, AccidentReport
from requests_app.models import BARANGAY_CHOICES, BARANGAY_COORDINATES


def create_dummy_disasters():
    """Create diverse dummy disaster data for analytics and prediction"""
    
    disaster_types = ['flood', 'strong_wind', 'landslide', 'fire', 'storm_surge', 'other']
    severities = ['low', 'moderate', 'severe']
    barangay_codes = [code for code, _ in BARANGAY_CHOICES]
    
    # Generate data over the last 6 months
    end_date = datetime.now().date()
    start_date = end_date - timedelta(days=180)
    
    disasters_created = 0
    
    # Create 150-200 disaster reports with realistic patterns
    for i in range(180):
        disaster_type = random.choice(disaster_types)
        barangay = random.choice(barangay_codes)
        severity = random.choice(severities)
        
        # Heavier disasters should have higher affected populations
        if severity == 'severe':
            affected_families = random.randint(50, 500)
            evacuated = random.randint(100, 2000)
            active = random.choice([True, True, False])  # More likely to be active
        elif severity == 'moderate':
            affected_families = random.randint(10, 100)
            evacuated = random.randint(20, 500)
            active = random.choice([True, False, False])
        else:  # low
            affected_families = random.randint(0, 30)
            evacuated = random.randint(0, 100)
            active = random.choice([True, False, False, False])
        
        # Random date within the range
        random_days = random.randint(0, (end_date - start_date).days)
        date_reported = start_date + timedelta(days=random_days)
        
        description = f"{disaster_type.replace('_', ' ').title()} incident affecting {affected_families} families"
        
        try:
            disaster = DisasterReport.objects.create(
                disaster_type=disaster_type,
                barangay=barangay,
                severity=severity,
                affected_families=affected_families,
                evacuated_persons=evacuated,
                active_advisory=active,
                description=description,
                date_reported=date_reported,
            )
            disasters_created += 1
        except Exception as e:
            print(f"Error creating disaster: {e}")
    
    print(f"✓ Created {disasters_created} disaster reports")
    return disasters_created


def create_dummy_accidents():
    """Create diverse dummy accident data for analytics and prediction"""
    
    accident_types = ['motorcycle_accident', 'vehicle_collision', 'pedestrian_accident', 'bicycle_accident', 'other']
    severities = ['minor', 'moderate', 'severe']
    barangay_codes = [code for code, _ in BARANGAY_CHOICES]
    
    # Generate data over the last 6 months
    end_date = datetime.now().date()
    start_date = end_date - timedelta(days=180)
    
    accidents_created = 0
    
    # Create 250-300 accident reports (accidents are more frequent than disasters)
    for i in range(280):
        accident_type = random.choice(accident_types)
        barangay = random.choice(barangay_codes)
        severity = random.choice(severities)
        
        # Traffic patterns: severe accidents have higher casualty counts
        if severity == 'severe':
            injured = random.randint(2, 10)
            fatalities = random.randint(0, 3)
        elif severity == 'moderate':
            injured = random.randint(1, 4)
            fatalities = random.choice([0, 0, 1])  # Mostly 0
        else:  # minor
            injured = random.randint(0, 2)
            fatalities = 0
        
        # Random date within the range
        random_days = random.randint(0, (end_date - start_date).days)
        date_reported = start_date + timedelta(days=random_days)
        
        description = f"{accident_type.replace('_', ' ').title()} with {injured} injured"
        
        try:
            accident = AccidentReport.objects.create(
                accident_type=accident_type,
                barangay=barangay,
                severity=severity,
                injured_count=injured,
                fatality_count=fatalities,
                description=description,
                date_reported=date_reported,
            )
            accidents_created += 1
        except Exception as e:
            print(f"Error creating accident: {e}")
    
    print(f"✓ Created {accidents_created} accident reports")
    return accidents_created


def display_summary():
    """Display summary statistics"""
    print("\n" + "="*50)
    print("ANALYTICS DATA SUMMARY")
    print("="*50)
    
    # Disaster stats
    disaster_count = DisasterReport.objects.count()
    accident_count = AccidentReport.objects.count()
    
    print(f"\n📊 DISASTERS: {disaster_count} total reports")
    
    from django.db.models import Count, Sum
    
    # Disaster breakdown
    disasters_by_type = DisasterReport.objects.values('disaster_type').annotate(count=Count('disaster_type')).order_by('-count')
    print("  By Type:")
    for item in disasters_by_type:
        print(f"    - {item['disaster_type']}: {item['count']}")
    
    disasters_by_severity = DisasterReport.objects.values('severity').annotate(count=Count('severity')).order_by('-count')
    print("  By Severity:")
    for item in disasters_by_severity:
        print(f"    - {item['severity']}: {item['count']}")
    
    disaster_stats = DisasterReport.objects.aggregate(
        total_affected=Sum('affected_families'),
        total_evacuated=Sum('evacuated_persons'),
    )
    active_count = DisasterReport.objects.filter(active_advisory=True).count()
    print(f"  Total Affected Families: {disaster_stats['total_affected'] or 0}")
    print(f"  Total Evacuated: {disaster_stats['total_evacuated'] or 0}")
    print(f"  Active Advisories: {active_count}")
    
    # Accident stats
    print(f"\n🚗 ACCIDENTS: {accident_count} total reports")
    
    accidents_by_type = AccidentReport.objects.values('accident_type').annotate(count=Count('accident_type')).order_by('-count')
    print("  By Type:")
    for item in accidents_by_type:
        print(f"    - {item['accident_type']}: {item['count']}")
    
    accidents_by_severity = AccidentReport.objects.values('severity').annotate(count=Count('severity')).order_by('-count')
    print("  By Severity:")
    for item in accidents_by_severity:
        print(f"    - {item['severity']}: {item['count']}")
    
    accident_stats = AccidentReport.objects.aggregate(
        total_injured=Sum('injured_count'),
        total_fatalities=Sum('fatality_count'),
    )
    print(f"  Total Injured: {accident_stats['total_injured'] or 0}")
    print(f"  Total Fatalities: {accident_stats['total_fatalities'] or 0}")
    
    print("\n✅ Data ready for prediction models!")
    print("="*50 + "\n")


if __name__ == '__main__':
    print("Creating dummy analytics data...\n")
    
    # Clear existing data if you want fresh start (optional)
    # DisasterReport.objects.all().delete()
    # AccidentReport.objects.all().delete()
    # print("Cleared existing data\n")
    
    create_dummy_disasters()
    create_dummy_accidents()
    display_summary()
