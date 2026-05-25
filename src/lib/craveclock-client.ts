const USER_ID_STORAGE_KEY = "craveclock-user-id";

function createUserId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, "0")}`;
}

/**
 * Anonymous per-browser user id for server-side credit tracking.
 * Never contains secrets — safe to send to the Flask API.
 */
export function getCraveClockUserId(): string {
  if (typeof window === "undefined") {
    return "00000000-0000-4000-8000-000000000000";
  }

  try {
    const existing = window.localStorage.getItem(USER_ID_STORAGE_KEY);
    if (existing && isValidUuid(existing)) {
      return existing;
    }

    const created = createUserId();
    window.localStorage.setItem(USER_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return createUserId();
  }
}

function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

/** @deprecated Use getCraveClockUserId */
export function getCraveClockClientId(): string {
  return getCraveClockUserId();
}
