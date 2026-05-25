import { google } from "@ai-sdk/google";
import { generateObject, NoObjectGeneratedError } from "ai";
import { NextResponse } from "next/server";

import { RecipeSchema } from "@/lib/schemas";

type DietaryPreference =
  | "vegan"
  | "vegetarian"
  | "non-vegetarian"
  | "any";

interface DecideDishRequestBody {
  mood?: unknown;
  dietaryPreference?: unknown;
  preparationLimit?: unknown;
  excludedDishes?: unknown;
}

const DIETARY_PREFERENCES: DietaryPreference[] = [
  "vegan",
  "vegetarian",
  "non-vegetarian",
  "any",
];

function isDietaryPreference(value: unknown): value is DietaryPreference {
  return (
    typeof value === "string" &&
    DIETARY_PREFERENCES.includes(value as DietaryPreference)
  );
}

function isPreparationLimit(
  value: unknown,
): value is number | "dine-out" {
  return value === "dine-out" || (typeof value === "number" && value > 0);
}

function parseExcludedDishes(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((entry): entry is string => typeof entry === "string")
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);
}

function buildChefSystemPrompt(excludedDishes: string[]): string {
  let prompt = [
    "You are CraveClock's executive chef and culinary decision engine.",
    "Recommend one complete, cookable dish tailored to the user's mood, dietary needs, and time budget.",
    "Every suggestion must feel fresh, specific, and appetizing — avoid generic or repetitive ideas.",
    "Return structured recipe data that strictly matches the provided schema.",
  ].join(" ");

  if (excludedDishes.length > 0) {
    prompt += ` STRICT EXCLUSION DIRECTIVE: Do NOT suggest any dish whose name matches or closely resembles the following previously accepted dishes on this device: ${excludedDishes.join(", ")}. You must propose a distinctly different dish in cuisine, core ingredients, and preparation style.`;
  }

  return prompt;
}

function buildUserPrompt({
  mood,
  dietaryPreference,
  preparationLimit,
}: {
  mood: string;
  dietaryPreference: DietaryPreference;
  preparationLimit: number | "dine-out";
}): string {
  const dietaryLabel =
    dietaryPreference === "any"
      ? "no specific dietary restriction"
      : dietaryPreference;

  const timeConstraint =
    preparationLimit === "dine-out"
      ? "The user prefers dining out rather than cooking at home. Suggest a dish commonly ordered at restaurants that fits their mood, with a realistic prepTime reflecting restaurant service rather than home cooking."
      : `The total prep and cook time must not exceed ${preparationLimit} minutes.`;

  return [
    `Current craving / mood: ${mood}`,
    `Dietary preference: ${dietaryLabel}`,
    timeConstraint,
    "Include a storeSearchQuery optimized for finding any specialty ingredients nearby.",
  ].join("\n");
}

export async function POST(request: Request) {
  try {
    let body: DecideDishRequestBody;

    try {
      body = (await request.json()) as DecideDishRequestBody;
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 },
      );
    }

    const mood = typeof body.mood === "string" ? body.mood.trim() : "";

    if (!mood) {
      return NextResponse.json(
        { error: "mood is required and must be a non-empty string." },
        { status: 400 },
      );
    }

    if (!isDietaryPreference(body.dietaryPreference)) {
      return NextResponse.json(
        {
          error:
            "dietaryPreference must be one of: vegan, vegetarian, non-vegetarian, any.",
        },
        { status: 400 },
      );
    }

    if (!isPreparationLimit(body.preparationLimit)) {
      return NextResponse.json(
        {
          error:
            "preparationLimit must be a positive number or the string 'dine-out'.",
        },
        { status: 400 },
      );
    }

    const excludedDishes = parseExcludedDishes(body.excludedDishes);

    const { object } = await generateObject({
      model: google("gemini-2.5-flash"),
      schema: RecipeSchema,
      system: buildChefSystemPrompt(excludedDishes),
      prompt: buildUserPrompt({
        mood,
        dietaryPreference: body.dietaryPreference,
        preparationLimit: body.preparationLimit,
      }),
    });

    return NextResponse.json(object);
  } catch (error) {
    if (NoObjectGeneratedError.isInstance(error)) {
      return NextResponse.json(
        {
          error: "The model failed to generate a valid recipe.",
          details: error.message,
        },
        { status: 502 },
      );
    }

    console.error("[decide-dish] Unexpected error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred while generating a recipe." },
      { status: 500 },
    );
  }
}
