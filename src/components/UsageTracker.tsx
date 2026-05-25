"use client";

import { Progress } from "@/components/ui/progress";
import { useCredits } from "@/hooks/use-credits";
import { cn } from "@/lib/utils";

interface UsageTrackerProps {
  className?: string;
  variant?: "footer" | "inline";
}

export function UsageTracker({
  className,
  variant = "footer",
}: UsageTrackerProps) {
  const { status, isLoading } = useCredits();

  if (isLoading) {
    return (
      <p
        className={cn(
          "text-xs text-muted",
          variant === "footer" && "text-right",
          className,
        )}
        aria-live="polite"
      >
        Loading credits...
      </p>
    );
  }

  if (!status) {
    return null;
  }

  const usedRatio = status.limit > 0 ? status.used / status.limit : 0;

  return (
    <div
      className={cn(
        "space-y-1.5",
        variant === "footer" && "text-right",
        className,
      )}
      aria-label="Daily AI credits usage"
    >
      <p className="text-xs text-muted">
        Credits used:{" "}
        <span className="font-semibold text-foreground">
          {status.used}/{status.limit}
        </span>
        {status.credits === 0 ? (
          <span className="ml-1 text-amber-700">(limit reached)</span>
        ) : null}
      </p>
      <Progress
        value={usedRatio}
        className={cn(
          "h-1.5 max-w-[200px]",
          variant === "footer" && "ml-auto",
        )}
      />
    </div>
  );
}

export { notifyCreditsUpdated as notifyUsageUpdated } from "@/hooks/use-credits";
