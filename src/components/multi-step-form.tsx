"use client";

import { AnimatePresence, motion } from "framer-motion";

import { Step1Mood } from "@/components/steps/Step1Mood";
import { Step2Dietary } from "@/components/steps/Step2Dietary";
import { Step3TimeOrDine } from "@/components/steps/Step3TimeOrDine";
import { Step4RecipeOutput } from "@/components/steps/Step4RecipeOutput";
import { Step5RestaurantsOutput } from "@/components/steps/Step5RestaurantsOutput";
import { ReviewComponent } from "@/components/ReviewComponent";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useGastronomyStore } from "@/hooks/use-gastronomy-store";
import { cn } from "@/lib/utils";

const TOTAL_STEPS = 6;
const REVIEW_STEP = 6;

const fadeVariants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0, position: "absolute" as const, width: "100%" },
};

function getProgressValue(currentStep: number): number {
  return (currentStep / TOTAL_STEPS) * 100;
}

function renderStep(step: number, resetFlow: () => void) {
  switch (step) {
    case 1:
      return <Step1Mood />;
    case 2:
      return <Step2Dietary />;
    case 3:
      return <Step3TimeOrDine />;
    case 4:
      return <Step4RecipeOutput />;
    case 5:
      return <Step5RestaurantsOutput />;
    case 6:
      return <ReviewComponent onComplete={resetFlow} />;
    default:
      return <Step1Mood />;
  }
}

export function MultiStepForm() {
  const currentStep = useGastronomyStore((state) => state.currentStep);
  const mood = useGastronomyStore((state) => state.mood);
  const setStep = useGastronomyStore((state) => state.setStep);
  const resetFlow = useGastronomyStore((state) => state.resetFlow);

  const progressValue = getProgressValue(currentStep);
  const isReviewStep = currentStep === REVIEW_STEP;
  const isFirstStep = currentStep <= 1;
  const showContinue = currentStep === 1;

  function goForward() {
    if (currentStep >= TOTAL_STEPS || !mood.trim()) {
      return;
    }

    setStep(currentStep + 1, 1);
  }

  function goBack() {
    if (isFirstStep) {
      return;
    }

    setStep(currentStep - 1, -1);
  }

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col gap-10 px-1 py-4 sm:gap-12 sm:py-6">
      {!isReviewStep ? (
        <header className="space-y-4 px-1">
          <ProgressSection
            currentStep={currentStep}
            progressValue={progressValue}
          />
        </header>
      ) : null}

      <div
        className={cn(
          "relative overflow-hidden transition-all duration-500",
          isReviewStep ? "min-h-[520px]" : "min-h-[380px]",
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={currentStep}
            variants={fadeVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="w-full"
          >
            <div className="crave-stage-shell bg-stone-50/90 shadow-md backdrop-blur-md">
              {renderStep(currentStep, resetFlow)}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {!isReviewStep ? (
        <div className="flex flex-col-reverse gap-4 px-1 sm:flex-row sm:items-center sm:justify-between">
          <Button
            variant="outline"
            onClick={goBack}
            disabled={isFirstStep}
            className="w-full sm:w-auto"
          >
            Back
          </Button>

          <div className="flex w-full flex-col gap-4 sm:w-auto sm:flex-row">
            <Button variant="ghost" onClick={resetFlow} className="w-full sm:w-auto">
              Start over
            </Button>
            {showContinue ? (
              <Button
                onClick={goForward}
                disabled={!mood.trim()}
                className="w-full sm:w-auto"
              >
                Continue
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ProgressSection({
  currentStep,
  progressValue,
}: {
  currentStep: number;
  progressValue: number;
}) {
  return (
    <div className="crave-ui-card space-y-3 rounded-3xl bg-stone-50/90 px-6 py-5 shadow-md backdrop-blur-md">
      <div className="flex items-center justify-between text-xs font-semibold text-muted">
        <span>
          Step {currentStep} of {TOTAL_STEPS}
        </span>
        <span>{Math.round(progressValue)}%</span>
      </div>
      <Progress value={currentStep / TOTAL_STEPS} />
    </div>
  );
}
