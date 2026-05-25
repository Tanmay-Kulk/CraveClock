"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type DietaryPreference,
  useGastronomyStore,
} from "@/hooks/use-gastronomy-store";
import { cn } from "@/lib/utils";

const DIETARY_OPTIONS: {
  value: DietaryPreference;
  label: string;
  description: string;
  emoji: string;
  emojiLabel: string;
}[] = [
  {
    value: "vegan",
    label: "Vegan",
    description: "Wholly plant-based, no animal products.",
    emoji: "🌿",
    emojiLabel: "Plant-based",
  },
  {
    value: "vegetarian",
    label: "Vegetarian",
    description: "Meat-free with room for dairy and eggs.",
    emoji: "🌿",
    emojiLabel: "Vegetarian",
  },
  {
    value: "non-vegetarian",
    label: "Non-Vegetarian",
    description: "Open to meat, poultry, and seafood.",
    emoji: "🍖",
    emojiLabel: "Non-vegetarian",
  },
  {
    value: "any",
    label: "Any",
    description: "Surprise me — no restrictions today.",
    emoji: "✓",
    emojiLabel: "Any preference",
  },
];

export function Step2Dietary() {
  const dietaryPreference = useGastronomyStore(
    (state) => state.dietaryPreference,
  );
  const updateField = useGastronomyStore((state) => state.updateField);
  const setStep = useGastronomyStore((state) => state.setStep);

  function selectPreference(value: DietaryPreference) {
    updateField("dietaryPreference", value);
    setStep(3, 1);
  }

  return (
    <Card className="border-0 bg-transparent shadow-none backdrop-blur-none hover:translate-y-0 hover:shadow-none">
      <CardHeader>
        <p className="crave-label">Step 2 · Dietary</p>
        <CardTitle>How should we tailor your dish?</CardTitle>
        <CardDescription>
          Pick one option — icons and labels describe each choice. We&apos;ll
          move you forward automatically.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="grid gap-5 sm:grid-cols-2">
          {DIETARY_OPTIONS.map((option) => {
            const isSelected = dietaryPreference === option.value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => selectPreference(option.value)}
                className={cn(
                  "group flex flex-col items-start gap-4 rounded-2xl border-0 p-6 text-left transition-all duration-300",
                  isSelected
                    ? "bg-stone-100/90 shadow-md ring-2 ring-brand-primary/30 backdrop-blur-sm"
                    : "bg-stone-50/80 shadow-sm hover:bg-stone-100/90 hover:shadow-md backdrop-blur-sm",
                )}
              >
                <div
                  className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-xl transition-colors",
                    isSelected
                      ? "bg-brand-primary text-white"
                      : "bg-stone-200/90 text-foreground group-hover:bg-stone-300",
                  )}
                >
                  <span
                    className="crave-choice-emoji"
                    role="img"
                    aria-label={option.emojiLabel}
                  >
                    {option.emoji}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <p className="font-bold text-foreground">{option.label}</p>
                  <p className="text-sm font-medium leading-relaxed text-muted">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
