"use client";

import { useEffect, useState } from "react";

import {
  formatClockTime,
  getAmbientMoodFromHour,
  getTimeOfDayPeriod,
  type AmbientMoodLabel,
  type TimeOfDayPeriod,
} from "@/lib/ambient-mood";

export interface LiveClockHandAngles {
  hour: number;
  minute: number;
  second: number;
}

export interface LiveClockState {
  timeLabel: string;
  timeWithSeconds: string;
  mood: AmbientMoodLabel;
  period: TimeOfDayPeriod;
  handAngles: LiveClockHandAngles;
}

function readLiveClockState(date: Date): LiveClockState {
  const hour = date.getHours();
  const minute = date.getMinutes();
  const second = date.getSeconds();

  const hourAngle = ((hour % 12) + minute / 60 + second / 3600) * 30;
  const minuteAngle = (minute + second / 60) * 6;
  const secondAngle = second * 6;

  return {
    timeLabel: formatClockTime(hour, minute),
    timeWithSeconds: `${formatClockTime(hour, minute)}:${String(second).padStart(2, "0")}`,
    mood: getAmbientMoodFromHour(hour),
    period: getTimeOfDayPeriod(hour),
    handAngles: {
      hour: hourAngle,
      minute: minuteAngle,
      second: secondAngle,
    },
  };
}

export function useLiveClock(): LiveClockState {
  const [clock, setClock] = useState<LiveClockState>(() =>
    readLiveClockState(new Date()),
  );

  useEffect(() => {
    function syncClock() {
      setClock(readLiveClockState(new Date()));
    }

    syncClock();
    const intervalId = window.setInterval(syncClock, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  return clock;
}
