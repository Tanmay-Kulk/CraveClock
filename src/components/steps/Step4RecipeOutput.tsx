"use client";

import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Gauge,
  Loader2,
  MapPin,
  ShoppingBag,
} from "lucide-react";
import { useMemo, useState } from "react";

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
import { cn } from "@/lib/utils";

const DIFFICULTY_STYLES = {
  easy: "bg-stone-100 text-brand-primary",
  medium: "bg-stone-100 text-brand-accent",
  hard: "bg-stone-200 text-foreground",
} as const;

export function Step4RecipeOutput() {
  const generatedRecipe = useGastronomyStore((state) => state.generatedRecipe);
  const cacheAcceptedDish = useGastronomyStore((state) => state.cacheAcceptedDish);
  const goToReview = useGastronomyStore((state) => state.goToReview);

  const [checkedIngredients, setCheckedIngredients] = useState<
    Record<number, boolean>
  >({});
  const [showLocationForm, setShowLocationForm] = useState(false);
  const [locationInput, setLocationInput] = useState("");
  const [stores, setStores] = useState<FlaskStore[]>([]);
  const [showSplitView, setShowSplitView] = useState(false);
  const [isSearchingStores, setIsSearchingStores] = useState(false);
  const [storesError, setStoresError] = useState<string | null>(null);

  const ingredientNames = useMemo(() => {
    if (!generatedRecipe) {
      return [];
    }

    return generatedRecipe.recipe.ingredients.map((item) => item.name);
  }, [generatedRecipe]);

  if (!generatedRecipe) {
    return (
      <Card className="border-0 bg-transparent shadow-none backdrop-blur-none hover:translate-y-0 hover:shadow-none">
        <CardContent className="py-10 text-center">
          <p className="text-sm text-muted">
            No recipe yet. Go back and generate one first.
          </p>
        </CardContent>
      </Card>
    );
  }

  const { recipe } = generatedRecipe;

  function handleFindIngredientsClick() {
    setShowLocationForm(true);
    setShowSplitView(false);
    setStoresError(null);
  }

  async function handleLocationSubmit(event: React.FormEvent) {
    event.preventDefault();

    const location = locationInput.trim();
    if (!location) {
      setStoresError("Enter a city, state, or zip code to search for stores.");
      return;
    }

    if (ingredientNames.length === 0) {
      setStoresError("No ingredients available for this recommendation.");
      return;
    }

    setIsSearchingStores(true);
    setStoresError(null);

    try {
      const { stores: results, message } = await fetchFindStores({
        location,
        ingredients: ingredientNames,
        search_type: "grocery",
      });

      setStores(results);
      setShowSplitView(true);
      if (results.length === 0 && message) {
        setStoresError(message);
      }
    } catch (searchError) {
      setShowSplitView(false);
      setStoresError(
        searchError instanceof Error
          ? searchError.message
          : "Unable to search for stores. Check your location and try again.",
      );
    } finally {
      setIsSearchingStores(false);
    }
  }

  function handleAcceptMeal() {
    cacheAcceptedDish(recipe.name);
    goToReview();
  }

  function toggleIngredient(index: number) {
    setCheckedIngredients((current) => ({
      ...current,
      [index]: !current[index],
    }));
  }

  return (
    <div className="space-y-4">
      <Card className="border-0 bg-transparent shadow-none backdrop-blur-none hover:translate-y-0 hover:shadow-none">
        <CardHeader>
          <p className="crave-label">Step 4 · Your recipe</p>
          <CardTitle className="text-2xl">{recipe.name}</CardTitle>
          <CardDescription className="text-base leading-relaxed">
            {recipe.description}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="flex flex-wrap gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-muted">
              <Clock className="h-3.5 w-3.5" />
              {recipe.prepTime} min
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium capitalize",
                DIFFICULTY_STYLES[recipe.difficulty],
              )}
            >
              <Gauge className="h-3.5 w-3.5" />
              {recipe.difficulty}
            </span>
          </div>

          {!showSplitView ? (
            <>
              <section className="space-y-3">
                <h4 className="text-sm font-semibold text-foreground">
                  Ingredients
                </h4>
                <ul className="space-y-2">
                  {recipe.ingredients.map((ingredient, index) => (
                    <li key={`${ingredient.name}-${index}`}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-stone-50 px-4 py-3 shadow-sm transition hover:shadow-md">
                        <input
                          type="checkbox"
                          checked={Boolean(checkedIngredients[index])}
                          onChange={() => toggleIngredient(index)}
                          className="mt-0.5 h-4 w-4 rounded border-stone-300 text-brand-primary focus:ring-brand-primary"
                        />
                        <span className="text-sm text-foreground">
                          <span className="font-medium text-foreground">
                            {ingredient.name}
                          </span>
                          {ingredient.quantity ? (
                            <span className="text-muted">
                              {" "}
                              — {ingredient.quantity}
                            </span>
                          ) : null}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-3">
                <h4 className="text-sm font-semibold text-foreground">
                  Instructions
                </h4>
                <ol className="space-y-3">
                  {recipe.instructions.map((step, index) => (
                    <li
                      key={`${index}-${step.slice(0, 12)}`}
                      className="flex gap-3 rounded-xl bg-stone-50 px-4 py-3 shadow-sm"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-primary text-xs font-semibold text-white">
                        {index + 1}
                      </span>
                      <p className="text-sm leading-relaxed text-foreground">
                        {step}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
            </>
          ) : null}

          {showLocationForm && !showSplitView ? (
            <form
              onSubmit={handleLocationSubmit}
              className="crave-ui-card space-y-3 rounded-2xl bg-stone-50/90 p-5 shadow-md backdrop-blur-md"
            >
              <label
                htmlFor="store-location"
                className="flex items-center gap-2 text-sm font-medium text-foreground"
              >
                <MapPin className="h-4 w-4 text-brand-primary" />
                City, State or Zip Code
              </label>
              <input
                id="store-location"
                type="text"
                value={locationInput}
                onChange={(event) => setLocationInput(event.target.value)}
                placeholder="e.g. Austin, TX or 78701"
                className="crave-input h-11 w-full rounded-xl px-4 text-sm shadow-sm"
              />
              <Button type="submit" className="w-full" disabled={isSearchingStores}>
                {isSearchingStores ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Searching stores...
                  </>
                ) : (
                  "Search nearby stores"
                )}
              </Button>
            </form>
          ) : null}

          {showSplitView ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="crave-ui-card rounded-2xl bg-stone-50/90 p-5 shadow-md backdrop-blur-md">
                <h4 className="mb-3 text-sm font-semibold text-foreground">
                  Shopping list
                </h4>
                <ul className="space-y-2">
                  {ingredientNames.map((ingredient, index) => (
                    <li
                      key={`split-${ingredient}-${index}`}
                      className="rounded-xl bg-stone-100 px-3 py-2 text-sm text-foreground"
                    >
                      {ingredient}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="crave-ui-card rounded-2xl bg-stone-50/90 p-5 shadow-md backdrop-blur-md">
                <h4 className="mb-3 text-sm font-semibold text-foreground">
                  Nearby stores
                </h4>
                {stores.length === 0 ? (
                  <p className="text-sm text-muted">
                    No stores found for this location.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {stores.map((store) => (
                      <li
                        key={store.id}
                        className="rounded-xl bg-stone-50 p-3 shadow-sm transition hover:shadow-md"
                      >
                        <p className="font-medium text-foreground">{store.name}</p>
                        <p className="mt-1 text-sm text-muted">
                          {store.address}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {store.latitude.toFixed(4)}, {store.longitude.toFixed(4)}
                        </p>
                        {store.mapsUri ? (
                          <a
                            href={store.mapsUri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand-primary hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Open in Maps
                          </a>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          ) : null}

          {storesError ? (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {storesError}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row">
            {!showSplitView ? (
              <Button
                variant="outline"
                className="w-full sm:flex-1"
                onClick={handleFindIngredientsClick}
                disabled={isSearchingStores || ingredientNames.length === 0}
              >
                <ShoppingBag className="h-4 w-4" />
                Find Ingredients Nearby
              </Button>
            ) : null}
            <Button variant="cta" className="w-full sm:flex-1" onClick={handleAcceptMeal}>
              <CheckCircle2 className="h-4 w-4" />
              Accept Meal
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
