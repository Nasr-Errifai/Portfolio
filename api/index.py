"""Vercel serverless entry point: serves the FastAPI backend under /api.

The same backend code runs locally with uvicorn (backend/) and on Vercel
as a Python serverless function. Environment variables (ADMIN_TOKEN,
SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) are set in the Vercel dashboard.
"""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app.main import app  # noqa: E402,F401
