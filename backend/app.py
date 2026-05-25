"""
CraveClock Flask API — serves the Next.js frontend from craveclock.db.
"""

from __future__ import annotations

from pathlib import Path

try:
    from dotenv import load_dotenv
except ImportError as import_error:
    raise SystemExit(
        "python-dotenv is not installed. "
        "Install backend dependencies with:\n"
        "  pip install -r backend/requirements.txt"
    ) from import_error

# Load project-root `.env.local` before any other application code runs.
_PROJECT_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(_PROJECT_ROOT / ".env.local")  # .env.local

import difflib
import json
import os
import re
import sqlite3
from datetime import datetime, timezone
from typing import Any
from urllib import error as urllib_error
from urllib import parse as urllib_parse
from urllib import request as urllib_request

import google.generativeai as genai
from flask import Flask, jsonify, request
from flask_cors import CORS

REQUIRED_ENV_VARS = ("GOOGLE_GEMINI_API_KEY", "GOOGLE_PLACES_API_KEY")


def validate_required_env_vars() -> tuple[str, str]:
    """Fail fast at startup when required API keys are missing."""
    missing = [
        name for name in REQUIRED_ENV_VARS if not os.getenv(name, "").strip()
    ]

    if not missing:
        return (
            os.environ["GOOGLE_GEMINI_API_KEY"].strip(),
            os.environ["GOOGLE_PLACES_API_KEY"].strip(),
        )

    if len(missing) == 1:
        raise ValueError(
            f"Missing required environment variable: {missing[0]}. "
            "Add it to .env.local at the project root (see .env.local.example)."
        )

    raise ValueError(
        "Missing required environment variables: "
        f"{', '.join(missing)}. "
        "Add them to .env.local at the project root (see .env.local.example)."
    )


GOOGLE_GEMINI_API_KEY, GOOGLE_PLACES_API_KEY = validate_required_env_vars()

DB_PATH = Path(__file__).resolve().parent / "craveclock.db"
GEMINI_MODEL = "gemini-2.5-flash"
PLACES_SEARCH_URL = "https://places.googleapis.com/v1/places:searchText"
GEOCODING_URL = "https://maps.googleapis.com/maps/api/geocode/json"
PLACES_FIELD_MASK = (
    "places.id,places.displayName,places.formattedAddress,"
    "places.googleMapsUri,places.location"
)
MAX_STORE_RESULTS = 4
LOCATION_BIAS_RADIUS_METERS = 20000.0
DAILY_AI_CREDIT_LIMIT = max(1, int(os.getenv("DAILY_AI_CREDIT_LIMIT", "10")))
MAX_FEEDBACK_LENGTH = 2000
USER_ID_PATTERN = re.compile(
    r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$",
)

FEEDBACK_TABLE_DDL = """
CREATE TABLE IF NOT EXISTS user_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    feedback_text TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
"""

USER_CREDITS_TABLE_DDL = """
CREATE TABLE IF NOT EXISTS user_credits (
    user_id TEXT PRIMARY KEY,
    credits INTEGER NOT NULL CHECK (credits >= 0),
    last_updated_date TEXT NOT NULL
);
"""

CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "Comfort": ["salty", "fried", "cheesy", "creamy", "heavy"],
    "Light": ["healthy", "fresh", "salad", "light", "veggie"],
    "Spicy": ["spicy", "bold", "flavorful", "hot", "zesty"],
    "Quick": ["quick", "fast", "easy", "simple", "grab"],
}

CATEGORY_ORDER = tuple(CATEGORY_KEYWORDS.keys())
MATCH_CUTOFF = 0.75

RECOMMENDATIONS_LOG_DDL = """
CREATE TABLE IF NOT EXISTS recommendations_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_cravings TEXT NOT NULL,
    categories TEXT NOT NULL,
    recommended_meal TEXT NOT NULL,
    rationale TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
"""

app = Flask(__name__)
app.config["JSON_SORT_KEYS"] = False

