"""FastAPI backend for Nasr Errifai's portfolio.

Run:  uvicorn app.main:app --reload --port 8000
Docs: http://localhost:8000/docs
"""

import os

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .models import CertificateIn, ContactIn, ProfileIn, ProjectIn, ReorderIn, VisitIn
from .store import get_store

load_dotenv()

app = FastAPI(title="Nasr Errifai Portfolio API", version="2.0.0")
store = get_store()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://nasr-errifai.github.io",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


def require_admin(x_admin_token: str = Header(default="")) -> None:
    expected = os.getenv("ADMIN_TOKEN", "")
    if not expected or x_admin_token != expected:
        raise HTTPException(status_code=401, detail="Invalid or missing admin token")


@app.get("/api/health")
def health():
    return {"status": "ok", "storage": store.mode, "version": app.version}


@app.get("/api/content")
def content(include_hidden: bool = False, x_admin_token: str = Header(default="")):
    # Hidden projects/certificates are only visible to the admin dashboard.
    if include_hidden:
        require_admin(x_admin_token)
    return store.get_content(include_hidden=include_hidden)


# --- Projects -------------------------------------------------------------
@app.post("/api/projects/reorder", dependencies=[Depends(require_admin)])
def reorder_projects(payload: ReorderIn):
    return store.reorder_projects(payload.ids)


@app.post("/api/projects", status_code=201, dependencies=[Depends(require_admin)])
def create_project(payload: ProjectIn):
    return store.create_project(payload.model_dump())


@app.put("/api/projects/{project_id}", dependencies=[Depends(require_admin)])
def update_project(project_id: int, payload: ProjectIn):
    result = store.update_project(project_id, payload.model_dump())
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@app.delete("/api/projects/{project_id}", dependencies=[Depends(require_admin)])
def delete_project(project_id: int):
    result = store.delete_project(project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"deleted": result}


# --- Certificates ---------------------------------------------------------
@app.post("/api/certificates/reorder", dependencies=[Depends(require_admin)])
def reorder_certificates(payload: ReorderIn):
    return store.reorder_certificates(payload.ids)


@app.post("/api/certificates", status_code=201, dependencies=[Depends(require_admin)])
def create_certificate(payload: CertificateIn):
    return store.create_certificate(payload.model_dump())


@app.put("/api/certificates/{certificate_id}", dependencies=[Depends(require_admin)])
def update_certificate(certificate_id: int, payload: CertificateIn):
    result = store.update_certificate(certificate_id, payload.model_dump())
    if result is None:
        raise HTTPException(status_code=404, detail="Certificate not found")
    return result


