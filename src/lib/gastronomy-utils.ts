export type TimeBasedMood =
  | "midnight cravings"
  | "breakfast cravings"
  | "lunch vibe"
  | "dinner cravings";

export function classifyMoodByHour(hour: number): TimeBasedMood {
  if (hour >= 22 || hour <= 3) {
    return "midnight cravings";
  }

  if (hour >= 4 && hour <= 10) {
    return "breakfast cravings";
  }

  if (hour >= 11 && hour <= 15) {
    return "lunch vibe";
  }

  return "dinner cravings";
}

export function getImplicitMoodGreeting(mood: TimeBasedMood): string {
  switch (mood) {
    case "midnight cravings":
      return "It's late — craving something comforting or indulgent?";
    case "breakfast cravings":
      return "Good morning — let's find something bright to start your day.";
    case "lunch vibe":
      return "Midday hunger calling — something satisfying sounds perfect.";
    case "dinner cravings":
      return "Evening appetite unlocked — let's decide what's for dinner.";
  }
}

export function parseExcludedDishes(serialized: string): string[] {
  if (!serialized) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(serialized);
    if (
      Array.isArray(parsed) &&
      parsed.every((entry) => typeof entry === "string")
    ) {
      return parsed;
    }
  } catch {
    return [];
  }

  return [];
}

export function buildRestaurantSearchQuery(
  mood: string,
  dietaryPreference: "vegan" | "vegetarian" | "non-vegetarian" | "any",
): string {
  if (dietaryPreference === "vegan") {
    return "vegan restaurants";
  }

  if (dietaryPreference === "vegetarian") {
    return "vegetarian restaurants";
  }

  if (dietaryPreference === "non-vegetarian") {
    return `restaurants matching ${mood}`;
  }

  return `restaurants matching ${mood}`;
}
