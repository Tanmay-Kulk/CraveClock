import { getCraveClockUserId } from "@/lib/craveclock-client";

export const FLASK_API_BASE_URL =
  process.env.NEXT_PUBLIC_FLASK_API_URL ?? "http://127.0.0.1:5000";

export interface FlaskCreditStatus {
  user_id: string;
  credits: number;
  limit: number;
  used: number;
  remaining: number;
  last_updated_date: string;
}

export interface FlaskFeedbackResponse {
  id: number;
  message: string;
}

export interface FlaskRecommendation {
  id: number;
  user_cravings: string;
  categories: string;
  recommended_meal: string;
  rationale: string;
  prep_time_minutes: number;
  ingredients: string[];
  energy_level?: number | null;
  created_at?: string;
  credit_status?: FlaskCreditStatus;
}

export interface FlaskStore {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  mapsUri?: string;
}

export interface FlaskFindStoresResponse {
  stores: FlaskStore[];
  message?: string;
}

export interface FlaskFindStoresResult {
  stores: FlaskStore[];
  message?: string;
}

export interface FlaskApiError {
  error: string;
  details?: string;
  stores?: FlaskStore[];
  credits?: number;
  limit?: number;
  used?: number;
  remaining?: number;
}

function isFlaskApiError(data: unknown): data is FlaskApiError {
  return (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof (data as FlaskApiError).error === "string"
  );
}

function buildFlaskHeaders(includeJson = false): HeadersInit {
  const headers: Record<string, string> = {
    "X-CraveClock-User-Id": getCraveClockUserId(),
  };

  if (includeJson) {
    headers["Content-Type"] = "application/json";
  }

  return headers;
}

async function parseFlaskResponse<T>(response: Response): Promise<T> {
  const data: unknown = await response.json();

  if (!response.ok) {
    const message = isFlaskApiError(data)
      ? data.error
      : "The request failed.";
    throw new Error(message);
  }

  return data as T;
}

export async function fetchRecommendation(
  user_cravings: string,
  energy_level: number,
): Promise<FlaskRecommendation> {
  let response: Response;

  try {
    response = await fetch(`${FLASK_API_BASE_URL}/api/recommend`, {
      method: "POST",
      headers: buildFlaskHeaders(true),
      body: JSON.stringify({
        user_cravings,
        energy_level,
        user_id: getCraveClockUserId(),
      }),
    });
  } catch {
    throw new Error(
      "Cannot reach the CraveClock backend. Start the Flask server with `python app.py` in the backend folder.",
    );
  }

  return parseFlaskResponse<FlaskRecommendation>(response);
}

export async function fetchFindStores(options: {
  location: string;
  ingredients: string[];
  search_type?: "grocery" | "restaurant";
  mood?: string;
}): Promise<FlaskFindStoresResult> {
  let response: Response;

  try {
    response = await fetch(`${FLASK_API_BASE_URL}/api/find-stores`, {
      method: "POST",
      headers: buildFlaskHeaders(true),
      body: JSON.stringify({
        location: options.location,
        ingredients: options.ingredients,
        search_type: options.search_type ?? "grocery",
        mood: options.mood,
        user_id: getCraveClockUserId(),
      }),
    });
  } catch {
    throw new Error(
      "Cannot reach the CraveClock backend. Start the Flask server with `python app.py` in the backend folder.",
    );
  }

  const data = await parseFlaskResponse<FlaskFindStoresResponse>(response);

  return {
    stores: Array.isArray(data.stores) ? data.stores : [],
    message: data.message,
  };
}

export async function checkCredits(): Promise<FlaskCreditStatus> {
  let response: Response;

  try {
    response = await fetch(`${FLASK_API_BASE_URL}/api/check-credits`, {
      method: "GET",
      headers: buildFlaskHeaders(),
      cache: "no-store",
    });
  } catch {
    throw new Error(
      "Cannot reach the CraveClock backend. Start the Flask server with `python app.py` in the backend folder.",
    );
  }

  return parseFlaskResponse<FlaskCreditStatus>(response);
}

export async function consumeCredit(): Promise<FlaskCreditStatus> {
  let response: Response;

  try {
    response = await fetch(`${FLASK_API_BASE_URL}/api/consume-credit`, {
      method: "POST",
      headers: buildFlaskHeaders(true),
      body: JSON.stringify({
        user_id: getCraveClockUserId(),
      }),
    });
  } catch {
    throw new Error(
      "Cannot reach the CraveClock backend. Start the Flask server with `python app.py` in the backend folder.",
    );
  }

  return parseFlaskResponse<FlaskCreditStatus>(response);
}

/** @deprecated Use checkCredits */
export async function fetchUsageSummary(): Promise<{
  used: number;
  limit: number;
  remaining: number;
}> {
  const status = await checkCredits();
  return {
    used: status.used,
    limit: status.limit,
    remaining: status.remaining,
  };
}

export async function submitFeedback(
  rating: number,
  feedbackText: string,
): Promise<FlaskFeedbackResponse> {
  let response: Response;

  try {
    response = await fetch(`${FLASK_API_BASE_URL}/api/feedback`, {
      method: "POST",
      headers: buildFlaskHeaders(true),
      body: JSON.stringify({
        rating,
        feedback: feedbackText,
        user_id: getCraveClockUserId(),
      }),
    });
  } catch {
    throw new Error(
      "Cannot reach the CraveClock backend. Start the Flask server with `python app.py` in the backend folder.",
    );
  }

  return parseFlaskResponse<FlaskFeedbackResponse>(response);
}

export async function handleReviewSubmit(
  rating: number,
  feedbackText: string,
): Promise<FlaskFeedbackResponse> {
  return submitFeedback(rating, feedbackText);
}
