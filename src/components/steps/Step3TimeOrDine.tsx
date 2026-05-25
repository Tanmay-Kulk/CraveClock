"use client";

import { CraveForm } from "@/components/CraveForm";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { useGastronomyStore } from "@/hooks/use-gastronomy-store";
import type { FlaskRecommendation } from "@/lib/flask-api";
import type { RecipePayload } from "@/lib/schemas";
import { cn } from "@/lib/utils";

export function Step3TimeOrDine() {
  const mood = useGastronomyStore((state) => state.mood);
  const preparationLimit = useGastronomyStore((state) => state.preparationLimit);
  const updateField = useGastronomyStore((state) => state.updateField);
  const setStep = useGastronomyStore((state) => state.setStep);

  const sliderValue =
    typeof preparationLimit === "number" ? preparationLimit : 30;

  function handleRecommendationSuccess(
    _recommendation: FlaskRecommendation,
    recipe: RecipePayload,
  ) {
    updateField("generatedRecipe", recipe);
    updateField("error", null);
    if (typeof preparationLimit === "number") {
      updateField("preparationLimit", preparationLimit);
    } else {
      updateField("preparationLimit", recipe.recipe.prepTime);
    }
    setStep(4, 1);
  }

  function handleDineOut() {
    updateField("preparationLimit", "dine-out");
    updateField("generatedRecipe", null);
    updateField("error", null);
    setStep(5, 1);
  }

  return (
    <div className="grid gap-6">
      <Card className="border-0 bg-transparent shadow-none backdrop-blur-none hover:translate-y-0 hover:shadow-none">
        <CardHeader>
          <div className="flex items-center gap-2 text-brand-primary">
            <span className="crave-choice-emoji" role="img" aria-label="Home cooking">
              🍳
            </span>
            <p className="crave-label">Step 3 · Cook at home</p>
          </div>
          <CardTitle>How much time do you have?</CardTitle>
          <CardDescription>
            Set your prep window, then request an AI recommendation from the
            Flask backend.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-foreground">
                Preparation time
              </p>
              <p className="rounded-full bg-stone-100/90 px-4 py-1.5 text-sm font-bold text-brand-primary">
                {sliderValue} minutes
              </p>
            </div>
            <Slider
              value={[sliderValue]}
              min={10}
              max={120}
              step={5}
              aria-label="Preparation time in minutes"
              onValueChange={(value) => {
                updateField("preparationLimit", value[0] ?? 30);
              }}
            />
            <div className="flex justify-between text-xs font-semibold text-muted">
              <span>10 min</span>
              <span>120 min</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <CraveForm
        defaultCraving={mood}
        onSuccess={handleRecommendationSuccess}
      />

      <button
        type="button"
        onClick={handleDineOut}
        className={cn(
          "group crave-ui-card rounded-3xl bg-stone-50/90 p-8 text-left shadow-md backdrop-blur-md transition-all duration-500",
          "hover:shadow-lg",
        )}
      >
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-stone-100/90 text-foreground transition group-hover:bg-brand-primary group-hover:text-white">
            <span
              className="crave-choice-emoji"
              role="img"
              aria-label="Dining out"
            >
              🍽️
            </span>
          </div>
          <div className="space-y-1.5">
            <p className="text-lg font-bold text-foreground">
              Find a Place to Dine Out
            </p>
            <p className="text-sm font-medium leading-relaxed text-muted">
              Skip the kitchen — we&apos;ll find restaurants that match your
              mood and preferences nearby.
            </p>
          </div>
        </div>
      </button>
    </div>
  );
}
