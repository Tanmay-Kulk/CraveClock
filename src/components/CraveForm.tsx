"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { notifyCreditsUpdated, useCredits } from "@/hooks/use-credits";
import {
  fetchRecommendation,
  type FlaskRecommendation,
} from "@/lib/flask-api";
import type { RecipePayload } from "@/lib/schemas";

interface CraveFormProps {
  defaultCraving?: string;
  onSuccess?: (result: FlaskRecommendation, recipe: RecipePayload) => void;
}

function mapToRecipePayload(result: FlaskRecommendation): RecipePayload {
  return {
    recipe: {
      name: result.recommended_meal,
      description: result.rationale,
      prepTime: result.prep_time_minutes,
      difficulty: "medium",
      ingredients: result.ingredients.map((name) => ({
        name,
        quantity: null,
      })),
      instructions: [
        "Review the chef's rationale and gather ingredients that match your craving.",
        "Prepare the dish within the estimated prep time window.",
      ],
      storeSearchQuery: "grocery store",
    },
  };
}

export function CraveForm({ defaultCraving = "", onSuccess }: CraveFormProps) {
  const { status, isLoading: creditsLoading, hasCredits, consume } = useCredits();
  const [userCravings, setUserCravings] = useState(defaultCraving);
  const [energyLevel, setEnergyLevel] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FlaskRecommendation | null>(null);

  useEffect(() => {
    setUserCravings(defaultCraving);
  }, [defaultCraving]);

  const isOutOfCredits = !creditsLoading && !hasCredits;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const trimmed = userCravings.trim();
    if (!trimmed) {
      setError("Please describe what you are craving before submitting.");
      return;
    }

    if (isOutOfCredits) {
      setError("Daily limit reached. Come back tomorrow!");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const recommendation = await fetchRecommendation(trimmed, energyLevel);
      await consume();
      notifyCreditsUpdated();

      setResult(recommendation);

      const recipe = mapToRecipePayload(recommendation);
      onSuccess?.(recommendation, recipe);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong while fetching your recommendation.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-0 bg-transparent shadow-none backdrop-blur-none hover:translate-y-0 hover:shadow-none">
      <CardHeader>
        <div className="flex items-center gap-2 text-brand-primary">
          <span className="crave-choice-emoji" role="img" aria-label="Home cooking">
            🍳
          </span>
          <p className="crave-label">AI Recommendation</p>
        </div>
        <CardTitle>What should we make for you?</CardTitle>
        <CardDescription>
          Your craving is sent to the Flask backend, categorized, and passed to
          Gemini for a personalized meal idea.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label
              htmlFor="user-cravings"
              className="text-sm font-medium text-foreground"
            >
              Your craving
            </label>
            <textarea
              id="user-cravings"
              value={userCravings}
              onChange={(event) => setUserCravings(event.target.value)}
              rows={3}
              disabled={isOutOfCredits || loading}
              placeholder="e.g. salty fried snack after a long day..."
              className="crave-input w-full resize-none rounded-2xl px-4 py-3 text-sm shadow-sm disabled:opacity-60"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label
                htmlFor="energy-level"
                className="text-sm font-medium text-foreground"
              >
                Energy level
              </label>
              <span className="rounded-full bg-stone-100 px-3 py-1 text-sm font-semibold text-brand-primary">
                {energyLevel} / 10
              </span>
            </div>
            <Slider
              value={[energyLevel]}
              min={1}
              max={10}
              step={1}
              aria-label="Energy level"
              disabled={isOutOfCredits || loading}
              onValueChange={(value) => setEnergyLevel(value[0] ?? 5)}
            />
            <div className="flex justify-between text-xs text-muted">
              <span>Low energy</span>
              <span>High energy</span>
            </div>
          </div>

          {isOutOfCredits ? (
            <p
              role="status"
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
            >
              Daily limit reached. Come back tomorrow!
              {status ? (
                <span className="mt-1 block text-xs text-amber-700">
                  {status.used}/{status.limit} credits used today.
                </span>
              ) : null}
            </p>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="cta"
            className="w-full"
            disabled={loading || creditsLoading || isOutOfCredits}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Gemini is thinking...
              </>
            ) : (
              "Get AI Recommendation"
            )}
          </Button>
        </form>

        {result ? (
          <div className="mt-6 space-y-3 rounded-3xl bg-stone-100 p-6 shadow-sm">
            <p className="crave-label tracking-[0.18em]">
              Chef&apos;s pick
            </p>
            <h3 className="text-xl font-semibold text-foreground">
              {result.recommended_meal}
            </h3>
            <p className="text-sm leading-relaxed text-muted">
              {result.rationale}
            </p>
            <div className="flex flex-wrap gap-2 text-xs font-medium text-muted">
              <span className="rounded-full bg-white px-3 py-1">
                {result.prep_time_minutes} min prep
              </span>
              <span className="rounded-full bg-white px-3 py-1">
                {result.categories}
              </span>
              {result.energy_level ? (
                <span className="rounded-full bg-white px-3 py-1">
                  Energy {result.energy_level}/10
                </span>
              ) : null}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
