"""Storage layer.

Two modes:
1. Supabase mode  -> when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set.
2. Local JSON mode -> otherwise. Data lives in backend/data.json, seeded on
   first run from seed_data.py. Zero setup, perfect for local development.

Visitor analytics are stored in both modes (``visits`` list / table).
Privacy: only a SHA-256 hash of the browser-generated visitor id is stored.
Raw IP addresses are never stored.
"""

import copy
import hashlib
import json
import os
import re
import threading
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path

from .seed_data import SEED

DATA_FILE = Path(__file__).resolve().parent.parent / "data.json"
_lock = threading.Lock()


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _now_iso() -> str:
    return _now().isoformat()


def _parse_time(value) -> datetime | None:
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def parse_user_agent(user_agent: str) -> tuple[str, str]:
    """Very small, dependency-free browser/device detection."""
    ua = user_agent or ""
    low = ua.lower()
    if any(token in low for token in ("ipad", "tablet")):
        device = "tablet"
    elif any(token in low for token in ("mobi", "iphone", "android")):
        device = "mobile"
    else:
        device = "desktop"

    if "edg/" in low:
        browser = "Edge"
    elif "opr/" in low or "opera" in low:
        browser = "Opera"
    elif "firefox/" in low:
        browser = "Firefox"
    elif "chrome/" in low or "chromium/" in low:
        browser = "Chrome"
    elif "safari/" in low:
        browser = "Safari"
    else:
        browser = "Other"
    return device, browser


def _clean_path(path: str) -> str:
    path = (path or "/").strip()[:300]
    if not path.startswith("/"):
        path = "/" + path
    # Keep only the path part; drop any query string / fragment.
    path = re.split(r"[?#]", path, maxsplit=1)[0] or "/"
    return path


def _clean_referrer(referrer: str) -> str:
    referrer = (referrer or "").strip()[:500]
    # Store the origin only (scheme + host), never a full URL with query data.
    match = re.match(r"^(https?://[^/?#]+)", referrer)
    return match.group(1) if match else ""


def make_visit(payload: dict, user_agent: str) -> dict:
    device, browser = parse_user_agent(user_agent)
    return {
        "visitor_hash": hashlib.sha256(str(payload["visitor_id"]).encode("utf-8")).hexdigest(),
        "path": _clean_path(payload.get("path", "/")),
        "referrer": _clean_referrer(payload.get("referrer", "")),
        "device": device,
        "browser": browser,
        "created_at": _now_iso(),
    }


def compute_stats(visits: list[dict]) -> dict:
    """Aggregate visit rows into the dashboard statistics payload."""
    now = _now()
    today = now.date()
    rows = []
    for visit in visits:
        when = _parse_time(visit.get("created_at"))
        if when is not None:
            rows.append((when, visit))
    rows.sort(key=lambda item: item[0], reverse=True)

    def count_since(days: int) -> int:
        start = today - timedelta(days=days - 1)
        return sum(1 for when, _ in rows if when.date() >= start)

    per_day = []
    for offset in range(13, -1, -1):
        day = today - timedelta(days=offset)
        per_day.append(
            {
                "date": day.isoformat(),
                "visits": sum(1 for when, _ in rows if when.date() == day),
                "unique_visitors": len(
                    {v.get("visitor_hash") for when, v in rows if when.date() == day}
                ),
            }
        )

    def top(field: str, empty_label: str, limit: int = 8) -> list[dict]:
        counter = Counter((v.get(field) or empty_label) for _, v in rows)
        return [
            {"name": name, "visits": count}
            for name, count in counter.most_common(limit)
        ]

    devices = Counter((v.get("device") or "desktop") for _, v in rows)
    recent = [
        {
            "created_at": when.isoformat(),
            "path": v.get("path") or "/",
            "referrer": v.get("referrer") or "",
            "device": v.get("device") or "desktop",
            "browser": v.get("browser") or "Other",
        }
        for when, v in rows[:50]
    ]

    return {
        "total_visits": len(rows),
        "unique_visitors": len({v.get("visitor_hash") for _, v in rows if v.get("visitor_hash")}),
        "visits_today": sum(1 for when, _ in rows if when.date() == today),
        "visits_last_7_days": count_since(7),
        "visits_last_30_days": count_since(30),
        "per_day": per_day,
        "top_pages": top("path", "/"),
        "top_referrers": top("referrer", "Direct"),
        "devices": [
            {"name": name, "visits": devices.get(name, 0)}
            for name in ("desktop", "mobile", "tablet")
        ],
        "recent_visits": recent,
        "generated_at": now.isoformat(),
    }