CORS(
    app,
    resources={r"/api/*": {"origins": ["http://localhost:3000", "http://127.0.0.1:3000"]}},
)

_gemini_configured = False


def configure_gemini() -> None:
    """Initialize the Google Generative AI SDK once per process."""
    global _gemini_configured

    if _gemini_configured:
        return

    genai.configure(api_key=GOOGLE_GEMINI_API_KEY)
    _gemini_configured = True


def get_db_connection() -> sqlite3.Connection:
    """Open SQLite with dict-like rows and foreign keys enabled."""
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON;")
    return connection


def ensure_schema(connection: sqlite3.Connection) -> None:
    """Apply lightweight migrations for legacy databases."""
    craving_columns = {
        row["name"]
        for row in connection.execute("PRAGMA table_info(user_cravings)").fetchall()
    }
    if "category" not in craving_columns:
        connection.execute(
            "ALTER TABLE user_cravings ADD COLUMN category TEXT NOT NULL DEFAULT 'General'",
        )

    ensure_recommendations_log(connection)
    ensure_feedback_and_usage_tables(connection)
    connection.commit()


def ensure_feedback_and_usage_tables(connection: sqlite3.Connection) -> None:
    connection.executescript(FEEDBACK_TABLE_DDL + USER_CREDITS_TABLE_DDL)


def today_usage_date() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def get_request_user_id() -> str | None:
    user_id = request.headers.get("X-CraveClock-User-Id")

    if not isinstance(user_id, str) or not user_id.strip():
        legacy_id = request.headers.get("X-CraveClock-Client-Id")
        if isinstance(legacy_id, str) and legacy_id.strip():
            user_id = legacy_id

    if not isinstance(user_id, str) or not user_id.strip():
        if request.is_json:
            payload = request.get_json(silent=True)
            if isinstance(payload, dict):
                user_id = payload.get("user_id") or payload.get("client_id")

    if not isinstance(user_id, str):
        return None

    normalized = user_id.strip()
    if USER_ID_PATTERN.fullmatch(normalized):
        return normalized

    return None


def apply_daily_credit_reset(
    credits: int,
    last_updated_date: str,
    today: str,
) -> tuple[int, str]:
    if last_updated_date < today:
        return DAILY_AI_CREDIT_LIMIT, today
    return credits, last_updated_date


