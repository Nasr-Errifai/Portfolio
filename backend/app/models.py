from typing import List, Optional

from pydantic import BaseModel, EmailStr, Field


class ProjectIn(BaseModel):
    slug: str = Field(min_length=1, max_length=80)
    title: str = Field(min_length=1, max_length=120)
    featured: bool = False
    problem: str = ""
    description: str = ""
    tags: List[str] = []
    github: str = ""
    live: str = ""
    execute: str = ""


class CertificateIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    issuer: str = Field(min_length=1, max_length=160)
    topic: str = Field(min_length=1, max_length=80)
    verify_url: str = ""


class ProfileIn(BaseModel):
    name: str
    role: str
    school: str = ""
    location: str = ""
    headline: str = ""
    about: str = ""
    availability: str = ""
    internship_length: str = ""
    email: str = ""
    linkedin: str = ""
    github: str = ""
    website: str = ""
    photo: str = "/assets/photo.png"
    cv: str = "/assets/CV_Errifai_Nasr.pdf"
    services: List[str] = []
    languages: List[dict] = []


class ContactIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    subject: str = Field(default="", max_length=200)
    message: str = Field(min_length=1, max_length=5000)
