"use client";

import { useEffect, useState } from "react";

import {
  formatClockTime,
  getAmbientMoodFromHour,
  getTimeOfDayPeriod,
  type AmbientMoodLabel,
  type TimeOfDayPeriod,
} from "@/lib/ambient-mood";

export interface AmbientClockState {
  timeLabel: string;
  mood: AmbientMoodLabel;
  period: TimeOfDayPeriod;
}

function readClockState(date: Date): AmbientClockState {
  const hour = date.getHours();
  const minute = date.getMinutes();

  return {
    timeLabel: formatClockTime(hour, minute),
    mood: getAmbientMoodFromHour(hour),
    period: getTimeOfDayPeriod(hour),
  };
}

export function useAmbientClock(): AmbientClockState {
  const [clock, setClock] = useState<AmbientClockState>(() =>
    readClockState(new Date()),
  );

  useEffect(() => {
    function syncClock() {
      setClock(readClockState(new Date()));
    }

    syncClock();
    const intervalId = window.setInterval(syncClock, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  return clock;
}