def get_or_create_user_credits(
    connection: sqlite3.Connection,
    user_id: str,
) -> sqlite3.Row:
    today = today_usage_date()
    row = connection.execute(
        "SELECT user_id, credits, last_updated_date FROM user_credits WHERE user_id = ?",
        (user_id,),
    ).fetchone()

    if row is None:
        connection.execute(
            """
            INSERT INTO user_credits (user_id, credits, last_updated_date)
            VALUES (?, ?, ?)
            """,
            (user_id, DAILY_AI_CREDIT_LIMIT, today),
        )
        row = connection.execute(
            "SELECT user_id, credits, last_updated_date FROM user_credits WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        if row is None:
            raise sqlite3.Error("Failed to create user credit record")
        return row

    credits, last_updated = apply_daily_credit_reset(
        int(row["credits"]),
        str(row["last_updated_date"]),
        today,
    )

    if credits != int(row["credits"]) or last_updated != str(row["last_updated_date"]):
        connection.execute(
            """
            UPDATE user_credits
            SET credits = ?, last_updated_date = ?
            WHERE user_id = ?
            """,
            (credits, last_updated, user_id),
        )
        row = connection.execute(
            "SELECT user_id, credits, last_updated_date FROM user_credits WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        if row is None:
            raise sqlite3.Error("Failed to refresh user credit record")

    return row


def build_credit_response(row: sqlite3.Row) -> dict[str, Any]:
    credits = int(row["credits"])
    limit = DAILY_AI_CREDIT_LIMIT
    used = max(limit - credits, 0)
    return {
        "user_id": row["user_id"],
        "credits": credits,
        "limit": limit,
        "used": used,
        "remaining": credits,
        "last_updated_date": row["last_updated_date"],
    }


def read_user_credits(connection: sqlite3.Connection, user_id: str) -> dict[str, Any]:
    connection.execute("BEGIN IMMEDIATE")
    try:
        row = get_or_create_user_credits(connection, user_id)
        connection.commit()
        return build_credit_response(row)
    except Exception:
        connection.rollback()
        raise


def consume_user_credit(
    connection: sqlite3.Connection,
    user_id: str,
) -> tuple[bool, dict[str, Any]]:
    connection.execute("BEGIN IMMEDIATE")
    try:
        row = get_or_create_user_credits(connection, user_id)
        credits = int(row["credits"])

        if credits <= 0:
            connection.commit()
            return False, build_credit_response(row)

        connection.execute(
            """
            UPDATE user_credits
            SET credits = credits - 1
            WHERE user_id = ?
            """,
            (user_id,),
        )
        updated = connection.execute(
            "SELECT user_id, credits, last_updated_date FROM user_credits WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        if updated is None:
            raise sqlite3.Error("Failed to update user credits")

        connection.commit()
        return True, build_credit_response(updated)
    except Exception:
        connection.rollback()
        raise


def ensure_recommendations_log(connection: sqlite3.Connection) -> None:
    """Create the AI recommendations table (migrate legacy FK schema if needed)."""
    table_exists = connection.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='recommendations_log'",
    ).fetchone()

    if table_exists is None:
        connection.executescript(RECOMMENDATIONS_LOG_DDL)
        return

    columns = {
        row["name"]
        for row in connection.execute("PRAGMA table_info(recommendations_log)").fetchall()
    }

    if "user_cravings" in columns:
        return

    legacy_name = "recommendations_log_legacy"
    connection.execute(
        f"ALTER TABLE recommendations_log RENAME TO {legacy_name}",
    )
    connection.executescript(RECOMMENDATIONS_LOG_DDL)


def tokenize_description(crave_description: str) -> list[str]:
    return re.findall(r"[a-zA-Z]+", crave_description.lower())


def word_matches_category(word: str, keywords: list[str]) -> bool:
    if word in keywords:
        return True

    return bool(difflib.get_close_matches(word, keywords, n=1, cutoff=MATCH_CUTOFF))


def categorize_craving(crave_description: str) -> str:
    words = tokenize_description(crave_description)
    if not words:
        return "General"

    matched_categories: list[str] = []

    for category_name, keywords in CATEGORY_KEYWORDS.items():
        if any(word_matches_category(word, keywords) for word in words):
            matched_categories.append(category_name)

    if not matched_categories:
        return "General"

    return ",".join(
        category for category in CATEGORY_ORDER if category in matched_categories
    )


def normalize_categories(categories: object) -> str:
    if isinstance(categories, list):
        return ",".join(str(category).strip() for category in categories if str(category).strip())

    if isinstance(categories, str) and categories.strip():
        return categories.strip()

    raise ValueError("categories must be a non-empty list or string")


def resolve_categories(categories: object, user_cravings: str) -> str:
    """Use provided categories or infer them from the craving description."""
    if categories is None:
        return categorize_craving(user_cravings)

    try:
        return normalize_categories(categories)
    except ValueError:
        return categorize_craving(user_cravings)


def build_recommendation_prompt(
    user_cravings: str,
    categories: str,
    energy_level: int | None = None,
) -> str:
    energy_line = (
        f"Energy level (1 = low, 10 = high): {energy_level}\n"
        if energy_level is not None
        else ""
    )

    return (
        "You are a creative chef. Based on the following user craving description "
        "and categories, suggest a specific meal name, a brief rationale for the "
        "choice, and an estimated prep time.\n\n"
        f"User craving description: {user_cravings}\n"
        f"Categories: {categories}\n"
        f"{energy_line}\n"
        "Return the response as JSON with exactly these keys:\n"
        '- "recommended_meal" (string)\n'
        '- "rationale" (string)\n'
        '- "prep_time_minutes" (integer)\n'
        '- "ingredients" (array of strings — each item is one ingredient name)\n'
    )


def parse_gemini_json_response(raw_text: str) -> dict:
    text = raw_text.strip()

    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)

    parsed = json.loads(text)

    if not isinstance(parsed, dict):
        raise ValueError("Gemini response must be a JSON object")

    recommended_meal = parsed.get("recommended_meal")
    rationale = parsed.get("rationale")
    prep_time_minutes = parsed.get("prep_time_minutes")

    if not isinstance(recommended_meal, str) or not recommended_meal.strip():
        raise ValueError("recommended_meal is missing from Gemini response")

    if not isinstance(rationale, str) or not rationale.strip():
        raise ValueError("rationale is missing from Gemini response")

    if not isinstance(prep_time_minutes, int) or prep_time_minutes <= 0:
        raise ValueError("prep_time_minutes must be a positive integer")

    ingredients = parsed.get("ingredients")
    if not isinstance(ingredients, list) or not all(
        isinstance(item, str) and item.strip() for item in ingredients
    ):
        raise ValueError("ingredients must be a non-empty array of strings")

    return {
        "recommended_meal": recommended_meal.strip(),
        "rationale": rationale.strip(),
        "prep_time_minutes": prep_time_minutes,
        "ingredients": [item.strip() for item in ingredients],
    }


def get_places_api_key() -> str:
    """Return the server-side Places API key (never sent to clients)."""
    return GOOGLE_PLACES_API_KEY


def parse_ingredients_list(raw_ingredients: object) -> list[str]:
    if not isinstance(raw_ingredients, list):
        raise ValueError("ingredients must be an array of strings")

    ingredients = [str(item).strip() for item in raw_ingredients if str(item).strip()]

    if not ingredients:
        raise ValueError("ingredients must contain at least one item")

    return ingredients


def map_google_place_to_store(place: dict[str, Any]) -> dict[str, Any] | None:
    place_id = place.get("id")
    display_name = place.get("displayName", {})
    address = place.get("formattedAddress")
    location = place.get("location", {})
    latitude = location.get("latitude")
    longitude = location.get("longitude")

    name = display_name.get("text") if isinstance(display_name, dict) else None

    if (
        not place_id
        or not name
        or not address
        or latitude is None
        or longitude is None
    ):
        return None

    return {
        "id": place_id,
        "name": name,
        "address": address,
        "latitude": latitude,
        "longitude": longitude,
        "mapsUri": place.get("googleMapsUri"),
    }


def geocode_location(location: str) -> tuple[float, float] | None:
    """Resolve a city, state, or zip string to coordinates for location bias."""
    api_key = get_places_api_key()
    encoded = urllib_parse.quote(location.strip())
    geocode_request = urllib_request.Request(
        f"{GEOCODING_URL}?address={encoded}&key={api_key}",
        method="GET",
    )

    try:
        with urllib_request.urlopen(geocode_request, timeout=10) as response:
            response_body = json.loads(response.read().decode("utf-8"))
    except (urllib_error.HTTPError, urllib_error.URLError) as error:
        app.logger.warning("Geocoding request failed for %r: %s", location, error)
        return None

    status = response_body.get("status")
    if status != "OK":
        app.logger.warning(
            "Geocoding status %s for %r: %s",
            status,
            location,
            response_body.get("error_message"),
        )
        return None

    results = response_body.get("results", [])
    if not isinstance(results, list) or not results:
        return None

    geometry = results[0].get("geometry", {})
    coords = geometry.get("location", {}) if isinstance(geometry, dict) else {}
    latitude = coords.get("lat")
    longitude = coords.get("lng")

    if latitude is None or longitude is None:
        return None

    return float(latitude), float(longitude)


def _execute_places_text_search(
    api_key: str,
    text_query: str,
    latitude: float | None = None,
    longitude: float | None = None,
    included_type: str | None = None,
) -> list[dict[str, Any]]:
    request_body: dict[str, Any] = {
        "textQuery": text_query,
        "pageSize": MAX_STORE_RESULTS,
    }

    if latitude is not None and longitude is not None:
        request_body["locationBias"] = {
            "circle": {
                "center": {"latitude": latitude, "longitude": longitude},
                "radius": LOCATION_BIAS_RADIUS_METERS,
            },
        }

    if included_type:
        request_body["includedType"] = included_type

    payload = json.dumps(request_body).encode("utf-8")
    places_request = urllib_request.Request(
        PLACES_SEARCH_URL,
        data=payload,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": PLACES_FIELD_MASK,
        },
    )

    try:
        with urllib_request.urlopen(places_request, timeout=15) as response:
            response_body = json.loads(response.read().decode("utf-8"))
    except urllib_error.HTTPError as error:
        error_body = error.read().decode("utf-8", errors="replace")
        app.logger.error(
            "Google Places API HTTP %s for query %r: %s",
            error.code,
            text_query,
            error_body,
        )
        raise ValueError("Unable to find stores for that location.") from error
    except urllib_error.URLError as error:
        app.logger.exception("Google Places API connection error")
        raise ValueError("Unable to reach Google Places at this time.") from error

    places = response_body.get("places", [])
    if not isinstance(places, list):
        return []

    stores: list[dict[str, Any]] = []
    for place in places:
        if not isinstance(place, dict):
            continue
        mapped = map_google_place_to_store(place)
        if mapped is not None:
            stores.append(mapped)

    return stores[:MAX_STORE_RESULTS]


