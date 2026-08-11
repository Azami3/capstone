from dashboard.models import DisasterReport
from django.db.models import Count, Sum

print("=== DISASTER ANALYTICS DATA ===")
total = DisasterReport.objects.count()
active_advisories = DisasterReport.objects.filter(active_advisory=True).count()
affected_total = DisasterReport.objects.aggregate(total=Sum('affected_families'))['total'] or 0

print(f"Total Disaster Reports: {total}")
print(f"Active Advisories: {active_advisories}")
print(f"Total Affected Families: {affected_total}")

print("\n=== DISASTER TYPE DISTRIBUTION ===")
disasters = DisasterReport.objects.values('disaster_type').annotate(count=Count('disaster_type'))
for d in disasters:
    print(f"  {d['disaster_type']}: {d['count']}")

print("\n=== SEVERITY DISTRIBUTION ===")
severity = DisasterReport.objects.values('severity').annotate(count=Count('severity'))
for s in severity:
    print(f"  {s['severity']}: {s['count']}")

print("\n=== SAMPLE RECORDS ===")
for disaster in DisasterReport.objects.all()[:5]:
    print(f"  {disaster.get_disaster_type_display()} in {disaster.get_barangay_display()}")
    print(f"    Severity: {disaster.get_severity_display()}, Affected: {disaster.affected_families} families")
