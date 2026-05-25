# CraveClock

**Stop debating dinner.** CraveClock is a mood-aware meal companion that layers a live analog clock behind a calm, glass UI—then uses AI to recommend what to cook or where to eat nearby.

Built as a full-stack demo product: multi-step wizard, daily usage credits, Google Gemini recommendations, and Google Places store/restaurant search.

---

## Why CraveClock?

- **Decision fatigue** — “What should I eat?” is a daily problem, especially late in the day.
- **Time-aware mood** — Step 1 suggests a craving based on the time of day; users can refine it in plain English.
- **Cook or dine out** — One flow for home cooking (prep time + recipe) and one for nearby restaurants.
- **Distinctive UI** — Vibrant-minimal palette, glassmorphism cards, and a subtle ticking analog clock in the background (stone hands + live red second hand).

---

## Features

| Area | What it does |
|------|----------------|
| **6-step wizard** | Mood → dietary preference → cook vs dine → recipe or restaurants → review & feedback |
| **Ambient analog clock** | Full-viewport background clock (~13% opacity), updates every second |
| **AI recommendations** | Gemini generates meal name, rationale, prep time, and ingredients (Flask API) |
| **Find ingredients** | Geocoded grocery search near a city, state, or ZIP |
| **Find restaurants** | Restaurant search biased to the user’s location |
| **Daily credits** | Per-browser user ID; limited AI recommendations per day (SQLite) |
| **Feedback** | Star rating + optional text stored in the database |
| **Accessible choices** | Emoji + labels for dietary and path options (not color-only) |

---

## Tech stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Framer Motion, Zustand |
| **Backend** | Python 3, Flask, Flask-CORS, SQLite |
| **AI** | Google Gemini (`gemini-2.5-flash` via `google-generativeai`) |
| **Places** | Google Places API (New) Text Search + Geocoding API |
| **Optional Next routes** | Vercel AI SDK routes under `src/app/api/` (`decide-dish`, `places`) |

---

## Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│  Browser (Next.js on localhost:3000 or Vercel in production) │
│  • Wizard UI, glass cards, ambient clock                     │
│  • Calls Flask via NEXT_PUBLIC_FLASK_API_URL                 │
└───────────────────────────┬─────────────────────────────────┘
                            │ HTTPS / JSON
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  Flask API (localhost:5000 or Render in production)          │
│  • /api/recommend, /api/find-stores, credits, feedback       │
│  • SQLite (craveclock.db)                                    │
└───────────────────────────┬─────────────────────────────────┘
                            │
              ┌─────────────┴─────────────┐
              ▼                           ▼
     Google Gemini API          Google Places + Geocoding
```

**Local development:** two processes (Next + Flask).  
**Production (planned):** Next.js on **Vercel**, Flask on **Render** (or similar)—see [Deployment](#deployment-planned) below.

---

## Project structure

```text
gastronomy-navigator/
├── src/
│   ├── app/                 # Next.js pages, globals.css, API routes
│   ├── components/          # UI, wizard steps, ambient clock, hero
│   ├── hooks/               # Credits, gastronomy store, live clock
│   └── lib/                 # Flask client, schemas, utilities
├── backend/
│   ├── app.py               # Flask API (main backend)
│   ├── init_db.py           # Create SQLite schema (run once)
│   ├── requirements.txt     # Python dependencies
│   ├── DATABASE.md          # Schema documentation
│   └── .env.example         # Backend env template
├── public/                  # Static assets
├── .env.local.example       # Root env template (copy → .env.local)
├── package.json             # Next.js dependencies
└── README.md                # This file
```

---

## Prerequisites

- **Node.js** 20+ and **npm**
- **Python** 3.10+ and **pip**
- **Google Cloud** project with:
  - [Generative Language API](https://console.cloud.google.com/apis/library/generativelanguage.googleapis.com) (Gemini)
  - [Places API (New)](https://console.cloud.google.com/apis/library/places.googleapis.com)
  - [Geocoding API](https://console.cloud.google.com/apis/library/geocoding-backend.googleapis.com)

---

## Getting started (local)

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/gastronomy-navigator.git
cd gastronomy-navigator
```

### 2. Environment variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local` and set your real API keys. Never commit `.env.local`.

| Variable | Required | Used by |
|----------|----------|---------|
| `GOOGLE_GEMINI_API_KEY` | Yes | Flask — meal recommendations |
| `GOOGLE_PLACES_API_KEY` | Yes | Flask — stores & restaurants |
| `NEXT_PUBLIC_FLASK_API_URL` | Yes (prod) | Next — defaults to `http://127.0.0.1:5000` locally |
| `GOOGLE_GENERATIVE_AI_API_KEY` | No | Next `/api/decide-dish` only |
| `DAILY_AI_CREDIT_LIMIT` | No | Flask — default `10` |

