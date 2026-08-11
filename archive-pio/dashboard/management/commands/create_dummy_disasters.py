from django.core.management.base import BaseCommand
from datetime import timedelta
from django.utils import timezone
from dashboard.models import DisasterReport
from decimal import Decimal
import random


class Command(BaseCommand):
    help = 'Create dummy disaster data for testing within Gumaca bounds'

    # Gumaca bounds: latitude 13.7906657 to 14.0030234, longitude 122.0193583 to 122.2180937
    GUMACA_BOUNDS = {
        'min_lat': 13.7906657,
        'max_lat': 14.0030234,
        'min_lng': 122.0193583,
        'max_lng': 122.2180937,
    }

    def add_arguments(self, parser):
        parser.add_argument(
            '--count',
            type=int,
            default=20,
            help='Number of dummy disaster records to create (default: 20)',
        )

    def generate_gumaca_coordinates(self):
        """Generate random coordinates within Gumaca bounds"""
        lat = random.uniform(self.GUMACA_BOUNDS['min_lat'], self.GUMACA_BOUNDS['max_lat'])
        lng = random.uniform(self.GUMACA_BOUNDS['min_lng'], self.GUMACA_BOUNDS['max_lng'])
        return Decimal(str(round(lat, 6))), Decimal(str(round(lng, 6)))

    def handle(self, *args, **options):
        count = options['count']

        disaster_types = [choice[0] for choice in DisasterReport.DISASTER_TYPE_CHOICES]
        severity_levels = [choice[0] for choice in DisasterReport.SEVERITY_CHOICES]
        barangays = [
            'adia_bitaog', 'anonangin', 'bagong_buhay', 'bamban', 'bantad', 'batong_dalig',
            'biga', 'binambang', 'buensuceso', 'bungahan', 'butaguin', 'calumangin',
            'camohaguin', 'casasahan_ibaba', 'casasahan_ilaya', 'cawayan', 'gayagayaan',
            'gitnang_barrio', 'hagakhakin', 'hardinan', 'inaclagan', 'inagbuhan_ilaya',
            'labnig', 'laguna', 'lagyo', 'mabini', 'mabunga', 'malabtog', 'manlayaan',
            'marcelo_h_del_pilar', 'mataas_na_bundok', 'maunlad', 'pagsabangan', 'panikihan',
            'penafrancia', 'pipisik', 'progreso', 'rizal', 'rosario', 'san_agustin',
            'san_diego_bukid', 'san_diego_poblacion', 'san_isidro_kanluran', 'san_isidro_silangan',
            'san_juan_de_jesus', 'san_vicente', 'sastre', 'tabing_dagat', 'tumayan',
            'villa_arcaya', 'villa_bota', 'villa_fuerte', 'villa_mendoza', 'villa_nava',
            'villa_padua', 'villa_perez', 'villa_principe', 'villa_tanada', 'villa_victoria',
        ]

        descriptions = [
            'Flash flooding in low-lying areas',
            'Strong winds causing property damage',
            'Landslide at upland area',
            'House fire in residential area',
            'Storm surge from typhoon',
            'Heavy rainfall causing flooding',
            'Strong winds destroying trees and power lines',
            'Soil erosion and landslide risk',
            'Widespread fire affecting multiple structures',
            'Coastal flooding and inundation',
            'Heavy downpour causing drainage overflow',
            'Gusting winds affecting buildings',
            'Ground instability in hilly areas',
            'Fire spreading to adjacent structures',
            'High tide and wave surge',
        ]

        created_count = 0
        today = timezone.now().date()

        for i in range(count):
            try:
                lat, lng = self.generate_gumaca_coordinates()
                disaster = DisasterReport(
                    disaster_type=random.choice(disaster_types),
                    barangay=random.choice(barangays),
                    latitude=lat,
                    longitude=lng,
                    severity=random.choice(severity_levels),
                    affected_families=random.randint(5, 500),
                    evacuated_persons=random.randint(10, 1500),
                    active_advisory=random.choice([True, False, False, False]),  # 25% chance of active
                    description=random.choice(descriptions),
                    date_reported=today - timedelta(days=random.randint(0, 60)),
                )
                disaster.save()
                created_count += 1

            except Exception as e:
                self.stdout.write(
                    self.style.ERROR(f'Error creating disaster record: {str(e)}')
                )

        self.stdout.write(
            self.style.SUCCESS(f'Successfully created {created_count} dummy disaster records with Gumaca coordinates')
        )
