"""
24-Hour Ephemeral Clinical Data Cleanup Script for Supabase
------------------------------------------------------------
Automatically purges:
1. Blood smear images in Supabase Storage ('smears' bucket) older than 24 hours.
2. Clinical analysis records in Supabase Database ('analyses' table) older than 24 hours.

Usage:
    python scripts/cleanup_supabase_24h.py

Required Environment Variables:
    SUPABASE_URL             - e.g. https://xyz.supabase.co
    SUPABASE_SERVICE_ROLE_KEY - Admin service role key (bypasses RLS to purge expired data)
"""

import os
import sys
from datetime import datetime, timezone, timedelta

try:
    from supabase import create_client, Client
except ImportError:
    print("Error: 'supabase' package is not installed.")
    print("Run: pip install supabase")
    sys.exit(1)


def purge_expired_supabase_data(hours: int = 24):
    url = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")

    if not url or not key:
        print("[ERROR] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.")
        print("Please export them before running:")
        print("  set SUPABASE_URL=https://<your-project>.supabase.co")
        print("  set SUPABASE_SERVICE_ROLE_KEY=<your-service-role-secret-key>")
        sys.exit(1)

    supabase: Client = create_client(url, key)
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    cutoff_iso = cutoff.isoformat()

    print("=" * 60)
    print(f"SICKLESIGHT 24-HOUR DATA PURGE PROTOCOL (TTL: {hours}h)")
    print(f"Current UTC Time : {datetime.now(timezone.utc).isoformat()}")
    print(f"Expiration Cutoff: {cutoff_iso}")
    print("=" * 60)

    # 1. Purge Expired Storage Bucket Files ('smears')
    bucket_name = "smears"
    purged_files_count = 0
    try:
        files = supabase.storage.from_(bucket_name).list()
        files_to_delete = []

        for f in files:
            created_at_str = f.get("created_at") or f.get("updated_at")
            if created_at_str:
                # Parse ISO timestamp
                try:
                    f_time = datetime.fromisoformat(created_at_str.replace("Z", "+00:00"))
                    if f_time < cutoff:
                        files_to_delete.append(f["name"])
                except Exception as parse_err:
                    pass

        if files_to_delete:
            print(f"[STORAGE] Found {len(files_to_delete)} expired smear image(s) > {hours}h old.")
            res = supabase.storage.from_(bucket_name).remove(files_to_delete)
            purged_files_count = len(files_to_delete)
            print(f"[STORAGE] Successfully purged {purged_files_count} image(s) from bucket '{bucket_name}'.")
        else:
            print(f"[STORAGE] Bucket '{bucket_name}' has 0 expired images older than {hours} hours.")

    except Exception as e:
        print(f"[STORAGE WARNING] Could not clean storage bucket '{bucket_name}': {e}")

    # 2. Purge Expired Database Records ('analyses')
    purged_records_count = 0
    try:
        del_res = supabase.table("analyses").delete().lt("created_at", cutoff_iso).execute()
        purged_records_count = len(del_res.data) if del_res.data else 0
        print(f"[DATABASE] Purged {purged_records_count} expired record(s) from 'analyses' table.")
    except Exception as e:
        print(f"[DATABASE WARNING] Could not clean table 'analyses': {e}")

    print("=" * 60)
    print(f"[CLEANUP COMPLETE] Total: {purged_files_count} file(s), {purged_records_count} DB record(s) purged.")
    print("=" * 60)


if __name__ == "__main__":
    purge_expired_supabase_data(hours=24)
