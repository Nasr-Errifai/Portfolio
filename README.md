# Portfolio Full-Stack — Nasr Errifai

A complete full-stack portfolio for **Nasr Errifai**, AI & Data Science
engineering student at EMSI (Casablanca). Live version:
https://nasr-errifai.github.io

## Architecture

```
┌────────────────────────┐      HTTP / JSON      ┌────────────────────────┐
│  Frontend              │  ───────────────────▶ │  Backend               │
│  React + Vite + TS     │   GET /api/content    │  Python FastAPI        │
│  http://localhost:5173 │   POST /api/contact   │  http://localhost:8000 │
│  /admin page           │   CRUD (admin token)  │                        │
└────────────────────────┘                       └───────────┬────────────┘
                                                             │
                                          ┌──────────────────┴──────────────────┐
                                          │                                     │
                                  Supabase (PostgreSQL)              Local JSON file
                                  if env vars are set                (zero setup)
```

- The frontend asks the backend for content. **If the backend is off, the site
  still renders** with bundled fallback data.
- The contact form posts to the backend and messages are stored in the database.
- The `/admin` page lets Nasr add / edit / delete projects and certificates,
  update availability, and read contact messages.

## Project structure

```
portfolio-fullstack/
├── frontend/            React + Vite + TypeScript
│   ├── public/assets/   photo.png, CV_Errifai_Nasr.pdf
│   └── src/             App.tsx, pages/Admin.tsx, api.ts, data.ts (fallback)
├── backend/             Python FastAPI
│   └── app/             main.py, models.py, store.py, seed_data.py
├── supabase/            schema.sql + seed.sql
├── docker-compose.yml
└── README.md
```

## Quick start

### 1. Backend (terminal 1)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # edit ADMIN_TOKEN inside .env
uvicorn app.main:app --reload --port 8000
```

Check: open http://localhost:8000/api/health and http://localhost:8000/docs

> No Supabase yet? It works immediately with local JSON storage
> (`backend/data.json`, created automatically with Nasr's real content).

### 2. Frontend (terminal 2)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 — the hero shows "Live data from FastAPI API"
when the backend is running.

### 3. Admin page

Open http://localhost:5173/admin and log in with the `ADMIN_TOKEN` value
from `backend/.env`. You can:

- edit profile, headline, availability and internship length,
- add / edit / delete projects and certificates,
- read messages sent from the contact form.

## Supabase setup (real database)

1. Create a free project at https://supabase.com
2. In the dashboard, open **SQL Editor**, paste and run `supabase/schema.sql`.
3. Then paste and run `supabase/seed.sql` (inserts Nasr's real content).
4. Go to **Project Settings → API** and copy:
   - **Project URL** → `SUPABASE_URL`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY`
5. Put both in `backend/.env` and restart the backend.
   `GET /api/health` should now return `"storage": "supabase"`.

⚠️ The **service_role key is secret**. It lives only in `backend/.env`.
Never put it in the frontend, never commit `.env` to GitHub.
Row Level Security is enabled: the public can read content tables,
only the backend can write, and messages are private.

## Environment variables

| Variable | Where | Meaning |
|---|---|---|
| `ADMIN_TOKEN` | `backend/.env` | Token for the /admin page and write endpoints |
| `SUPABASE_URL` | `backend/.env` | Supabase project URL (empty = local JSON) |
| `SUPABASE_SERVICE_ROLE_KEY` | `backend/.env` | Supabase secret key (backend only!) |
| `VITE_API_URL` | `frontend/.env` | Backend URL, default `http://localhost:8000` |

## Docker (optional)

```bash
docker compose up --build
# frontend: http://localhost:5173   backend: http://localhost:8000
```

## Deployment options

- **Frontend**: `npm run build` in `frontend/`, deploy `frontend/dist` to
  GitHub Pages, Vercel or Netlify. Set `VITE_API_URL` to your backend URL
  before building. (Note: `/admin` needs SPA fallback rewriting on static hosts.)
- **Backend**: deploy `backend/` to Render or Railway with the start command
  `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, and set the env vars
  above in the host dashboard.
- **Database**: Supabase free tier is enough for a portfolio.

## Content

All content is Nasr's real information: 5 GitHub projects (HireLink, NexFit,
EventsMa, BazArt, Portfolio), 7 certificates, skills, education
(ISTA Settat 2023–2025, EMSI 2025–2028), photo and CV in
`frontend/public/assets/`. The HireLink demo on the page is clearly labelled
as simulated sample data.