def _dedupe_stores(stores: list[dict[str, Any]]) -> list[dict[str, Any]]:
    seen: set[str] = set()
    unique: list[dict[str, Any]] = []

    for store in stores:
        store_id = store.get("id")
        if not store_id or store_id in seen:
            continue
        seen.add(store_id)
        unique.append(store)

    return unique[:MAX_STORE_RESULTS]


def search_places(
    location: str,
    ingredients: list[str],
    search_type: str = "grocery",
    mood: str | None = None,
) -> list[dict[str, Any]]:
    api_key = get_places_api_key()
    location = location.strip()
    coords = geocode_location(location)
    latitude, longitude = coords if coords else (None, None)

    if search_type == "restaurant":
        attempts: list[tuple[str, str | None]] = [
            (f"restaurants near {location}", "restaurant"),
            (f"restaurants in {location}", "restaurant"),
            ("restaurants", "restaurant"),
            (f"restaurants near {location}", None),
        ]
    else:
        attempts = [
            (f"grocery stores near {location}", "grocery_store"),
            (f"supermarkets near {location}", "supermarket"),
            (f"grocery store near {location}", "grocery_store"),
            ("grocery store", "grocery_store"),
            (f"grocery stores near {location}", None),
        ]

    collected: list[dict[str, Any]] = []
    for text_query, included_type in attempts:
        batch = _execute_places_text_search(
            api_key,
            text_query,
            latitude=latitude,
            longitude=longitude,
            included_type=included_type,
        )
        collected.extend(batch)
        if len(collected) >= MAX_STORE_RESULTS:
            return _dedupe_stores(collected)

    return _dedupe_stores(collected)


