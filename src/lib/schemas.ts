import { z } from "zod";

const IngredientSchema = z.object({
  name: z
    .string()
    .describe("Common name of the ingredient as it would appear on a shopping list"),
  quantity: z
    .string()
    .nullable()
    .describe(
      "Amount needed with units (e.g., '2 cups', '200g'); set to null when no precise quantity applies",
    ),
});

export const RecipeSchema = z.object({
  recipe: z.object({
    name: z
      .string()
      .describe("Highly engaging title of the dish that captures curiosity and appetite"),
    description: z
      .string()
      .describe(
        "Vivid summary emphasizing taste profile, texture, and the overall eating experience",
      ),
    prepTime: z
      .number()
      .describe("Total execution time in minutes from prep through serving"),
    difficulty: z
      .enum(["easy", "medium", "hard"])
      .describe(
        "Skill level required: 'easy' for beginners, 'medium' for some technique, 'hard' for advanced cooks",
      ),
    ingredients: z
      .array(IngredientSchema)
      .describe("Complete list of ingredients with names and measured quantities"),
    instructions: z
      .array(z.string())
      .describe("Ordered step-by-step guide written as clear, actionable cooking directions"),
    storeSearchQuery: z
      .string()
      .describe(
        "Optimized search term for locating ingredients, e.g., 'Japanese supermarket' or 'organic grocer'",
      ),
  }),
});

export type RecipePayload = z.infer<typeof RecipeSchema>;
