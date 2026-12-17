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
- The `/admin` page is a full **dashboard**: visitor analytics (how many
  people visited, unique visitors, visits today / 7 / 30 days, a 14-day
  chart, top pages, where visitors come from, devices, and recent visits
  with date + time), plus easy control of the main site — add / edit / delete /
  hide / feature / reorder projects and certificates, edit profile and
  availability, turn site sections on/off, and read / mark / delete messages.
- **Analytics privacy:** the site sends one small signal per visit. Only a
  SHA-256 hash of a random browser id, the page, the referrer origin, device
  and browser are stored. Raw IP addresses are never stored, and visits to
  `/admin` are not counted. Numbers start at 0 and only count real visits.

## Project structure

```
portfolio-fullstack/
├── frontend/            React + Vite + TypeScript
│   ├── public/assets/   photo.png, CV_Errifai_Nasr.pdf
│   └── src/             App.tsx, pages/Admin.tsx, api.ts, data.ts (fallback)
├── backend/             Python FastAPI
│   └── app/             main.py, models.py, store.py, seed_data.py
├── supabase/            schema.sql + seed.sql + analytics.sql + dashboard.sql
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

### 3. Admin dashboard

Open http://localhost:5173/admin and log in with the `ADMIN_TOKEN` value
from `backend/.env`. The dashboard has a sidebar with:

- **Overview** — total visits, unique visitors, visits today, messages,
  projects, certificates, 14-day chart, recent visits, quick actions.
- **Analytics** — visits today / 7 / 30 days, chart, top pages, where
  visitors come from, devices, recent visits with date and time.
- **Projects / Certificates** — search, add, edit, delete, show/hide,
  featured (projects), and ↑ ↓ reorder.
- **Profile & Site** — headline, about, availability, internship length,
  links, services, languages, main-site section on/off switches, and a live
  hero preview.
- **Messages** — read contact messages, reply by email, mark read/unread, delete.
- **Settings / Help** — API + storage status and useful links.

## Supabase setup (real database)

1. Create a free project at https://supabase.com
2. In the dashboard, open **SQL Editor**, paste and run `supabase/schema.sql`.
3. Then paste and run `supabase/seed.sql` (inserts Nasr's real content).

> **Already have the Supabase project from before?** You do not need to redo
> the schema. Just run these two small files once in the SQL Editor:
> `supabase/analytics.sql` (creates the `visits` table) and
> `supabase/dashboard.sql` (adds show/hide, ordering and message-read columns).
4. Go to **Project Settings → API** and copy:
   - **Project URL** → `SUPABASE_URL`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY`
5. Put both in `backend/.env` and restart the backend.
   `GET /api/health` should now return `"storage": "supabase"`.

⚠️ The **service_role key is secret**. It lives only in `backend/.env`.
Never put it in the frontend, never commit `.env` to GitHub.
Row Level Security is enabled: the public can read content tables,
only the backend can write, and messages are private.

## API endpoints (main ones)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | public | Status + storage mode |
| GET | `/api/content` | public | Visible profile, projects, certificates, skills, education |
| POST | `/api/contact` | public | Send a contact message |
| POST | `/api/analytics/visit` | public | Record one visit (hashed visitor id, no IP) |
| GET | `/api/analytics/stats` | admin token | Totals, unique, today/7/30 days, 14-day series, top pages/referrers, devices, recent visits |
| POST/PUT/DELETE | `/api/projects[/{id}]`, `/api/certificates[/{id}]` | admin token | Manage content |
| POST | `/api/projects/reorder`, `/api/certificates/reorder` | admin token | Save display order |
| PUT | `/api/profile` | admin token | Profile + section visibility |
| GET/PATCH/DELETE | `/api/messages[/{id}]` | admin token | Inbox: list, mark read/unread, delete |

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
