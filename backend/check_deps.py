"""
Verify backend Python dependencies before starting the API.

Usage:
    python check_deps.py
"""

from __future__ import annotations

import sys


def main() -> int:
    try:
        import dotenv  # noqa: F401
    except ImportError:
        print(
            "python-dotenv is not installed.\n"
            "Install backend dependencies with:\n"
            "  pip install -r requirements.txt",
            file=sys.stderr,
        )
        return 1

    print("python-dotenv is installed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