### 3. Backend (Flask)

```bash
cd backend
pip install -r requirements.txt
python check_deps.py
python init_db.py          # only when craveclock.db does not exist yet
python app.py
```

API runs at **http://127.0.0.1:5000**.

### 4. Frontend (Next.js)

In a **second terminal**, from the project root:

```bash
npm install
npm run dev
```

Open **http://localhost:3000**.

### 5. Production build (frontend only)

```bash
npm run build
npm start
```

The UI build does not start Flask—you still need the backend running for the full wizard.

---

## Wizard flow

1. **Mood** — Time-based suggestion + free-text craving (quick-pick: spicy).
2. **Dietary** — Vegan, vegetarian, non-vegetarian, or any (emoji labels).
3. **Cook or dine** — Prep-time slider + AI recommendation, or “dine out” path.
4. **Recipe** — Ingredients, instructions, find nearby grocery stores.
5. **Restaurants** — Search by city/state or ZIP (if dine out).
6. **Review** — Star rating and feedback.

---

## API overview (Flask)

Base URL: `NEXT_PUBLIC_FLASK_API_URL` (local: `http://127.0.0.1:5000`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/recommend` | Gemini meal recommendation (uses daily credit) |
| `POST` | `/api/find-stores` | Grocery or restaurant search (`search_type`: `grocery` \| `restaurant`) |
| `GET` | `/api/check-credits` | Remaining AI credits for anonymous user |
| `POST` | `/api/consume-credit` | Decrement credit after a recommendation |
| `POST` | `/api/feedback` | Submit review rating and text |

Requests include header `X-CraveClock-User-Id` (UUID stored in the browser).

---

## Design system (Vibrant-Minimalist)

| Role | Value |
|------|--------|
| Background | `#F9F7F3` (warm stone) |
| Text | `#2D3748` |
| Primary (teal) | `#2C7A7B` — main buttons |
| Highlight (coral) | `#D97757` — “rescue”, appetite CTAs |
| Cards | Glass: `stone-50/90` + `backdrop-blur-md` |
| Clock | Low-opacity ambient layer; `stone-400` hands, `red-600` seconds |

---

## What to commit to GitHub

**Include:**

- All of `src/`, `backend/` (except generated files), `public/`, config files, `package-lock.json`, `.env.local.example`, `backend/.env.example`, docs.

**Never commit:**

- `.env.local`, `backend/.env`, `node_modules/`, `.next/`, `backend/craveclock.db`, `backend/.venv/`, `backend/__pycache__/`

These are listed in `.gitignore`.

---

## Deployment (planned)

Recommended for a public demo:

1. **Render** — Flask + SQLite (`init_db.py` on first deploy).
2. **Vercel** — Next.js; set `NEXT_PUBLIC_FLASK_API_URL` to your Render URL.
3. Update **Flask CORS** in `backend/app.py` to allow your Vercel domain.

Deploy **backend first**, then frontend. Details will be added in a future `DEPLOY.md` or wiki.

---

## Troubleshooting

| Issue | What to check |
|-------|----------------|
| “Cannot reach the CraveClock backend” | Flask running? `NEXT_PUBLIC_FLASK_API_URL` correct? |
| No stores/restaurants for valid ZIP/city | Places + **Geocoding** APIs enabled on the same key; Flask logs on Render/local |
| Daily limit message | Expected after credits exhausted; resets per user per day |
| CORS errors in production | Add your frontend origin to `CORS(...)` in `backend/app.py` |
| `Database not found` | Run `python init_db.py` in `backend/` |

---

## Scripts reference

| Command | Location | Purpose |
|---------|----------|---------|
| `npm run dev` | Root | Start Next.js dev server |
| `npm run build` | Root | Production build |
| `npm run lint` | Root | ESLint |
| `python app.py` | `backend/` | Start Flask (debug) |
| `python init_db.py` | `backend/` | Initialize SQLite |

---

## License

This project is provided as a portfolio / marketing demo. Add a license file (e.g. MIT) if you open-source it publicly.

---

## Author

**CraveClock** — *Tired to decide what to eat? Don’t worry, CraveClock has come to your rescue.*

For questions, issues, or collaboration, open a GitHub issue or reach out via LinkedIn when you share the live demo.
