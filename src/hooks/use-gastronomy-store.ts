"use client";

import { create } from "zustand";

import type { RecipePayload } from "@/lib/schemas";

const EXCLUDED_DISHES_STORAGE_KEY = "craveclock-excluded-dishes";

export interface RestaurantPlace {
  id: string;
  displayName: { text: string; languageCode: string };
  formattedAddress: string;
  rating?: number;
  googleMapsUri: string;
  location: { latitude: number; longitude: number };
}

export type DietaryPreference =
  | "vegan"
  | "vegetarian"
  | "non-vegetarian"
  | "any";

export interface GastronomyState {
  currentStep: number;
  direction: number;
  mood: string;
  isImplicitMood: boolean;
  dietaryPreference: DietaryPreference;
  preparationLimit: number | "dine-out";
  generatedRecipe: RecipePayload | null;
  nearbyRestaurants: RestaurantPlace | null;
  nearbyStores: RestaurantPlace | null;
  excludedDishes: string;
  isLoading: boolean;
  error: string | null;
}

interface GastronomyActions {
  setStep: (step: number, direction: number) => void;
  goToReview: () => void;
  updateField: <K extends keyof GastronomyState>(
    field: K,
    value: GastronomyState[K],
  ) => void;
  cacheAcceptedDish: (dishName: string) => void;
  loadCache: () => void;
  resetFlow: () => void;
}

type GastronomyStore = GastronomyState & GastronomyActions;

const FLOW_DEFAULTS: GastronomyState = {
  currentStep: 1,
  direction: 0,
  mood: "",
  isImplicitMood: false,
  dietaryPreference: "any",
  preparationLimit: 30,
  generatedRecipe: null,
  nearbyRestaurants: null,
  nearbyStores: null,
  excludedDishes: "[]",
  isLoading: false,
  error: null,
};

function parseExcludedDishes(serialized: string): string[] {
  if (!serialized) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(serialized);
    if (
      Array.isArray(parsed) &&
      parsed.every((entry) => typeof entry === "string")
    ) {
      return parsed.map((name) => name.toLowerCase());
    }
  } catch {
    return [];
  }

  return [];
}

function serializeExcludedDishes(dishes: string[]): string {
  return JSON.stringify(dishes.map((name) => name.toLowerCase()));
}

function readExcludedDishesFromStorage(): string[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(EXCLUDED_DISHES_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (
      Array.isArray(parsed) &&
      parsed.every((entry) => typeof entry === "string")
    ) {
      return parsed.map((name) => name.toLowerCase());
    }
  } catch {
    return [];
  }

  return [];
}

function writeExcludedDishesToStorage(dishes: string[]): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(
      EXCLUDED_DISHES_STORAGE_KEY,
      JSON.stringify(dishes.map((name) => name.toLowerCase())),
    );
  } catch {
    // Ignore quota or privacy-mode storage failures.
  }
}

export const useGastronomyStore = create<GastronomyStore>((set, get) => ({
  ...FLOW_DEFAULTS,

  setStep: (step, direction) => {
    set({ currentStep: step, direction });
  },

  goToReview: () => {
    set({ currentStep: 6, direction: 1 });
  },

  updateField: (field, value) => {
    set({ [field]: value } as Pick<GastronomyState, typeof field>);
  },

  cacheAcceptedDish: (dishName) => {
    const normalized = dishName.trim().toLowerCase();
    if (!normalized) {
      return;
    }

    const dishes = parseExcludedDishes(get().excludedDishes);
    if (dishes.includes(normalized)) {
      return;
    }

    const updatedDishes = [...dishes, normalized];
    writeExcludedDishesToStorage(updatedDishes);
    set({ excludedDishes: serializeExcludedDishes(updatedDishes) });
  },

  loadCache: () => {
    const dishes = readExcludedDishesFromStorage();
    set({ excludedDishes: serializeExcludedDishes(dishes) });
  },

  resetFlow: () => {
    set((state) => ({
      ...FLOW_DEFAULTS,
      excludedDishes: state.excludedDishes,
    }));
  },
}));
