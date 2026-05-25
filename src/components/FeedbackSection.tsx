"use client";

import { Loader2, Star } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { handleReviewSubmit } from "@/lib/flask-api";
import { cn } from "@/lib/utils";

const STAR_COUNT = 5;
const MAX_FEEDBACK_LENGTH = 2000;

interface FeedbackSectionProps {
  onComplete?: () => void;
}

export function FeedbackSection({ onComplete }: FeedbackSectionProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedbackText, setFeedbackText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const displayRating = hoverRating || rating;

  async function handleSubmit() {
    if (rating < 1 || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await handleReviewSubmit(rating, feedbackText.trim());
      setSubmitted(true);
      window.setTimeout(() => onComplete?.(), 1800);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to submit feedback. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      className="flex min-h-[420px] flex-col items-center justify-center px-4 py-12"
      aria-labelledby="feedback-heading"
    >
      <Card className="w-full max-w-lg border-0 bg-transparent shadow-none backdrop-blur-none">
        <CardHeader className="space-y-3 text-center">
          <p className="crave-label tracking-[0.28em]">
            Completion &amp; Review
          </p>
          <CardTitle
            id="feedback-heading"
            className="text-balance text-2xl leading-snug text-foreground"
          >
            We hope CraveClock helped you decide your meal today!
          </CardTitle>
          <CardDescription className="text-base leading-relaxed">
            Rate your experience and tell us what worked — or what we can do
            better.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-8">
          <div
            className="flex items-center justify-center gap-2 sm:gap-3"
            role="radiogroup"
            aria-label="Star rating"
            onMouseLeave={() => setHoverRating(0)}
          >
            {Array.from({ length: STAR_COUNT }, (_, index) => {
              const starValue = index + 1;
              const isActive = starValue <= displayRating;

              return (
                <button
                  key={starValue}
                  type="button"
                  role="radio"
                  aria-checked={rating === starValue}
                  aria-label={`${starValue} star${starValue === 1 ? "" : "s"}`}
                  disabled={isSubmitting || submitted}
                  className={cn(
                    "rounded-full p-1.5 transition-transform duration-150",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/40 focus-visible:ring-offset-2",
                    "hover:scale-110 active:scale-95 disabled:pointer-events-none disabled:opacity-60",
                  )}
                  onMouseEnter={() => setHoverRating(starValue)}
                  onFocus={() => setHoverRating(starValue)}
                  onBlur={() => setHoverRating(0)}
                  onClick={() => setRating(starValue)}
                >
                  <Star
                    className={cn(
                      "h-11 w-11 sm:h-12 sm:w-12",
                      isActive
                        ? "fill-brand-accent text-brand-accent drop-shadow-sm"
                        : "fill-transparent text-stone-300",
                    )}
                    strokeWidth={1.75}
                    aria-hidden
                  />
                </button>
              );
            })}
          </div>

          <div className="space-y-2 text-left">
            <label
              htmlFor="feedback-text"
              className="text-sm font-medium text-foreground"
            >
              Your feedback
            </label>
            <textarea
              id="feedback-text"
              value={feedbackText}
              onChange={(event) =>
                setFeedbackText(event.target.value.slice(0, MAX_FEEDBACK_LENGTH))
              }
              disabled={isSubmitting || submitted}
              placeholder="What did you love? What could be smoother next time?"
              rows={4}
              className="crave-input w-full resize-none rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm disabled:opacity-60"
            />
            <p className="text-right text-xs text-muted">
              {feedbackText.length}/{MAX_FEEDBACK_LENGTH}
            </p>
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </p>
          ) : null}

          {submitted ? (
            <p className="rounded-2xl bg-stone-100 px-4 py-3 text-center text-sm text-brand-primary shadow-sm">
              Thank you — your feedback helps us improve CraveClock.
            </p>
          ) : null}

          <Button
            variant="cta"
            size="lg"
            className="w-full"
            disabled={rating < 1 || isSubmitting || submitted}
            onClick={handleSubmit}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              "Submit"
            )}
          </Button>
        </CardContent>
      </Card>
    </section>
  );
}
