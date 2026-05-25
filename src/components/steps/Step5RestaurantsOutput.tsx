"use client";

import { ExternalLink, Loader2, Star } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useGastronomyStore } from "@/hooks/use-gastronomy-store";
import { fetchFindStores, type FlaskStore } from "@/lib/flask-api";

export function Step5RestaurantsOutput() {
  const mood = useGastronomyStore((state) => state.mood);
  const dietaryPreference = useGastronomyStore(
    (state) => state.dietaryPreference,
  );
  const updateField = useGastronomyStore((state) => state.updateField);
  const goToReview = useGastronomyStore((state) => state.goToReview);
  const resetFlow = useGastronomyStore((state) => state.resetFlow);

  const [locationInput, setLocationInput] = useState("");
  const [restaurants, setRestaurants] = useState<FlaskStore[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(event: React.FormEvent) {
    event.preventDefault();

    const location = locationInput.trim();
    if (!location) {
      setError("Enter a city, state, or zip code to find restaurants.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { stores: results, message } = await fetchFindStores({
        location,
        ingredients: [],
        search_type: "restaurant",
        mood: `${dietaryPreference} ${mood}`.trim(),
      });

      setRestaurants(results);
      setHasSearched(true);
      if (results.length === 0 && message) {
        setError(message);
      }
      updateField("nearbyRestaurants", null);
    } catch (searchError) {
      setError(
        searchError instanceof Error
          ? searchError.message
          : "Unable to search for restaurants.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="border-0 bg-transparent shadow-none backdrop-blur-none hover:translate-y-0 hover:shadow-none">
        <CardHeader>
          <div className="flex items-center gap-2 text-brand-primary">
            <span className="crave-choice-emoji" role="img" aria-label="Dining out">
              🍽️
            </span>
            <p className="crave-label">Step 5 · Dine out</p>
          </div>
          <CardTitle>Find a place to eat</CardTitle>
          <CardDescription>
            Enter your location manually — we&apos;ll search restaurants that
            match your mood and dietary preferences.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleSearch} className="space-y-3">
            <label
              htmlFor="restaurant-location"
              className="text-sm font-medium text-foreground"
            >
              City, State or Zip Code
            </label>
            <input
              id="restaurant-location"
              type="text"
              value={locationInput}
              onChange={(event) => setLocationInput(event.target.value)}
              placeholder="e.g. Seattle, WA or 98101"
              className="crave-input h-11 w-full rounded-xl px-4 text-sm shadow-sm"
            />
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Searching restaurants...
                </>
              ) : (
                "Find restaurants"
              )}
            </Button>
          </form>

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </p>
          ) : null}

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted">
              <Loader2 className="h-5 w-5 animate-spin text-brand-primary" />
              Finding places near {locationInput || "your area"}...
            </div>
          ) : null}

          {hasSearched && !isLoading ? (
            restaurants.length === 0 ? (
              <p className="text-sm text-muted">
                No restaurants matched that location. Try a nearby city or a
                broader search area.
              </p>
            ) : (
              <div className="space-y-3">
                {restaurants.map((restaurant) => (
                  <div
                    key={restaurant.id}
                    className="crave-ui-card rounded-2xl bg-stone-50/90 p-5 shadow-md backdrop-blur-md transition hover:shadow-lg"
                  >
                    <p className="text-lg font-semibold text-foreground">
                      {restaurant.name}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {restaurant.address}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {restaurant.latitude.toFixed(4)},{" "}
                      {restaurant.longitude.toFixed(4)}
                    </p>
                    {restaurant.mapsUri ? (
                      <a
                        href={restaurant.mapsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex h-10 items-center justify-center gap-2 rounded-2xl bg-brand-primary px-4 text-sm font-medium text-white shadow-md transition hover:bg-brand-primary-hover"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Open in Maps
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>
            )
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              variant="cta"
              className="w-full sm:flex-1"
              onClick={goToReview}
              disabled={!hasSearched}
            >
              Finish &amp; review
            </Button>
            <Button
              variant="ghost"
              className="w-full sm:flex-1"
              onClick={resetFlow}
            >
              Start over
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
