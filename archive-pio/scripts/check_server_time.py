"""
Check local/server system time and timezone to help diagnose token expiry issues.

Usage:
    python check_server_time.py

This prints the current system time and timezone offset.
"""
from datetime import datetime, timezone
import time
import zoneinfo
import os


def main():
    now_utc = datetime.now(timezone.utc)
    try:
        tz_name = os.environ.get('TZ') or 'system'
        local_tz = datetime.now().astimezone().tzinfo
    except Exception:
        local_tz = None

    print('System time (UTC):', now_utc.isoformat())
    if local_tz:
        now_local = datetime.now().astimezone()
        print('Local time:', now_local.isoformat())
        try:
            print('Local timezone name:', str(local_tz))
        except Exception:
            pass
    else:
        print('Could not determine local timezone')

    print('Time.time():', time.time())


if __name__ == '__main__':
    main()
