# CraveClock database architecture

## Initialization

```bash
cd backend
pip install -r requirements.txt
python check_deps.py
```

Create `../.env.local` from `../.env.local.example` and set:

- `GOOGLE_GEMINI_API_KEY`
- `GOOGLE_PLACES_API_KEY`

Then initialize the database:

```bash
python init_db.py
```

The script refuses to run schema creation when `craveclock.db` already exists, preventing accidental overwrites.

Every Flask connection should execute `PRAGMA foreign_keys = ON;` before writes, because SQLite disables foreign keys per connection by default.

---

## RESTful API mapping

The schema maps cleanly to resource-oriented endpoints and JSON payloads.

### `GET/POST /api/cravings` → `user_cravings`

| Column | JSON role |
|---|---|
| `id` | Resource identifier in URLs (`/api/cravings/{id}`) |
| `timestamp` | ISO-8601 `createdAt` for sorting and analytics |
| `crave_description` | Primary user intent text from the wizard |
| `mood_state` | Aligns with frontend `mood` / implicit mood |
| `energy_level` | Numeric filter for recommendation ranking |

**Example response**

```json
{
  "id": 12,
  "timestamp": "2026-05-24T14:30:00.000Z",
  "craveDescription": "cozy rainy evening",
  "moodState": "dinner cravings",
  "energyLevel": 6
}
```

### `GET /api/meals` → `meal_database`

| Column | JSON role |
|---|---|
| `id` | Meal identifier |
| `name` | Display title |
| `category` | Filter facet (`breakfast`, `comfort`, `quick`, etc.) |
| `prep_time_minutes` | Matches frontend `preparationLimit` when cooking |
| `dietary_tags` | JSON array string (`["vegan","gluten-free"]`) for dietary filters |
| `is_active` | Soft-delete flag; hide inactive rows from public listings |

### `GET/POST /api/recommendations` → `recommendations_log`

| Column | JSON role |
|---|---|
| `id` | Recommendation event identifier |
| `crave_id` | Nested link to the craving that triggered the suggestion |
| `recommended_meal_id` | Nested link to `meal_database` |
| `rationale` | Human-readable (and future agent) explanation |
| `user_accepted` | Feedback loop for personalization and exclusion lists |

**Example nested response**

```json
{
  "id": 44,
  "craveId": 12,
  "meal": {
    "id": 7,
    "name": "Miso-Glazed Salmon Bowl",
    "prepTimeMinutes": 25,
    "dietaryTags": ["pescatarian"]
  },
  "rationale": "High protein, fits dinner mood, under 30 minutes.",
  "userAccepted": true
}
```

Foreign keys enforce that every recommendation references a valid craving and meal, which keeps `POST` responses trustworthy after joins.

---

## Schema critique

### Strengths

- Clear separation of **intent** (`user_cravings`), **catalog** (`meal_database`), and **outcomes** (`recommendations_log`).
- `recommendations_log` forms an audit trail for accept/reject learning.
- `is_active` supports soft deletes without breaking historical logs (`ON DELETE RESTRICT` on meals).

### Scaling bottlenecks

| Risk | Why it matters | Mitigation |
|---|---|---|
| Single SQLite file | Write contention under concurrent users | Move to PostgreSQL when traffic grows; keep SQL similar |
| `dietary_tags` as TEXT | No indexed tag queries at scale | Normalize to `meal_dietary_tags` junction table or JSON1 indexes |
| No pagination indexes beyond basics | Large `GET /api/cravings` scans | Add composite indexes on `(mood_state, timestamp)` if filtered often |
| `crave_description` free text only | Hard to aggregate moods | Add optional `mood_category` enum column for analytics |

### Fields useful for a future AI reasoning agent

| Missing field | Purpose |
|---|---|
| `user_id` / `session_id` on `user_cravings` | Tie cravings to a device or account across sessions |
| `source` on `recommendations_log` (`gemini`, `rules`, `manual`) | Trace which engine produced the suggestion |
| `confidence_score` (REAL) | Rank and explain recommendations |
| `excluded_meal_ids` (TEXT JSON) | Snapshot of exclusion list at decision time |
| `ingredients_json` on `meal_database` | Structured pantry data for grounding |
| `instructions_json` on `meal_database` | Step-level retrieval for RAG |
| `feedback_notes` on `recommendations_log` | Optional user text when rejecting a meal |
| `updated_at` on all tables | Detect stale catalog rows and replay windows |

### Alignment with the existing Next.js frontend

The current wizard already tracks `mood`, `dietaryPreference`, `preparationLimit`, `generatedRecipe`, and `excludedDishes` in Zustand/localStorage. When wiring Flask:

- Map wizard completion to `POST /api/cravings` then `POST /api/recommendations`.
- Persist accepted dishes via `user_accepted = 1` instead of only browser `localStorage`.
- Seed `meal_database` from Gemini outputs or a curated CSV so the catalog is queryable offline.

This keeps the Python API as the system of record while the React client remains a thin, stateful presentation layer.
