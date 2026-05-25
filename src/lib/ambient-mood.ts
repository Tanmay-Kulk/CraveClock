export type AmbientMoodLabel = "Kickstart" | "Fuel Up" | "Unwind" | "Late Night";

export type TimeOfDayPeriod = "Morning" | "Afternoon" | "Evening" | "Night";

/**
 * Maps the current hour to a short ambient mood label for the hero clock.
 */
export function getAmbientMoodFromHour(hour: number): AmbientMoodLabel {
  if (hour >= 5 && hour < 12) {
    return "Kickstart";
  }

  if (hour >= 12 && hour < 17) {
    return "Fuel Up";
  }

  if (hour >= 17 && hour < 22) {
    return "Unwind";
  }

  return "Late Night";
}

export function getTimeOfDayPeriod(hour: number): TimeOfDayPeriod {
  if (hour >= 5 && hour < 12) {
    return "Morning";
  }

  if (hour >= 12 && hour < 17) {
    return "Afternoon";
  }

  if (hour >= 17 && hour < 22) {
    return "Evening";
  }

  return "Night";
}

export function formatClockTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}
