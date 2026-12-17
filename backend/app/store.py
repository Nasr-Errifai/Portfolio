"""Storage layer.

Two modes:
1. Supabase mode  -> when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set.
2. Local JSON mode -> otherwise. Data lives in backend/data.json, seeded on
   first run from seed_data.py. Zero setup, perfect for local development.
"""

import copy
import json
import os
import threading
from datetime import datetime, timezone
from pathlib import Path

from .seed_data import SEED

DATA_FILE = Path(__file__).resolve().parent.parent / "data.json"
_lock = threading.Lock()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


class JsonStore:
    mode = "local-json"

    def _load(self) -> dict:
        if not DATA_FILE.exists():
            data = copy.deepcopy(SEED)
            self._save(data)
            return data
        return json.loads(DATA_FILE.read_text(encoding="utf-8"))

    def _save(self, data: dict) -> None:
        DATA_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")

    def get_content(self) -> dict:
        with _lock:
            data = self._load()
        return {k: data[k] for k in ("profile", "projects", "certificates", "skills", "education")}

    def _crud(self, collection: str, action: str, payload: dict | None = None, item_id: int | None = None):
        with _lock:
            data = self._load()
            items = data[collection]
            if action == "create":
                new_id = max([i["id"] for i in items], default=0) + 1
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

    def create_project(self, payload): return self._crud("projects", "create", payload)
    def update_project(self, item_id, payload): return self._crud("projects", "update", payload, item_id)
    def delete_project(self, item_id): return self._crud("projects", "delete", None, item_id)
    def create_certificate(self, payload): return self._crud("certificates", "create", payload)
    def update_certificate(self, item_id, payload): return self._crud("certificates", "update", payload, item_id)
    def delete_certificate(self, item_id): return self._crud("certificates", "delete", None, item_id)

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
                "created_at": _now(),
            }
            data["messages"].append(message)
            self._save(data)
            return message

    def list_messages(self) -> list:
        with _lock:
            return list(reversed(self._load()["messages"]))


class SupabaseStore:
    mode = "supabase"

    def __init__(self, url: str, service_role_key: str):
        from supabase import create_client

        self.db = create_client(url, service_role_key)

    def get_content(self) -> dict:
        profile_rows = self.db.table("profile").select("data").eq("id", 1).execute().data
        profile = profile_rows[0]["data"] if profile_rows else SEED["profile"]
        projects = self.db.table("projects").select("*").order("id").execute().data
        certificates = self.db.table("certificates").select("*").order("id").execute().data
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

    def create_project(self, payload): return self._insert("projects", payload)
    def update_project(self, item_id, payload): return self._update("projects", item_id, payload)
    def delete_project(self, item_id): return self._delete("projects", item_id)
    def create_certificate(self, payload): return self._insert("certificates", payload)
    def update_certificate(self, item_id, payload): return self._update("certificates", item_id, payload)
    def delete_certificate(self, item_id): return self._delete("certificates", item_id)

    def update_profile(self, payload: dict) -> dict:
        self.db.table("profile").upsert({"id": 1, "data": payload}).execute()
        return payload

    def add_message(self, payload: dict) -> dict:
        return self._insert("messages", payload)

    def list_messages(self) -> list:
        return self.db.table("messages").select("*").order("id", desc=True).execute().data


def get_store():
    url = os.getenv("SUPABASE_URL", "").strip()
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if url and key:
        return SupabaseStore(url, key)
    return JsonStore()
