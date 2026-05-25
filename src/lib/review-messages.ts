const REVIEW_MESSAGE_INDEX_KEY = "craveclock-review-message-index";

export const REVIEW_MESSAGES = [
  "We hope CraveClock helped you decide your meal today!",
  "Thanks for dining with us — your cravings deserve great answers.",
  "Another meal decided. We're glad we could take the guesswork out of it.",
  "From craving to plate — hope tonight's choice hits the spot.",
  "You picked a winner. See you at your next mealtime crossroads.",
  "Decision made, appetite unlocked. CraveClock is always here when hunger calls.",
  "That was a delicious choice — thanks for letting us guide the way.",
  "Meal mission accomplished. Until your next craving finds you.",
] as const;

/**
 * Returns a rotating appreciation message and advances the index for the next visit.
 */
export function getRotatingReviewMessage(): string {
  if (typeof window === "undefined") {
    return REVIEW_MESSAGES[0];
  }

  const stored = window.localStorage.getItem(REVIEW_MESSAGE_INDEX_KEY);
  const parsed = stored ? Number.parseInt(stored, 10) : 0;
  const index = Number.isFinite(parsed) ? parsed : 0;
  const safeIndex = ((index % REVIEW_MESSAGES.length) + REVIEW_MESSAGES.length) % REVIEW_MESSAGES.length;
  const message = REVIEW_MESSAGES[safeIndex];

  window.localStorage.setItem(
    REVIEW_MESSAGE_INDEX_KEY,
    String((safeIndex + 1) % REVIEW_MESSAGES.length),
  );

  return message;
}
