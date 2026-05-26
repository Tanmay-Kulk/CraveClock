# CraveClock

<p align="center">
  <strong>Tired of deciding what to eat? CraveClock has come to your rescue.</strong>
</p>

<p align="center">
  A mood-aware, time-aware meal companion with a live ambient analog clock, glassmorphism UI, and AI-powered recommendations.
</p>

<p align="center">
  <!-- Optional badges — uncomment and update when live -->
  <!-- <a href="YOUR_LIVE_DEMO_URL">Live Demo</a> · -->
  <!-- <a href="YOUR_VIDEO_URL">Watch Demo</a> · -->
  <a href="#getting-started">Run Locally</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#demo-video">Demo Video</a>
</p>

---

## Table of contents

1. [The problem](#the-problem)
2. [The solution](#the-solution)
3. [Demo video](#demo-video)
4. [Screenshots](#screenshots)
5. [How it works](#how-it-works)
6. [Key features](#key-features)
7. [Design & UX](#design--ux)
8. [Tech stack](#tech-stack)
9. [Architecture](#architecture)
10. [Project structure](#project-structure)
11. [Getting started](#getting-started)
12. [Environment variables](#environment-variables)
13. [API reference](#api-reference-flask)
14. [What to commit](#what-to-commit-to-github)
15. [Deployment (planned)](#deployment-planned)
16. [Troubleshooting](#troubleshooting)
17. [Roadmap & author](#roadmap--author)

---

## The problem

### Decision fatigue around food

Most people face the same question several times a day: **“What should I eat?”** That sounds simple, but in practice it drains mental energy—especially in the evening, when you are tired, hungry, and juggling work, family, or study.

Common pain points:

| Pain point | What users experience |
|------------|------------------------|
| **Too many options** | Delivery apps, recipes, and restaurants create endless scrolling without a clear answer. |
| **Context is ignored** | Generic suggestions do not account for *how you feel*, *how much time you have*, or *dietary needs*. |
| **Split decisions** | “Cook or order out?” is often a second debate after choosing *what* to eat. |
| **Friction after deciding** | Even with a meal in mind, finding ingredients or a nearby place adds another layer of work. |
| **Forgettable tools** | Many food apps feel transactional; nothing signals *your moment in the day*. |

### Why existing tools fall short

Recipe sites assume you already know what you want. Restaurant apps optimize for discovery, not **mood**. AI chatbots can suggest meals but rarely guide a **structured journey** from feeling → diet → cook vs. dine → actionable next step (recipe + stores or restaurants nearby).

### What we set out to build

**CraveClock** treats meal choice as a **guided, time-aware experience**—not a search box. It combines:

- A **calm, distinctive interface** (ambient clock + glass cards) so the product feels memorable on a portfolio or LinkedIn post.
- A **six-step wizard** that narrows choices without overwhelming the user.
- **Real integrations** (Google Gemini + Google Places) so recommendations and location search are demonstrably functional—not mock UI.

---

## The solution

**CraveClock** is a full-stack web application that:

1. **Reads your context** — time of day (implicit mood), free-text cravings, dietary preference, and prep time or dine-out intent.
2. **Recommends with AI** — Gemini generates a meal name, rationale, prep time, and ingredient list aligned with your inputs.
3. **Helps you act** — find grocery stores for ingredients or restaurants near a city, state, or ZIP.
4. **Closes the loop** — star rating and written feedback stored for product learning.

The experience is built around a **Vibrant-Minimalist** design language: warm neutrals and readable slate text for reading, teal for trust and primary actions, coral for appetite-driven highlights—over a **live analog clock** that ticks softly in the background so the app feels alive without stealing focus from content.

---

## Demo video

🔗 **Demo video:** [(CLICK_HERE)](https://drive.google.com/file/d/1XI8irsTCCBS2A1-LSOiR-kdNlV60jT7T/view?usp=sharing)

---

### Direct links to Platforms

| Platform | Link |
|----------|------|
| YouTube / Loom / Drive | ([LINK](https://drive.google.com/file/d/1XI8irsTCCBS2A1-LSOiR-kdNlV60jT7T/view?usp=sharing)) |
| LinkedIn post | [Add link](YOUR_LINKEDIN_POST_URL) |
 
---

## Screenshots

### 1. Hero & ambient clock

*Landing view: tagline, CraveClock branding, subtle ticking clock in the background.*

<img width="1633" height="720" alt="image" src="https://github.com/user-attachments/assets/cd354725-2995-4eec-9f22-e1f75b492d49" />

<!--
  ADD SCREENSHOT: docs/screenshots/01-hero-ambient-clock.png
  Capture: Full viewport, hero text visible, clock faintly visible behind glass UI.
-->

---

### 2. Usage tracker & progress

*Daily AI credits and wizard progress bar.*

<img width="272" height="143" alt="image" src="https://github.com/user-attachments/assets/e2c3e4d1-7d62-4613-a4c6-6405a81168a2" />


<!--
  ADD SCREENSHOT: docs/screenshots/02-credits-progress.png
-->

---

### 3. Step 1 — Mood

*Time-based mood suggestion and craving input (e.g. spicy quick-pick).*

<img width="1052" height="651" alt="image" src="https://github.com/user-attachments/assets/e31061f8-47f4-43e7-b95f-c1c530789d7f" />

<!--
  ADD SCREENSHOT: docs/screenshots/03-step-mood.png
-->

---

### 4. Step 2 — Dietary preferences

*Accessible emoji labels: vegetarian, non-veg, etc.*

<img width="1062" height="837" alt="image" src="https://github.com/user-attachments/assets/a69e190f-b508-4fd5-8861-8a4958ff0489" />

<!--
  ADD SCREENSHOT: docs/screenshots/04-step-dietary.png
-->

---

### 5. Step 3 — Cook at home (prep time + AI)

*Preparation slider, CraveForm, and dine-out card.*

<img width="1218" height="651" alt="image" src="https://github.com/user-attachments/assets/23c937f3-7cda-4f2e-9d26-073dd715cd09" />
<img width="1037" height="711" alt="image" src="https://github.com/user-attachments/assets/3d5f9614-1d7e-4674-bd1d-f91c8ede024a" />
<img width="1025" height="223" alt="image" src="https://github.com/user-attachments/assets/033d33f1-8646-472e-9999-86898d040dc6" />

<!--
  ADD SCREENSHOT: docs/screenshots/05-step-cook-dine.png
-->

---

### 6. Step 4 — AI recipe & ingredients

*Generated recipe, checklist, and find stores flow.*

<img width="1046" height="846" alt="image" src="https://github.com/user-attachments/assets/d7ab4f85-9aa5-47cc-aea5-42f58fac43ec" />
<img width="918" height="340" alt="image" src="https://github.com/user-attachments/assets/16e622dc-3628-4982-8162-ed69d2c3800a" />

<!--
  ADD SCREENSHOT: docs/screenshots/06-step-recipe.png
-->

---

### 7. Step 4 — Nearby grocery stores (split view)

*Shopping list + store results after location search.*

<img width="911" height="360" alt="image" src="https://github.com/user-attachments/assets/8efa0760-17c0-49e7-a889-21a0cad534cb" />
<img width="907" height="821" alt="image" src="https://github.com/user-attachments/assets/a0b34b09-2071-4dd3-9f56-126708344f23" />

<!--
  ADD SCREENSHOT: docs/screenshots/07-step-grocery-stores.png
-->

---

### 8. Step 5 — Restaurants

*Restaurant search by city, state, or ZIP.*

<img width="1027" height="628" alt="image" src="https://github.com/user-attachments/assets/d38bd702-1439-476d-8517-b6d75251cf70" />
<img width="985" height="798" alt="image" src="https://github.com/user-attachments/assets/5a176a35-4aef-4d8f-82cd-a21704b7af9e" />

<!--
  ADD SCREENSHOT: docs/screenshots/08-step-restaurants.png
-->

---

### 9. Step 6 — Review & feedback

*Star rating and feedback form.*

<img width="777" height="807" alt="image" src="https://github.com/user-attachments/assets/30bfc031-e9b1-4a13-a1c3-244489e34c46" />

<!--
  ADD SCREENSHOT: docs/screenshots/09-step-review.png
-->

---

## How it works

### User journey (6 steps)

```text
┌──────────┐    ┌──────────┐    ┌───────────────┐    ┌─────────────────────┐
│ 1. Mood  │───▶│ 2. Diet  │───▶│ 3. Time /    │───▶│ 4. Recipe (cook)   │
│          │    │          │    │    Dine out   │    │    OR skip to 5     │
└──────────┘    └──────────┘    └───────┬───────┘    └──────────┬──────────┘
                                          │                        │
                         Dine out chosen  │                        │
                                          ▼                        ▼
                                 ┌────────────────┐    ┌─────────────────┐
                                 │ 5. Restaurants │    │ 6. Review       │
                                 └────────┬───────┘    └─────────────────┘
                                          │
                                          └──────────────────▶ 6. Review
```

| Step | Name | What happens |
|------|------|----------------|
| **1** | Mood | Hour-of-day suggestion (e.g. dinner cravings); user refines in plain text or quick-pick (e.g. spicy). |
| **2** | Dietary | Vegan, vegetarian, non-vegetarian, or any—emoji + label, auto-advance on select. |
| **3** | Cook or dine | Prep-time slider + **Get AI Recommendation** (Gemini), or **Find a Place to Dine Out**. |
| **4** | Recipe | Meal name, rationale, ingredients, instructions; optional **Find Ingredients Nearby** (Places + geocoding). |
| **5** | Restaurants | Location search; list with map links; **Finish & review**. |
| **6** | Review | 1–5 stars + optional feedback stored in SQLite. |

### Layered UI (clock + glass)

| Layer | Z-index | Role |
|-------|---------|------|
| **Ambient analog clock** | 0 | Full-viewport background; low opacity; stone hour/minute hands, red second hand. |
| **Content (glass cards)** | 10 | `stone-50/90` + `backdrop-blur-md` for WCAG-friendly readability over the clock. |

### Anonymous usage credits

Each browser gets a stable UUID (`X-CraveClock-User-Id`). A daily limit (default **10**) applies to AI recommendations so the demo can be shared publicly without unlimited API spend.

---

## Key features

### Product

- **Time-aware mood detection** — Morning, lunch, dinner, and late-night cravings inferred from local time.
- **AI meal recommendations** — Gemini (`gemini-2.5-flash`) returns structured meal data and ingredient lists.
- **Dual paths** — Home cooking with prep-time constraint vs. dine-out restaurant discovery.
- **Location-aware search** — Geocoding + Google Places Text Search with fallbacks for grocery and restaurant types.
- **Feedback loop** — Post-flow rating and comments persisted for iteration.

### Engineering

- **Full-stack separation** — Next.js UI; Flask REST API; clear JSON contracts.
- **Type-safe frontend** — TypeScript, Zod schemas, Zustand for wizard state.
- **Smooth transitions** — Framer Motion between wizard steps.
- **Accessible choices** — Icons/emojis paired with text (not color-only).

---

## Design & UX

### Vibrant-Minimalist palette

| Token | Hex | Usage |
|-------|-----|--------|
| Surface | `#F9F7F3` | Page background (warm off-white) |
| Text | `#2D3748` | Headings and body (slate, not pure black) |
| Primary (teal) | `#2C7A7B` | Primary buttons, labels, links |
| Highlight (coral) | `#D97757` | “Rescue” hero text, appetite CTAs |
| On-brand white | `#FFFFFF` | Text on teal/coral buttons |

### Iconography (accessibility)

| Meaning | Icon |
|---------|------|
| Vegetarian / plant-forward | 🌿 |
| Non-vegetarian | 🍖 |
| Spicy mood | 🔥 |
| Home cooking | 🍳 |
| Dining out | 🍽️ |

### UX principles

- **60% neutral / 30% secondary / 10% accent** — calm reading surface, teal chrome, coral only where appetite action matters.
- **Soft shadows** on cards instead of heavy borders.
- **Bold UI type** on labels and buttons for legibility over glass + clock texture.

---

## Tech stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS 4, custom CSS variables in `globals.css` |
| **Motion** | Framer Motion |
| **Client state** | Zustand |
| **Forms / validation** | React Hook Form, Zod (schemas) |
| **Backend** | Python 3, Flask, Flask-CORS |
| **Database** | SQLite (`backend/craveclock.db`) |
| **AI** | Google Gemini via `google-generativeai` |
| **Maps & places** | Google Places API (New) + Geocoding API |
| **Optional** | Next.js routes `/api/decide-dish`, `/api/places` (Vercel AI SDK) |

---

## Architecture

```text
┌──────────────────────────────────────────────────────────────────┐
│  Next.js (Vercel or localhost:3000)                              │
│  • pages, components, AmbientMoodClock, MultiStepForm            │
│  • flask-api.ts → NEXT_PUBLIC_FLASK_API_URL                      │
└────────────────────────────┬─────────────────────────────────────┘
                             │ REST + X-CraveClock-User-Id
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│  Flask (Render or localhost:5000)                                │
│  • recommend · find-stores · credits · feedback                  │
│  • SQLite persistence                                            │
└────────────────────────────┬─────────────────────────────────────┘
                             │
               ┌─────────────┴─────────────┐
               ▼                           ▼
      Google Gemini API            Google Places + Geocoding
```

**Local dev:** run Flask and `npm run dev` in parallel.  
**Production (planned):** frontend on **Vercel**, API on **Render** — deploy backend first, then set `NEXT_PUBLIC_FLASK_API_URL`.

---

## Project structure

```text
gastronomy-navigator/
├── docs/
│   └── screenshots/          # ← Add your README images & video thumbnail here
├── public/                   # Static assets
├── src/
│   ├── app/                  # layout, page, globals.css, API routes
│   ├── components/           # UI, steps, clock, hero, forms
│   ├── hooks/                # credits, store, live clock
│   └── lib/                  # Flask client, schemas, utils
├── backend/
│   ├── app.py                # Flask application
│   ├── init_db.py            # SQLite bootstrap
│   ├── requirements.txt
│   └── DATABASE.md
├── .env.local.example
├── package.json
└── README.md
```

---

## Getting started

### Prerequisites

- Node.js **20+** and npm  
- Python **3.10+** and pip  
- Google Cloud APIs enabled: **Generative Language**, **Places (New)**, **Geocoding**

### 1. Clone

```bash
git clone https://github.com/YOUR_USERNAME/CraveClock.git
cd CraveClock
```

> Replace `YOUR_USERNAME` with your GitHub username after you publish.

### 2. Environment

```bash
cp .env.local.example .env.local
```

Fill in real API keys in `.env.local` (never commit this file).

### 3. Backend

```bash
cd backend
pip install -r requirements.txt
python check_deps.py
python init_db.py          # only if craveclock.db does not exist
python app.py
```

Runs at **http://127.0.0.1:5000**.

### 4. Frontend

New terminal, from project root:

```bash
npm install
npm run dev
```

Open **http://localhost:3000**.

### 5. Verify

- Complete mood → dietary → AI recommendation  
- Try **Find Ingredients Nearby** with a real city or ZIP  
- Or choose **Dine out** and search restaurants  
- Submit feedback on step 6  

---

## Environment variables

| Variable | Required | Where | Purpose |
|----------|----------|-------|---------|
| `GOOGLE_GEMINI_API_KEY` | Yes | Flask | Meal recommendations |
| `GOOGLE_PLACES_API_KEY` | Yes | Flask | Stores, restaurants, geocoding |
| `NEXT_PUBLIC_FLASK_API_URL` | Yes (prod) | Next | Flask base URL; default `http://127.0.0.1:5000` |
| `DAILY_AI_CREDIT_LIMIT` | No | Flask | Default `10` |
| `GOOGLE_GENERATIVE_AI_API_KEY` | No | Next | Only for `/api/decide-dish` |

Template: `.env.local.example`

---

## API reference (Flask)

Base URL: value of `NEXT_PUBLIC_FLASK_API_URL`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/recommend` | AI meal + ingredients (consumes daily credit) |
| `POST` | `/api/find-stores` | `search_type`: `grocery` \| `restaurant` |
| `GET` | `/api/check-credits` | Remaining AI credits |
| `POST` | `/api/consume-credit` | Decrement credits after recommendation |
| `POST` | `/api/feedback` | Rating (1–5) + optional text |

Header: `X-CraveClock-User-Id: <uuid>` (generated in browser).

---

## What to commit to GitHub

**Include:** `src/`, `backend/` (source only), `public/`, `docs/screenshots/` (your images), config files, `package-lock.json`, `.env.local.example`, `README.md`.

**Exclude:** `.env.local`, `node_modules/`, `.next/`, `backend/craveclock.db`, `backend/.venv/`, `__pycache__/`.

---

## Deployment (planned)

| Service | Host | Notes |
|---------|------|--------|
| Frontend | **Vercel** | Set `NEXT_PUBLIC_FLASK_API_URL` |
| Backend | **Render** | `pip install`, `init_db`, `gunicorn`; add Vercel URL to CORS |

**Order:** deploy Flask → copy URL → deploy Vercel → test end-to-end.

---

## Troubleshooting

| Symptom | Check |
|---------|--------|
| Cannot reach backend | Flask running? Correct `NEXT_PUBLIC_FLASK_API_URL`? |
| No stores/restaurants | Geocoding + Places APIs enabled on same key |
| CORS error in production | Add `https://your-app.vercel.app` to `CORS(...)` in `backend/app.py` |
| Daily limit message | Expected; credits reset per user per day |
| Database not found | Run `python init_db.py` in `backend/` |
| Broken images in README | File paths must match `docs/screenshots/*.png` |

---

## Roadmap & author

### Possible next steps

- [ ] Live deployment (Vercel + Render) and demo link in README  
- [ ] Custom domain  
- [ ] Open Graph image for LinkedIn link previews  
- [ ] Migrate SQLite → hosted Postgres for scale  
- [ ] Single-platform Next.js API (optional refactor)  

### Author

**Tanmay Kulkarni** — *CraveClock*

Built as a portfolio and marketing piece: a one-of-a-kind meal decision experience combining ambient UI, AI, and real-world place search.

- **GitHub:** [Repository Link](https://github.com/Tanmay-Kulk/CraveClock)  
- **LinkedIn:** [LinkedIn Profile](https://www.linkedin.com/in/tanmaykulk/) 
- **Live demo:** [Will be Added when deployed completely](YOUR_LIVE_DEMO_URL)  

---

<p align="center">
  <sub>CraveClock — Don’t worry, we’ve come to your rescue.</sub>
</p>
