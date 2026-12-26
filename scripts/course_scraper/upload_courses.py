#!/usr/bin/env python3
"""Upsert scraped course rows into Supabase public.course."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parent.parent
INPUT = Path(__file__).with_name("courses.json")
BATCH_SIZE = 500


def load_local_env() -> None:
    env_file = ROOT / ".env.local"
    if not env_file.exists():
        return
    for line in env_file.read_text(encoding="utf-8").splitlines():
        key, separator, value = line.partition("=")
        if separator and key.strip() and key.strip() not in os.environ:
            os.environ[key.strip()] = value.strip().strip("\"'")


def read_courses() -> list[dict[str, object]]:
    rows = json.loads(INPUT.read_text(encoding="utf-8"))
    if not isinstance(rows, list) or not rows:
        raise ValueError(f"{INPUT} must contain a non-empty JSON array")
    seen: set[int] = set()
    for row in rows:
        if not isinstance(row, dict) or not isinstance(row.get("id"), int):
            raise ValueError("Every course row must have an integer id")
        if row["id"] in seen:
            raise ValueError(f"Duplicate course id: {row['id']}")
        seen.add(row["id"])
        if set(row) != {"id", "code", "name"}:
            raise ValueError(f"Course {row['id']} has fields that do not match public.course")
    return rows


def request_json(url: str, key: str, method: str, body: object | None = None, prefer: str = "") -> object:
    headers = {
        "apikey": key,
        "Accept": "application/json",
    }
    # New sb_secret keys are opaque API keys, not JWTs. Legacy service_role
    # keys are JWTs and continue to use Authorization for PostgREST.
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = f"Bearer {key}"
    data = None
    if body is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode("utf-8")
    if prefer:
        headers["Prefer"] = prefer
    req = Request(url, data=data, headers=headers, method=method)
    try:
        with urlopen(req, timeout=60) as response:
            payload = response.read()
            return json.loads(payload) if payload else None
    except HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Supabase returned HTTP {error.code}: {detail}") from error
    except URLError as error:
        raise RuntimeError(f"Could not reach Supabase: {error.reason}") from error


def main() -> int:
    load_local_env()
    supabase_url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "").rstrip("/")
    secret_key = os.environ.get("SUPABASE_SECRET_KEY", "") or os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not supabase_url or not secret_key:
        print("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local or the environment (legacy SUPABASE_SERVICE_ROLE_KEY also works).", file=sys.stderr)
        return 1

    try:
        courses = read_courses()
        endpoint = f"{supabase_url}/rest/v1/course?{urlencode({'on_conflict': 'id'})}"
        for start in range(0, len(courses), BATCH_SIZE):
            batch = courses[start : start + BATCH_SIZE]
            request_json(endpoint, secret_key, "POST", batch, "resolution=merge-duplicates,return=minimal")
            print(f"Uploaded {min(start + len(batch), len(courses))}/{len(courses)} courses", file=sys.stderr)

        expected_ids = {int(row["id"]) for row in courses}
        verified_ids: set[int] = set()
        for start in range(0, len(courses), BATCH_SIZE):
            ids = sorted(expected_ids)[start : start + BATCH_SIZE]
            query = urlencode({"select": "id", "id": f"in.({','.join(map(str, ids))})"})
            found = request_json(f"{supabase_url}/rest/v1/course?{query}", secret_key, "GET")
            if isinstance(found, list):
                verified_ids.update(int(row["id"]) for row in found if isinstance(row, dict) and "id" in row)
        if verified_ids != expected_ids:
            raise RuntimeError(f"Upload verification failed: found {len(verified_ids)} of {len(expected_ids)} scraped IDs")
    except (OSError, ValueError, RuntimeError) as error:
        print(f"error: {error}", file=sys.stderr)
        return 1

    print(f"Verified {len(verified_ids)} courses in public.course")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
