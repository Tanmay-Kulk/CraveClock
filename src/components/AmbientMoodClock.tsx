"use client";

import { useLiveClock } from "@/hooks/use-live-clock";
import { cn } from "@/lib/utils";

interface AmbientMoodClockProps {
  className?: string;
}

const TICK_INDICES = Array.from({ length: 12 }, (_, index) => index);

export function AmbientMoodClock({ className }: AmbientMoodClockProps) {
  const { handAngles } = useLiveClock();

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden",
        className,
      )}
    >
      <div className="crave-analog-clock-wrap text-stone-400">
        <svg
          viewBox="0 0 200 200"
          className="crave-analog-clock-svg"
          role="img"
          aria-label="Live analog clock"
        >
          <circle
            cx="100"
            cy="100"
            r="92"
            className="crave-clock-face"
            fill="none"
          />

          {TICK_INDICES.map((tick) => (
            <line
              key={tick}
              x1="100"
              y1="14"
              x2="100"
              y2={tick % 3 === 0 ? "22" : "18"}
              className="crave-clock-tick"
              transform={`rotate(${tick * 30} 100 100)`}
            />
          ))}

          <g transform={`rotate(${handAngles.hour} 100 100)`}>
            <line
              x1="100"
              y1="100"
              x2="100"
              y2="58"
              className="crave-clock-hand-hour"
            />
          </g>

          <g transform={`rotate(${handAngles.minute} 100 100)`}>
            <line
              x1="100"
              y1="100"
              x2="100"
              y2="42"
              className="crave-clock-hand-minute"
            />
          </g>

          <g
            className="text-red-600"
            transform={`rotate(${handAngles.second} 100 100)`}
          >
            <line
              x1="100"
              y1="108"
              x2="100"
              y2="34"
              className="crave-clock-hand-second"
            />
          </g>

          <circle cx="100" cy="100" r="5" className="crave-clock-hub" />
        </svg>
      </div>
    </div>
  );
}
