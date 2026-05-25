"""
CraveClock SQLite bootstrap.

Creates the core schema only when the database file does not yet exist,
so re-running this script never overwrites production or dev data.

Usage:
    python init_db.py
    python init_db.py --db-path /custom/path/craveclock.db
"""

from __future__ import annotations

import argparse
import sqlite3
import sys
from pathlib import Path

DEFAULT_DB_PATH = Path(__file__).resolve().parent / "craveclock.db"

SCHEMA_SQL = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS user_cravings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    crave_description TEXT NOT NULL,
    mood_state TEXT NOT NULL,
    energy_level INTEGER NOT NULL CHECK (energy_level BETWEEN 1 AND 10),
    category TEXT NOT NULL DEFAULT 'General'
);

CREATE TABLE IF NOT EXISTS meal_database (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    prep_time_minutes INTEGER NOT NULL CHECK (prep_time_minutes > 0),
    dietary_tags TEXT NOT NULL DEFAULT '[]',
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS recommendations_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_cravings TEXT NOT NULL,
    categories TEXT NOT NULL,
    recommended_meal TEXT NOT NULL,
    rationale TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_user_cravings_timestamp
    ON user_cravings (timestamp DESC);

CREATE INDEX IF NOT EXISTS idx_meal_database_category_active
    ON meal_database (category, is_active);

CREATE INDEX IF NOT EXISTS idx_recommendations_log_created_at
    ON recommendations_log (created_at DESC);

CREATE TABLE IF NOT EXISTS user_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    feedback_text TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS user_credits (
    user_id TEXT PRIMARY KEY,
    credits INTEGER NOT NULL CHECK (credits >= 0),
    last_updated_date TEXT NOT NULL
);
"""


def database_exists(db_path: Path) -> bool:
    return db_path.is_file() and db_path.stat().st_size > 0


def initialize_database(db_path: Path) -> bool:
    """
    Create schema when the database file is missing.

    Returns True when a new database was created, False when skipped.
    """
    db_path.parent.mkdir(parents=True, exist_ok=True)

    if database_exists(db_path):
        print(f"Database already exists at '{db_path}'. Initialization skipped.")
        return False

    connection = sqlite3.connect(db_path)
    try:
        connection.executescript(SCHEMA_SQL)
        connection.commit()
        connection.execute("PRAGMA foreign_keys = ON;")
        foreign_keys_enabled = connection.execute("PRAGMA foreign_keys;").fetchone()
        print(f"Database created at '{db_path}'.")
        print(f"Foreign keys enabled: {bool(foreign_keys_enabled and foreign_keys_enabled[0])}")
        return True
    finally:
        connection.close()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Initialize the CraveClock SQLite database.",
    )
    parser.add_argument(
        "--db-path",
        type=Path,
        default=DEFAULT_DB_PATH,
        help=f"Path to the SQLite file (default: {DEFAULT_DB_PATH})",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    created = initialize_database(args.db_path.resolve())
    return 0 if created or database_exists(args.db_path.resolve()) else 1


if __name__ == "__main__":
    sys.exit(main())
