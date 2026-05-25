"use client";

import { useEffect } from "react";

import { AmbientMoodClock } from "@/components/AmbientMoodClock";
import { HeroSection } from "@/components/HeroSection";
import { MultiStepForm } from "@/components/multi-step-form";
import { UsageTracker } from "@/components/UsageTracker";
import { useGastronomyStore } from "@/hooks/use-gastronomy-store";
import { getCraveClockUserId } from "@/lib/craveclock-client";

const REVIEW_STEP = 6;

export default function Home() {
  const currentStep = useGastronomyStore((state) => state.currentStep);
  const showHero = currentStep !== REVIEW_STEP;

  useEffect(() => {
    getCraveClockUserId();
  }, []);

  return (
    <div className="crave-page-canvas relative isolate min-h-screen overflow-x-hidden font-sans text-foreground">
      <AmbientMoodClock />

      <main className="relative z-10 mx-auto w-full max-w-4xl px-5 pb-20 pt-8 sm:px-8 sm:pb-24 sm:pt-10">
        <header className="mb-10 flex items-start justify-end">
          <div className="crave-ui-card rounded-3xl bg-stone-50/90 px-6 py-4 shadow-md backdrop-blur-md">
            <UsageTracker variant="inline" />
          </div>
        </header>

        {showHero ? <HeroSection className="py-10 sm:py-12 md:py-14" /> : null}

        <MultiStepForm />
      </main>
    </div>
  );
}