def _normalise(data: dict) -> dict:
    """Fill in fields added by newer versions so old data.json files keep working."""
    data.setdefault("visits", [])
    data.setdefault("messages", [])
    for index, project in enumerate(data.get("projects", [])):
        project.setdefault("visible", True)
        project.setdefault("sort_order", index)
    for index, certificate in enumerate(data.get("certificates", [])):
        certificate.setdefault("visible", True)
        certificate.setdefault("sort_order", index)
    for message in data.get("messages", []):
        message.setdefault("read", False)
    profile = data.setdefault("profile", {})
    profile.setdefault("sections", {})
    return data


def _sorted(items: list[dict]) -> list[dict]:
    return sorted(items, key=lambda i: (i.get("sort_order", 0), i.get("id", 0)))


class JsonStore:
    mode = "local-json"

    def _load(self) -> dict:
        if not DATA_FILE.exists():
            data = _normalise(copy.deepcopy(SEED))
            self._save(data)
            return data
        return _normalise(json.loads(DATA_FILE.read_text(encoding="utf-8")))

    def _save(self, data: dict) -> None:
        DATA_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")

    def get_content(self, include_hidden: bool = False) -> dict:
        with _lock:
            data = self._load()
        projects = _sorted(data["projects"])
        certificates = _sorted(data["certificates"])
        if not include_hidden:
            projects = [p for p in projects if p.get("visible", True)]
            certificates = [c for c in certificates if c.get("visible", True)]
        return {
            "profile": data["profile"],
            "projects": projects,
            "certificates": certificates,
            "skills": data["skills"],
            "education": data["education"],
        }

    def _crud(self, collection: str, action: str, payload: dict | None = None, item_id: int | None = None):
        with _lock:
            data = self._load()
            items = data[collection]
            if action == "create":
                new_id = max([i["id"] for i in items], default=0) + 1
                if not payload.get("sort_order"):
                    payload = {**payload, "sort_order": len(items)}
                item = {"id": new_id, **payload}
                items.append(item)
                self._save(data)
                return item
            for index, item in enumerate(items):
                if item["id"] == item_id:
                    if action == "update":
                        items[index] = {"id": item_id, **payload}
                        self._save(data)
                        return items[index]
                    if action == "delete":
                        removed = items.pop(index)
                        self._save(data)
                        return removed
            return None

    def _reorder(self, collection: str, ids: list[int]) -> list[dict]:
        with _lock:
            data = self._load()
            by_id = {item["id"]: item for item in data[collection]}
            ordered = []
            for index, item_id in enumerate(ids):
                item = by_id.get(item_id)
                if item is not None:
                    item["sort_order"] = index
                    ordered.append(item)
            # Anything not listed keeps its relative order after the listed items.
            rest = [i for i in _sorted(data[collection]) if i["id"] not in set(ids)]
            for offset, item in enumerate(rest):
                item["sort_order"] = len(ordered) + offset
            self._save(data)
            return _sorted(data[collection])

    def create_project(self, payload): return self._crud("projects", "create", payload)
    def update_project(self, item_id, payload): return self._crud("projects", "update", payload, item_id)
    def delete_project(self, item_id): return self._crud("projects", "delete", None, item_id)
    def reorder_projects(self, ids): return self._reorder("projects", ids)
    def create_certificate(self, payload): return self._crud("certificates", "create", payload)
    def update_certificate(self, item_id, payload): return self._crud("certificates", "update", payload, item_id)
    def delete_certificate(self, item_id): return self._crud("certificates", "delete", None, item_id)
    def reorder_certificates(self, ids): return self._reorder("certificates", ids)

    def update_profile(self, payload: dict) -> dict:
        with _lock:
            data = self._load()
            data["profile"] = payload
            self._save(data)
            return data["profile"]

    def add_message(self, payload: dict) -> dict:
        with _lock:
            data = self._load()
            message = {
                "id": max([m["id"] for m in data["messages"]], default=0) + 1,
                **payload,
                "read": False,
                "created_at": _now_iso(),
            }
            data["messages"].append(message)
            self._save(data)
            return message

    def list_messages(self) -> list:
        with _lock:
            return list(reversed(self._load()["messages"]))

    def mark_message_read(self, item_id: int, read: bool = True):
        with _lock:
            data = self._load()
            for message in data["messages"]:
                if message["id"] == item_id:
                    message["read"] = read
                    self._save(data)
                    return message
            return None

    def delete_message(self, item_id: int):
        with _lock:
            data = self._load()
            for index, message in enumerate(data["messages"]):
                if message["id"] == item_id:
                    removed = data["messages"].pop(index)
                    self._save(data)
                    return removed
            return None

    def record_visit(self, payload: dict, user_agent: str) -> dict:
        visit = make_visit(payload, user_agent)
        with _lock:
            data = self._load()
            visit = {"id": max([v.get("id", 0) for v in data["visits"]], default=0) + 1, **visit}
            data["visits"].append(visit)
            self._save(data)
            return visit

    def analytics_stats(self) -> dict:
        with _lock:
            visits = list(self._load()["visits"])
        return compute_stats(visits)


