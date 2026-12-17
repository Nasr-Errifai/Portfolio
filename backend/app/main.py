"""FastAPI backend for Nasr Errifai's portfolio.

Run:  uvicorn app.main:app --reload --port 8000
Docs: http://localhost:8000/docs
"""

import os

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Request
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