def generate_meal_recommendation(
    user_cravings: str,
    categories: str,
    energy_level: int | None = None,
) -> dict:
    configure_gemini()

    model = genai.GenerativeModel(
        GEMINI_MODEL,
        generation_config={"response_mime_type": "application/json"},
    )

    response = model.generate_content(
        build_recommendation_prompt(user_cravings, categories, energy_level),
    )

    if not response.text:
        raise ValueError("Gemini returned an empty response")

    return parse_gemini_json_response(response.text)


def save_recommendation_log(
    connection: sqlite3.Connection,
    user_cravings: str,
    categories: str,
    recommended_meal: str,
    rationale: str,
) -> sqlite3.Row:
    cursor = connection.execute(
        """
        INSERT INTO recommendations_log (
            user_cravings,
            categories,
            recommended_meal,
            rationale
        )
        VALUES (?, ?, ?, ?)
        """,
        (user_cravings, categories, recommended_meal, rationale),
    )
    connection.commit()

    row = connection.execute(
        "SELECT * FROM recommendations_log WHERE id = ?",
        (cursor.lastrowid,),
    ).fetchone()

    if row is None:
        raise sqlite3.Error("Failed to retrieve saved recommendation")

    return row


def row_to_dict(row: sqlite3.Row) -> dict:
    return {key: row[key] for key in row.keys()}


