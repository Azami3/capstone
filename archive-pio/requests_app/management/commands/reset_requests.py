from django.core.management.base import BaseCommand
from django.db import connection, transaction

from requests_app.models import (
    Approval,
    Attachment,
    ProcessingLog,
    Publication,
    Request,
    Requester,
)


class Command(BaseCommand):
    help = (
        'Delete all request-related data from the database. '
        'Use --reset-sequences to reset auto-increment counters after deletion.'
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--yes',
            action='store_true',
            help='Skip the confirmation prompt and run immediately.',
        )
        parser.add_argument(
            '--reset-sequences',
            action='store_true',
            help='Reset database auto-increment sequences for deleted models.',
        )

    def handle(self, *args, **options):
        if not options['yes']:
            answer = input(
                'This will permanently delete all request-related data and requesters. Continue? [y/N] '
            )
            if answer.strip().lower() != 'y':
                self.stdout.write(self.style.WARNING('Operation cancelled.'))
                return

        models = [ProcessingLog, Publication, Attachment, Approval, Request, Requester]

        with transaction.atomic():
            for model in models:
                deleted_count, _ = model.objects.all().delete()
                self.stdout.write(
                    f'Deleted {deleted_count} {model._meta.verbose_name_plural}.'
                )

            if options['reset_sequences']:
                sequence_sql = connection.ops.sequence_reset_sql(self.style, models)
                with connection.cursor() as cursor:
                    for sql in sequence_sql:
                        cursor.execute(sql)
                self.stdout.write(self.style.SUCCESS('Auto-increment sequences reset.'))

        self.stdout.write(self.style.SUCCESS('Request-related data cleanup complete.'))
