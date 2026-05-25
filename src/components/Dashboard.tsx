"use client";

import { ExternalLink, Loader2, MapPin, ShoppingBag } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { CraveForm } from "@/components/CraveForm";
import { FeedbackSection } from "@/components/FeedbackSection";
import { HeroSection } from "@/components/HeroSection";
import { UsageTracker } from "@/components/UsageTracker";
import { Button } from "@/components/ui/button";
import { notifyCreditsUpdated, useCredits } from "@/hooks/use-credits";
import { useAmbientClock } from "@/hooks/use-ambient-clock";
import { getCraveClockUserId } from "@/lib/craveclock-client";
import {
  fetchFindStores,
  type FlaskRecommendation,
  type FlaskStore,
} from "@/lib/flask-api";
import type { RecipePayload } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const DashboardUserContext = createContext<string>("");

function useDashboardUserId(): string {
  return useContext(DashboardUserContext);
}

interface UserScopedProps {
  userId: string;
  children: ReactNode;
  className?: string;
}

function UserScoped({ userId, children, className }: UserScopedProps) {
  return (
    <div data-user-id={userId} className={className}>
      {children}
    </div>
  );
}

function DashboardAmbientClock() {
  const { timeLabel, mood, period } = useAmbientClock();

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 flex flex-col items-center justify-center overflow-hidden"
    >
      <time
        dateTime={timeLabel}
        className={cn(
          "font-sans font-bold tabular-nums tracking-tighter text-gray-400/10",
          "text-[clamp(4rem,28vw,12rem)] leading-none",
        )}
      >
        {timeLabel}
      </time>
      <p className="mt-2 text-[clamp(0.65rem,2.5vw,0.875rem)] font-medium uppercase tracking-[0.35em] text-gray-400/10">
        {period} · {mood}
      </p>
    </div>
  );
}

interface UsageTrackerSlotProps {
  userId: string;
  onCreditsRefresh?: () => void;
}

function UsageTrackerSlot({ userId }: UsageTrackerSlotProps) {
  return (
    <UserScoped
      userId={userId}
      className="rounded-2xl border border-gray-200/80 bg-white/90 px-4 py-3 shadow-sm backdrop-blur-sm"
    >
      <UsageTracker variant="inline" />
    </UserScoped>
  );
}

interface CraveFormSlotProps {
  userId: string;
  disabled: boolean;
  onSuccess: (result: FlaskRecommendation, recipe: RecipePayload) => void;
}

function CraveFormSlot({ userId, disabled, onSuccess }: CraveFormSlotProps) {
  return (
    <UserScoped
      userId={userId}
      className={cn(
        "w-full max-w-2xl rounded-2xl shadow-sm transition",
        disabled && "pointer-events-none opacity-50",
      )}
    >
      <CraveForm onSuccess={onSuccess} />
    </UserScoped>
  );
}

interface FeedbackSlotProps {
  userId: string;
  onComplete: () => void;
}

function FeedbackSlot({ userId, onComplete }: FeedbackSlotProps) {
  return (
    <UserScoped userId={userId} className="w-full">
      <FeedbackSection onComplete={onComplete} />
    </UserScoped>
  );
}

interface SplitScreenProps {
  userId: string;
  recipe: RecipePayload;
  onAcceptMeal: () => void;
}

