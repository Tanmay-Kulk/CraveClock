"""
Automated HTTP tests for the CraveClock Flask API.

Prerequisites:
    1. pip install -r requirements.txt
    2. python check_deps.py       (confirms python-dotenv is installed)
    3. Copy ../.env.local.example to ../.env.local and set API keys
    4. python init_db.py          (if craveclock.db does not exist)
    5. python app.py              (server must be running)

Usage:
    python test_api.py
"""

from __future__ import annotations

import sys

import requests

BASE_URL = "http://127.0.0.1:5000"

CRAVINGS_URL = f"{BASE_URL}/api/cravings"
MEALS_URL = f"{BASE_URL}/api/meals"


def print_result(test_name: str, passed: bool, detail: str = "") -> bool:
    status = "PASS" if passed else "FAIL"
    message = f"[{status}] {test_name}"
    if detail:
        message = f"{message} — {detail}"
    print(message)
    return passed


def run_tests() -> int:
    results: list[bool] = []

    try:
        # Test 1 — busy meeting craving
        response = requests.post(
            CRAVINGS_URL,
            json={
                "crave_description": "I have a meeting, very busy.",
                "mood_state": "lunch vibe",
                "energy_level": 4,
            },
            timeout=10,
        )
        body = response.json() if response.content else {}

        test1_ok = response.status_code in (200, 201)
        test1_ok = test1_ok and isinstance(body, dict)
        test1_ok = test1_ok and body.get("id") is not None
        test1_ok = test1_ok and body.get("crave_description") == "I have a meeting, very busy."

        results.append(
            print_result(
                "Test 1 (POST /api/cravings — busy meeting)",
                test1_ok,
                f"status={response.status_code}, id={body.get('id')}, category={body.get('category')}",
            ),
        )

        # Test 2 — salty fried snack
        response = requests.post(
            CRAVINGS_URL,
            json={
                "crave_description": "salty fried snack.",
                "mood_state": "midnight cravings",
                "energy_level": 6,
            },
            timeout=10,
        )
        body = response.json() if response.content else {}

        test2_ok = response.status_code in (200, 201)
        test2_ok = test2_ok and isinstance(body, dict)
        test2_ok = test2_ok and "Comfort" in str(body.get("category", ""))

        results.append(
            print_result(
                "Test 2 (POST /api/cravings — salty fried snack)",
                test2_ok,
                f"status={response.status_code}, category={body.get('category')}",
            ),
        )

        # Test 3 — list active meals
        response = requests.get(MEALS_URL, timeout=10)
        body = response.json() if response.content else None

        test3_ok = response.status_code == 200
        test3_ok = test3_ok and isinstance(body, list)

        results.append(
            print_result(
                "Test 3 (GET /api/meals)",
                test3_ok,
                f"status={response.status_code}, count={len(body) if isinstance(body, list) else 'n/a'}",
            ),
        )

    except requests.exceptions.ConnectionError:
        print(
            "\n[FAIL] Could not connect to the API server.\n"
            "       Start the Flask app first:\n"
            "         cd backend\n"
            "         python app.py\n"
            "       Then run this script again:\n"
            "         python test_api.py\n",
        )
        return 1
    except requests.exceptions.RequestException as error:
        print(f"\n[FAIL] Request error: {error}")
        return 1

    print()
    if all(results):
        print("All tests passed.")
        return 0

    print(f"{results.count(False)} test(s) failed.")
    return 1


if __name__ == "__main__":
    sys.exit(run_tests())