@app.delete("/api/certificates/{certificate_id}", dependencies=[Depends(require_admin)])
def delete_certificate(certificate_id: int):
    result = store.delete_certificate(certificate_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Certificate not found")
    return {"deleted": result}


# --- Profile & contact ----------------------------------------------------
@app.put("/api/profile", dependencies=[Depends(require_admin)])
def update_profile(payload: ProfileIn):
    return store.update_profile(payload.model_dump())


# --- Photo / CV upload (admin) ---------------------------------------------
# Files go to the public Supabase Storage bucket "portfolio-assets" and the
# returned public URL is saved into the profile (photo / cv fields), so the
# main site picks the new file up immediately.
_UPLOAD_RULES = {
    "photo": {
        "field": "photo",
        "types": {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp"},
        "max_bytes": 5 * 1024 * 1024,
    },
    "cv": {
        "field": "cv",
        "types": {"application/pdf": "pdf"},
        "max_bytes": 10 * 1024 * 1024,
    },
}


@app.post("/api/upload/{kind}", dependencies=[Depends(require_admin)])
async def upload_asset(kind: str, file: UploadFile = File(...)):
    rule = _UPLOAD_RULES.get(kind)
    if rule is None:
        raise HTTPException(status_code=404, detail="Unknown upload kind")
    ext = rule["types"].get(file.content_type or "")
    if ext is None:
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported file type for {kind}: {file.content_type}",
        )
    data = await file.read()
    if len(data) > rule["max_bytes"]:
        raise HTTPException(status_code=413, detail="File too large")
    url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not url or not key:
        raise HTTPException(
            status_code=503,
            detail="Upload needs Supabase storage (SUPABASE_URL / key not set)",
        )
    import time

    import httpx

    filename = f"{kind}-{int(time.time())}.{ext}"
    headers = {
        "apikey": key,
        "Content-Type": file.content_type,
        "x-upsert": "true",
    }
    if key.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {key}"
    with httpx.Client(timeout=30, trust_env=False) as client:
        response = client.post(
            f"{url}/storage/v1/object/portfolio-assets/{filename}",
            content=data,
            headers=headers,
        )
    if response.status_code not in (200, 201):
        raise HTTPException(
            status_code=502,
            detail=f"Storage upload failed ({response.status_code}): {response.text[:200]}",
        )
    public_url = f"{url}/storage/v1/object/public/portfolio-assets/{filename}"
    profile = store.get_content(include_hidden=True)["profile"]
    profile[rule["field"]] = public_url
    store.update_profile(profile)
    return {"status": "uploaded", "kind": kind, "url": public_url}


@app.post("/api/upload/certificate/{certificate_id}", dependencies=[Depends(require_admin)])
async def upload_certificate_image(certificate_id: int, file: UploadFile = File(...)):
    types = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp"}
    ext = types.get(file.content_type or "")
    if ext is None:
        raise HTTPException(status_code=415, detail="Certificate image must be PNG, JPG or WebP")
    data = await file.read()
    if len(data) > 5 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 5 MB)")
    url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not url or not key:
        raise HTTPException(status_code=503, detail="Upload needs Supabase storage")
    import time

    import httpx

    filename = f"certificate-{certificate_id}-{int(time.time())}.{ext}"
    headers = {"apikey": key, "Content-Type": file.content_type, "x-upsert": "true"}
    if key.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {key}"
    with httpx.Client(timeout=30, trust_env=False) as client:
        response = client.post(
            f"{url}/storage/v1/object/portfolio-assets/{filename}",
            content=data, headers=headers,
        )
    if response.status_code not in (200, 201):
        raise HTTPException(status_code=502, detail=f"Storage upload failed ({response.status_code})")
    public_url = f"{url}/storage/v1/object/public/portfolio-assets/{filename}"
    certs = store.get_content(include_hidden=True)["certificates"]
    cert = next((c for c in certs if c["id"] == certificate_id), None)
    if cert is None:
        raise HTTPException(status_code=404, detail="Certificate not found")
    payload = {k: cert.get(k, "") for k in ("title", "issuer", "topic", "verify_url", "credential_id")}
    payload.update(visible=cert.get("visible", True), sort_order=cert.get("sort_order", 0),
                   image_url=public_url)
    store.update_certificate(certificate_id, payload)
    return {"status": "uploaded", "url": public_url}


@app.post("/api/contact", status_code=201)
def contact(payload: ContactIn):
    message = store.add_message(payload.model_dump())
    return {"status": "received", "id": message["id"]}


@app.get("/api/messages", dependencies=[Depends(require_admin)])
def messages():
    return store.list_messages()


@app.patch("/api/messages/{message_id}/read", dependencies=[Depends(require_admin)])
def mark_message_read(message_id: int):
    result = store.mark_message_read(message_id, True)
    if result is None:
        raise HTTPException(status_code=404, detail="Message not found")
    return result


@app.patch("/api/messages/{message_id}/unread", dependencies=[Depends(require_admin)])
def mark_message_unread(message_id: int):
    result = store.mark_message_read(message_id, False)
    if result is None:
        raise HTTPException(status_code=404, detail="Message not found")
    return result


@app.delete("/api/messages/{message_id}", dependencies=[Depends(require_admin)])
def delete_message(message_id: int):
    result = store.delete_message(message_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Message not found")
    return {"deleted": result}


# --- Visitor analytics ------------------------------------------------------
# Privacy: the frontend sends a random visitor id; only its SHA-256 hash is
# stored, together with path, referrer origin, device and browser.
# Raw IP addresses are never stored.
@app.post("/api/analytics/visit", status_code=201)
def record_visit(payload: VisitIn, request: Request):
    if payload.path.startswith("/admin"):
        return {"status": "ignored", "reason": "admin page is not tracked"}
    visit = store.record_visit(payload.model_dump(), request.headers.get("user-agent", ""))
    return {"status": "recorded", "id": visit.get("id")}


@app.get("/api/analytics/stats", dependencies=[Depends(require_admin)])
def analytics_stats():
    return store.analytics_stats()
