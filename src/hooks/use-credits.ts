"use client";

import { useCallback, useEffect, useState } from "react";

import {
  checkCredits,
  consumeCredit,
  type FlaskCreditStatus,
} from "@/lib/flask-api";

export function useCredits() {
  const [status, setStatus] = useState<FlaskCreditStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const creditStatus = await checkCredits();
      setStatus(creditStatus);
    } catch (refreshError) {
      setStatus(null);
      setError(
        refreshError instanceof Error
          ? refreshError.message
          : "Unable to load credit status.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const consume = useCallback(async () => {
    const updated = await consumeCredit();
    setStatus(updated);
    return updated;
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    function handleCreditsUpdated() {
      void refresh();
    }

    window.addEventListener("craveclock:credits-updated", handleCreditsUpdated);
    return () => {
      window.removeEventListener("craveclock:credits-updated", handleCreditsUpdated);
    };
  }, [refresh]);

  const hasCredits = (status?.credits ?? 0) > 0;

  return {
    status,
    isLoading,
    error,
    hasCredits,
    refresh,
    consume,
  };
}

export function notifyCreditsUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("craveclock:credits-updated"));
  }
}