def parse_dietary_tags(raw_tags: str) -> list[str]:
    try:
        parsed = json.loads(raw_tags)
        if isinstance(parsed, list):
            return [str(tag) for tag in parsed]
    except json.JSONDecodeError:
        pass
    return []


@app.before_request
def prepare_database() -> None:
    if not hasattr(app, "_schema_ready"):
        if not DB_PATH.exists():
            return
        connection = get_db_connection()
        try:
            ensure_schema(connection)
            app._schema_ready = True
        finally:
            connection.close()


@app.route("/", methods=["GET"])
def welcome():
    return jsonify(
        {
            "message": "Welcome to the CraveClock API",
            "endpoints": {
                "cravings": "POST /api/cravings",
                "meals": "GET /api/meals",
                "recommend": "POST /api/recommend",
                "find_stores": "POST /api/find-stores",
                "feedback": "POST /api/feedback",
                "check_credits": "GET /api/check-credits",
                "consume_credit": "POST /api/consume-credit",
            },
        },
    )


@app.route("/api/cravings", methods=["POST"])
def create_craving():
    if not request.is_json:
        return jsonify({"error": "Content-Type must be application/json"}), 400

    payload = request.get_json(silent=True)
    if payload is None:
        return jsonify({"error": "Invalid JSON body"}), 400

    crave_description = payload.get("crave_description")
    mood_state = payload.get("mood_state")
    energy_level = payload.get("energy_level")

    if not isinstance(crave_description, str) or not crave_description.strip():
        return jsonify({"error": "crave_description is required"}), 400

    if not isinstance(mood_state, str) or not mood_state.strip():
        return jsonify({"error": "mood_state is required"}), 400

    if not isinstance(energy_level, int) or not 1 <= energy_level <= 10:
        return jsonify({"error": "energy_level must be an integer between 1 and 10"}), 400

    category = categorize_craving(crave_description.strip())

    try:
        connection = get_db_connection()
        try:
            cursor = connection.execute(
                """
                INSERT INTO user_cravings (
                    crave_description,
                    mood_state,
                    energy_level,
                    category
                )
                VALUES (?, ?, ?, ?)
                """,
                (
                    crave_description.strip(),
                    mood_state.strip(),
                    energy_level,
                    category,
                ),
            )
            connection.commit()
            craving_id = cursor.lastrowid

            row = connection.execute(
                "SELECT * FROM user_cravings WHERE id = ?",
                (craving_id,),
            ).fetchone()
        finally:
            connection.close()

        if row is None:
            return jsonify({"error": "Failed to retrieve created craving"}), 500

        return jsonify(row_to_dict(row)), 201

    except sqlite3.Error as error:
        app.logger.exception("Database error while creating craving")
        return jsonify({"error": "Database operation failed", "details": str(error)}), 500


@app.route("/api/meals", methods=["GET"])
def list_meals():
    try:
        connection = get_db_connection()
        try:
            rows = connection.execute(
                """
                SELECT id, name, category, prep_time_minutes, dietary_tags, is_active
                FROM meal_database
                WHERE is_active = 1
                ORDER BY name ASC
                """,
            ).fetchall()
        finally:
            connection.close()

        meals = []
        for row in rows:
            meal = row_to_dict(row)
            meal["is_active"] = bool(meal["is_active"])
            meal["dietary_tags"] = parse_dietary_tags(meal["dietary_tags"])
            meals.append(meal)

        return jsonify(meals), 200

    except sqlite3.Error as error:
        app.logger.exception("Database error while listing meals")
        return jsonify({"error": "Database operation failed", "details": str(error)}), 500