class _RestResult:
    def __init__(self, data):
        self.data = data if isinstance(data, list) else []


class _RestQuery:
    """Minimal PostgREST query builder covering exactly what SupabaseStore uses.

    Direct REST (httpx) instead of supabase-py: the pinned supabase-py rejects
    the new sb_secret_ keys at create_client ("Invalid API key"), while the
    PostgREST API accepts both sb_secret_ and legacy service_role JWT keys
    in the apikey header.
    """

    def __init__(self, client, table):
        self._client = client
        self._table = table
        self._method = "GET"
        self._payload = None
        self._params = {}

    def select(self, columns="*"):
        self._method = "GET"
        self._params["select"] = columns
        return self

    def insert(self, payload):
        self._method = "POST"
        self._payload = payload
        return self

    def update(self, payload):
        self._method = "PATCH"
        self._payload = payload
        return self

    def delete(self):
        self._method = "DELETE"
        return self

    def upsert(self, payload):
        self._method = "POST"
        self._payload = payload
        self._upsert = True
        return self

    def eq(self, column, value):
        self._params[column] = f"eq.{value}"
        return self

    def order(self, column, desc=False):
        self._params["order"] = f"{column}.{'desc' if desc else 'asc'}"
        return self

    def limit(self, count):
        self._params["limit"] = str(count)
        return self

    def execute(self):
        headers = {"Prefer": "return=representation"}
        if getattr(self, "_upsert", False):
            headers["Prefer"] = "return=representation,resolution=merge-duplicates"
        response = self._client.request(
            self._method, f"/rest/v1/{self._table}",
            params=self._params, json=self._payload, headers=headers,
        )
        response.raise_for_status()
        return _RestResult(response.json() if response.content else [])


