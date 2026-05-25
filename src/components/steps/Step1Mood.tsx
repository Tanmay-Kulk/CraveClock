"use client";

import { Clock3, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useGastronomyStore } from "@/hooks/use-gastronomy-store";
import {
  classifyMoodByHour,
  getImplicitMoodGreeting,
  type TimeBasedMood,
} from "@/lib/gastronomy-utils";
import { cn } from "@/lib/utils";

const MOOD_QUICK_PICKS = [
  { value: "something spicy and bold", emoji: "🔥", label: "Spicy" },
] as const;

function MoodSkeleton() {
  return (
    <Card className="border-0 bg-transparent shadow-none backdrop-blur-none hover:translate-y-0 hover:shadow-none">
      <CardHeader className="space-y-3">
        <div className="h-3 w-24 animate-pulse rounded-md bg-stone-200/80" />
        <div className="h-7 w-3/4 animate-pulse rounded-md bg-stone-200/80" />
        <div className="h-4 w-full animate-pulse rounded-md bg-stone-200/80" />
      </CardHeader>
      <CardContent>
        <div className="h-12 w-full animate-pulse rounded-xl bg-stone-200/80" />
      </CardContent>
    </Card>
  );
}

export function Step1Mood() {
  const mood = useGastronomyStore((state) => state.mood);
  const isImplicitMood = useGastronomyStore((state) => state.isImplicitMood);
  const updateField = useGastronomyStore((state) => state.updateField);

  const [isMounted, setIsMounted] = useState(false);
  const [implicitMood, setImplicitMood] = useState<TimeBasedMood | null>(null);
  const [hasInitialized, setHasInitialized] = useState(false);

  useEffect(() => {
    setIsMounted(true);

    const hour = new Date().getHours();
    const detectedMood = classifyMoodByHour(hour);
    setImplicitMood(detectedMood);

    if (!hasInitialized) {
      if (!mood) {
        updateField("mood", detectedMood);
        updateField("isImplicitMood", true);
      }
      setHasInitialized(true);
    }
  }, [hasInitialized, mood, updateField]);

  if (!isMounted) {
    return <MoodSkeleton />;
  }

  const greeting = implicitMood ? getImplicitMoodGreeting(implicitMood) : "";

  return (
    <Card className="border-0 bg-transparent shadow-none backdrop-blur-none hover:translate-y-0 hover:shadow-none">
      <CardHeader>
        <div className="flex items-center gap-2 text-brand-primary">
          <Sparkles className="h-4 w-4" aria-hidden />
          <p className="crave-label">Step 1 · Mood</p>
        </div>
        <CardTitle>What are you craving?</CardTitle>
        <CardDescription>{greeting}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {isImplicitMood && implicitMood ? (
          <div className="flex items-start gap-3 rounded-2xl bg-stone-100/90 px-5 py-4 shadow-sm backdrop-blur-sm">
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" />
            <p className="text-sm font-medium leading-relaxed text-muted">
              Based on your local time, we&apos;re suggesting{" "}
              <span className="font-bold text-foreground">{implicitMood}</span>
              . Feel free to refine it below.
            </p>
          </div>
        ) : null}

        <div className="space-y-3">
          <label
            htmlFor="mood-input"
            className="text-sm font-bold text-foreground"
          >
            Describe how you&apos;re feeling
          </label>
          <input
            id="mood-input"
            type="text"
            value={mood}
            placeholder="e.g. cozy, spicy, something light..."
            onChange={(event) => {
              const value = event.target.value;
              updateField("mood", value);
              updateField(
                "isImplicitMood",
                implicitMood !== null && value.trim() === implicitMood,
              );
            }}
            className="crave-input h-12 w-full rounded-2xl px-4 text-sm shadow-sm"
          />
          <p className="text-xs font-medium text-muted">
            Plain English is perfect — or pick a quick mood below.
          </p>
          <div className="flex flex-wrap gap-2">
            {MOOD_QUICK_PICKS.map((pick) => {
              const isActive = mood.trim() === pick.value;

              return (
                <button
                  key={pick.label}
                  type="button"
                  onClick={() => {
                    updateField("mood", pick.value);
                    updateField("isImplicitMood", false);
                  }}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition",
                    isActive
                      ? "bg-brand-accent text-white shadow-md"
                      : "bg-stone-100/90 text-foreground shadow-sm hover:bg-stone-200/90",
                  )}
                >
                  <span role="img" aria-label={pick.label}>
                    {pick.emoji}
                  </span>
                  {pick.label}
                </button>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