function SplitScreen({ userId, recipe, onAcceptMeal }: SplitScreenProps) {
  const [locationInput, setLocationInput] = useState("");
  const [stores, setStores] = useState<FlaskStore[]>([]);
  const [showStores, setShowStores] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ingredientNames = useMemo(
    () => recipe.recipe.ingredients.map((item) => item.name),
    [recipe.recipe.ingredients],
  );

  async function handleSearchStores(event: React.FormEvent) {
    event.preventDefault();

    const location = locationInput.trim();
    if (!location) {
      setError("Enter a city, state, or zip code to search for stores.");
      return;
    }

    if (ingredientNames.length === 0) {
      setError("No ingredients available for this recommendation.");
      return;
    }

    setIsSearching(true);
    setError(null);

    try {
      const { stores: results } = await fetchFindStores({
        location,
        ingredients: ingredientNames,
        search_type: "grocery",
      });
      setStores(results);
      setShowStores(true);
    } catch (searchError) {
      setShowStores(false);
      setError(
        searchError instanceof Error
          ? searchError.message
          : "Unable to search for stores.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  return (
    <UserScoped
      userId={userId}
      className="w-full space-y-6 rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="space-y-2 text-center sm:text-left">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#7fa683]">
          Ingredient sourcing
        </p>
        <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
          {recipe.recipe.name}
        </h2>
        <p className="text-sm leading-relaxed text-gray-500">
          {recipe.recipe.description}
        </p>
      </div>

      <form
        onSubmit={handleSearchStores}
        className="space-y-3 rounded-2xl bg-gray-50 p-4"
      >
        <label
          htmlFor="dashboard-store-location"
          className="flex items-center gap-2 text-sm font-medium text-gray-700"
        >
          <MapPin className="h-4 w-4 text-[#7fa683]" />
          City, State or Zip Code
        </label>
        <input
          id="dashboard-store-location"
          type="text"
          value={locationInput}
          onChange={(event) => setLocationInput(event.target.value)}
          placeholder="e.g. Austin, TX or 78701"
          className="h-11 w-full rounded-2xl border border-gray-200 bg-white px-4 text-sm text-gray-800 outline-none transition focus:border-[#b8d4bc] focus:ring-2 focus:ring-[#b8d4bc]/30"
        />
        <Button type="submit" className="w-full" disabled={isSearching}>
          {isSearching ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Searching stores...
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" />
              Find ingredients nearby
            </>
          )}
        </Button>
      </form>

      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      ) : null}

      {showStores ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-gray-200 bg-gray-50/50 p-5">
            <h3 className="mb-3 text-sm font-semibold text-gray-800">
              Ingredients
            </h3>
            <ul className="space-y-2">
              {ingredientNames.map((ingredient, index) => (
                <li
                  key={`${ingredient}-${index}`}
                  className="rounded-2xl bg-white px-3 py-2 text-sm text-gray-700 shadow-sm"
                >
                  {ingredient}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-gray-50/50 p-5">
            <h3 className="mb-3 text-sm font-semibold text-gray-800">
              Nearby stores
            </h3>
            {stores.length === 0 ? (
              <p className="text-sm text-gray-500">
                No stores found for that location.
              </p>
            ) : (
              <ul className="space-y-3">
                {stores.map((store) => (
                  <li
                    key={store.id}
                    className="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm"
                  >
                    <p className="font-medium text-gray-800">{store.name}</p>
                    <p className="mt-1 text-sm text-gray-500">{store.address}</p>
                    {store.mapsUri ? (
                      <a
                        href={store.mapsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#5f8f64] hover:underline"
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

      <Button className="w-full" onClick={onAcceptMeal}>
        Accept meal &amp; leave feedback
      </Button>
    </UserScoped>
  );
}

export function Dashboard() {
  const [userId, setUserId] = useState("");
  const [recipe, setRecipe] = useState<RecipePayload | null>(null);
  const [recommendation, setRecommendation] = useState<FlaskRecommendation | null>(
    null,
  );
  const [mealAccepted, setMealAccepted] = useState(false);

  const { status, isLoading: creditsLoading, hasCredits, refresh } = useCredits();

  useEffect(() => {
    setUserId(getCraveClockUserId());
  }, []);

  const isOutOfCredits = !creditsLoading && !hasCredits;

  const handleRecommendationSuccess = useCallback(
    (result: FlaskRecommendation, payload: RecipePayload) => {
      setRecommendation(result);
      setRecipe(payload);
      setMealAccepted(false);
      notifyCreditsUpdated();
      void refresh();
    },
    [refresh],
  );

  const handleAcceptMeal = useCallback(() => {
    setMealAccepted(true);
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  }, []);

  const handleFeedbackComplete = useCallback(() => {
    setRecommendation(null);
    setRecipe(null);
    setMealAccepted(false);
    notifyCreditsUpdated();
    void refresh();
  }, [refresh]);

  if (!userId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 text-sm text-gray-500">
        Preparing your session...
      </div>
    );
  }

  return (
    <DashboardUserContext.Provider value={userId}>
      <div className="relative min-h-screen overflow-x-hidden bg-gray-50 font-sans text-gray-900">
        <DashboardAmbientClock />

        <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4 pb-16 sm:px-6">
          <header className="flex items-start justify-end py-6">
            <UsageTrackerSlot userId={userId} onCreditsRefresh={refresh} />
          </header>

          <HeroSection className="py-8 sm:py-10 md:py-12" />

          <section className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6">
            {isOutOfCredits ? (
              <div
                role="status"
                className="w-full rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-center text-sm text-amber-800 shadow-sm"
              >
                Daily limit reached. Come back tomorrow!
                {status ? (
                  <span className="mt-1 block text-xs text-amber-700">
                    {status.used}/{status.limit} credits used today.
                  </span>
                ) : null}
              </div>
            ) : null}

            <CraveFormSlot
              userId={userId}
              disabled={isOutOfCredits}
              onSuccess={handleRecommendationSuccess}
            />
          </section>

          {recommendation && recipe && !mealAccepted ? (
            <section className="mt-10 w-full">
              <SplitScreen
                userId={userId}
                recipe={recipe}
                onAcceptMeal={handleAcceptMeal}
              />
            </section>
          ) : null}

          {mealAccepted ? (
            <section className="mt-12 w-full">
              <FeedbackSlot userId={userId} onComplete={handleFeedbackComplete} />
            </section>
          ) : null}
        </div>
      </div>
    </DashboardUserContext.Provider>
  );
}

export { useDashboardUserId };