@app.route("/api/recommend", methods=["POST"])
def recommend_meal():
    if not request.is_json:
        return jsonify({"error": "Content-Type must be application/json"}), 400

    payload = request.get_json(silent=True)
    if payload is None:
        return jsonify({"error": "Invalid JSON body"}), 400

    user_cravings = payload.get("user_cravings")
    categories = payload.get("categories")
    energy_level = payload.get("energy_level")

    if not isinstance(user_cravings, str) or not user_cravings.strip():
        return jsonify({"error": "user_cravings is required"}), 400

    if energy_level is not None and (
        not isinstance(energy_level, int) or not 1 <= energy_level <= 10
    ):
        return jsonify({"error": "energy_level must be an integer between 1 and 10"}), 400

    categories_value = resolve_categories(categories, user_cravings.strip())

    user_id = get_request_user_id()
    if user_id is None:
        return jsonify(
            {
                "error": "A valid X-CraveClock-User-Id header is required for AI recommendations.",
            },
        ), 400

    try:
        connection = get_db_connection()
        try:
            credit_status = read_user_credits(connection, user_id)
            if credit_status["credits"] <= 0:
                return jsonify(
                    {
                        "error": "Daily limit reached. Come back tomorrow!",
                        **credit_status,
                    },
                ), 429
        finally:
            connection.close()
    except sqlite3.Error as error:
        app.logger.exception("Database error while checking AI credits")
        return jsonify({"error": "Database operation failed", "details": str(error)}), 500

    try:
        recommendation = generate_meal_recommendation(
            user_cravings.strip(),
            categories_value,
            energy_level,
        )
    except ValueError as error:
        app.logger.exception("Gemini configuration or validation error")
        return jsonify({"error": str(error)}), 500
    except Exception as error:
        app.logger.exception("Gemini API call failed")
        return jsonify(
            {
                "error": "Failed to generate recommendation from Gemini",
                "details": str(error),
            },
        ), 502

    try:
        connection = get_db_connection()
        try:
            log_row = save_recommendation_log(
                connection,
                user_cravings.strip(),
                categories_value,
                recommendation["recommended_meal"],
                recommendation["rationale"],
            )
        finally:
            connection.close()
    except sqlite3.Error as error:
        app.logger.exception("Database error while saving recommendation")
        return jsonify({"error": "Database operation failed", "details": str(error)}), 500

    response_body = {
        "id": log_row["id"],
        "user_cravings": log_row["user_cravings"],
        "categories": log_row["categories"],
        "recommended_meal": recommendation["recommended_meal"],
        "rationale": recommendation["rationale"],
        "prep_time_minutes": recommendation["prep_time_minutes"],
        "ingredients": recommendation["ingredients"],
        "energy_level": energy_level,
        "created_at": log_row["created_at"],
        "credit_status": credit_status,
    }

    return jsonify(response_body), 201


@app.route("/api/find-stores", methods=["POST"])
def find_stores():
    if not request.is_json:
        return jsonify({"error": "Content-Type must be application/json"}), 400

    payload = request.get_json(silent=True)
    if payload is None:
        return jsonify({"error": "Invalid JSON body"}), 400

    location = payload.get("location")
    ingredients = payload.get("ingredients")
    search_type = payload.get("search_type", "grocery")
    mood = payload.get("mood")

    if not isinstance(location, str) or not location.strip():
        return jsonify({"error": "location is required"}), 400

    if search_type not in ("grocery", "restaurant"):
        return jsonify({"error": "search_type must be 'grocery' or 'restaurant'"}), 400

    if search_type == "grocery":
        try:
            ingredient_list = parse_ingredients_list(ingredients)
        except ValueError as error:
            return jsonify({"error": str(error)}), 400
    else:
        ingredient_list = []
        if isinstance(ingredients, list):
            ingredient_list = [
                str(item).strip() for item in ingredients if str(item).strip()
            ]

    mood_value = mood.strip() if isinstance(mood, str) else None

    try:
        stores = search_places(
            location.strip(),
            ingredient_list,
            search_type=search_type,
            mood=mood_value,
        )
    except ValueError as error:
        message = str(error)
        if "not configured" in message:
            return jsonify({"error": message}), 503
        return jsonify({"error": message}), 400
    except Exception as error:
        app.logger.exception("Unexpected error while searching for stores")
        return jsonify({"error": "Failed to search for stores."}), 502

    if not stores:
        empty_message = (
            "No restaurants found near that location. Try a nearby city or zip code."
            if search_type == "restaurant"
            else "No grocery stores found near that location. Try a nearby city or zip code."
        )
        return jsonify({"stores": [], "message": empty_message}), 200

    return jsonify({"stores": stores}), 200


