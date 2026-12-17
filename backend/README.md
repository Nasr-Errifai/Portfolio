# Backend — FastAPI

API for Nasr Errifai's portfolio.

## Run locally (zero setup, local JSON storage)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # then edit ADMIN_TOKEN in .env
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

## Storage modes

- **Local JSON** (default): if `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` are
  empty, data is stored in `backend/data.json`, seeded automatically with
  Nasr's real content on first run.
- **Supabase**: set both variables in `backend/.env` after running
  `supabase/schema.sql` and `supabase/seed.sql` in your Supabase project.
  The service role key stays on the backend only — never put it in the frontend.

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | public | Status + storage mode |
| GET | `/api/content` | public | Profile, projects, certificates, skills, education |
| POST/PUT/DELETE | `/api/projects[/{id}]` | admin token | Manage projects |
| POST/PUT/DELETE | `/api/certificates[/{id}]` | admin token | Manage certificates |
| PUT | `/api/profile` | admin token | Update profile / availability |
| POST | `/api/contact` | public | Send a contact message |
| GET | `/api/messages` | admin token | Read contact messages |

Admin requests need the header `X-Admin-Token: <ADMIN_TOKEN from .env>`.
