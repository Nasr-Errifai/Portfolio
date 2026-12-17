"""FastAPI backend for Nasr Errifai's portfolio.

Run:  uvicorn app.main:app --reload --port 8000
Docs: http://localhost:8000/docs
"""

import os

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .models import CertificateIn, ContactIn, ProfileIn, ProjectIn
from .store import get_store

load_dotenv()

app = FastAPI(title="Nasr Errifai Portfolio API", version="1.0.0")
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
    return {"status": "ok", "storage": store.mode}


@app.get("/api/content")
def content():
    return store.get_content()


# --- Projects -------------------------------------------------------------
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