@app.route("/api/check-credits", methods=["GET"])
def check_credits():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify(
            {
                "error": "A valid X-CraveClock-User-Id header is required to check credits.",
            },
        ), 400

    try:
        connection = get_db_connection()
        try:
            credit_status = read_user_credits(connection, user_id)
        finally:
            connection.close()
    except sqlite3.Error as error:
        app.logger.exception("Database error while checking credits")
        return jsonify({"error": "Database operation failed", "details": str(error)}), 500

    return jsonify(credit_status), 200


@app.route("/api/consume-credit", methods=["POST"])
def consume_credit():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify(
            {
                "error": "A valid X-CraveClock-User-Id header is required to consume credits.",
            },
        ), 400

    try:
        connection = get_db_connection()
        try:
            consumed, credit_status = consume_user_credit(connection, user_id)
        finally:
            connection.close()
    except sqlite3.Error as error:
        app.logger.exception("Database error while consuming credit")
        return jsonify({"error": "Database operation failed", "details": str(error)}), 500

    if not consumed:
        return jsonify(
            {
                "error": "Daily limit reached. Come back tomorrow!",
                **credit_status,
            },
        ), 429

    return jsonify(credit_status), 200


@app.route("/api/feedback", methods=["POST"])
def submit_feedback():
    if not request.is_json:
        return jsonify({"error": "Content-Type must be application/json"}), 400

    payload = request.get_json(silent=True)
    if payload is None:
        return jsonify({"error": "Invalid JSON body"}), 400

    rating = payload.get("rating")
    feedback = payload.get("feedback", "")

    if not isinstance(rating, int) or not 1 <= rating <= 5:
        return jsonify({"error": "rating must be an integer between 1 and 5"}), 400

    if feedback is None:
        feedback = ""

    if not isinstance(feedback, str):
        return jsonify({"error": "feedback must be a string"}), 400

    feedback_text = feedback.strip()
    if len(feedback_text) > MAX_FEEDBACK_LENGTH:
        return jsonify(
            {
                "error": f"feedback must be at most {MAX_FEEDBACK_LENGTH} characters",
            },
        ), 400

    try:
        connection = get_db_connection()
        try:
            cursor = connection.execute(
                """
                INSERT INTO user_feedback (rating, feedback_text)
                VALUES (?, ?)
                """,
                (rating, feedback_text),
            )
            connection.commit()
            feedback_id = cursor.lastrowid
        finally:
            connection.close()
    except sqlite3.Error as error:
        app.logger.exception("Database error while saving feedback")
        return jsonify({"error": "Database operation failed", "details": str(error)}), 500

    return jsonify(
        {
            "id": feedback_id,
            "message": "Thank you for your feedback.",
        },
    ), 201


@app.errorhandler(404)
def not_found(_error):
    return jsonify({"error": "Resource not found"}), 404


@app.errorhandler(405)
def method_not_allowed(_error):
    return jsonify({"error": "Method not allowed"}), 405


if __name__ == "__main__":
    if not DB_PATH.exists():
        raise SystemExit(
            f"Database not found at {DB_PATH}. Run 'python init_db.py' first.",
        )

    connection = get_db_connection()
    try:
        ensure_schema(connection)
    finally:
        connection.close()

    configure_gemini()

    app.run(debug=True, host="127.0.0.1", port=5000)