class _RestDb:
    def __init__(self, url, key):
        import httpx

        headers = {"apikey": key, "Content-Type": "application/json"}
        if key.startswith("eyJ"):  # legacy service_role JWT
            headers["Authorization"] = f"Bearer {key}"
        self._client = httpx.Client(
            base_url=url.rstrip("/"), headers=headers, timeout=15, trust_env=False
        )

    def table(self, name):
        return _RestQuery(self._client, name)


class SupabaseStore:
    mode = "supabase"

    def __init__(self, url: str, service_role_key: str):
        self.db = _RestDb(url, service_role_key)

    def get_content(self, include_hidden: bool = False) -> dict:
        profile_rows = self.db.table("profile").select("data").eq("id", 1).execute().data
        profile = profile_rows[0]["data"] if profile_rows else SEED["profile"]
        profile.setdefault("sections", {})
        projects = _sorted(self.db.table("projects").select("*").order("id").execute().data)
        certificates = _sorted(self.db.table("certificates").select("*").order("id").execute().data)
        if not include_hidden:
            projects = [p for p in projects if p.get("visible", True)]
            certificates = [c for c in certificates if c.get("visible", True)]
        skill_rows = self.db.table("skills").select("*").order("id").execute().data
        education = self.db.table("education").select("*").order("id").execute().data
        skills: dict[str, list[str]] = {}
        for row in skill_rows:
            skills.setdefault(row["category"], []).append(row["name"])
        return {
            "profile": profile,
            "projects": projects,
            "certificates": certificates,
            "skills": [{"category": c, "items": items} for c, items in skills.items()],
            "education": education,
        }

    def _insert(self, table, payload):
        return self.db.table(table).insert(payload).execute().data[0]

    def _update(self, table, item_id, payload):
        rows = self.db.table(table).update(payload).eq("id", item_id).execute().data
        return rows[0] if rows else None

    def _delete(self, table, item_id):
        rows = self.db.table(table).delete().eq("id", item_id).execute().data
        return rows[0] if rows else None

    def _reorder(self, table, ids):
        for index, item_id in enumerate(ids):
            self.db.table(table).update({"sort_order": index}).eq("id", item_id).execute()
        return _sorted(self.db.table(table).select("*").order("id").execute().data)

    def create_project(self, payload): return self._insert("projects", payload)
    def update_project(self, item_id, payload): return self._update("projects", item_id, payload)
    def delete_project(self, item_id): return self._delete("projects", item_id)
    def reorder_projects(self, ids): return self._reorder("projects", ids)
    def create_certificate(self, payload): return self._insert("certificates", payload)
    def update_certificate(self, item_id, payload): return self._update("certificates", item_id, payload)
    def delete_certificate(self, item_id): return self._delete("certificates", item_id)
    def reorder_certificates(self, ids): return self._reorder("certificates", ids)

    def update_profile(self, payload: dict) -> dict:
        self.db.table("profile").upsert({"id": 1, "data": payload}).execute()
        return payload

    def add_message(self, payload: dict) -> dict:
        return self._insert("messages", payload)

    def list_messages(self) -> list:
        return self.db.table("messages").select("*").order("id", desc=True).execute().data

    def mark_message_read(self, item_id: int, read: bool = True):
        return self._update("messages", item_id, {"read": read})

    def delete_message(self, item_id: int):
        return self._delete("messages", item_id)

    def record_visit(self, payload: dict, user_agent: str) -> dict:
        visit = make_visit(payload, user_agent)
        # Let Postgres set created_at (default now()) for a single clock source.
        visit.pop("created_at", None)
        return self._insert("visits", visit)

    def analytics_stats(self) -> dict:
        visits = (
            self.db.table("visits")
            .select("visitor_hash,path,referrer,device,browser,created_at")
            .order("created_at", desc=True)
            .limit(10000)
            .execute()
            .data
        )
        return compute_stats(visits)


def get_store():
    url = os.getenv("SUPABASE_URL", "").strip()
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if url and key:
        return SupabaseStore(url, key)
    return JsonStore()
