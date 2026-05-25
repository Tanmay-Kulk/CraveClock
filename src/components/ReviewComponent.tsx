"use client";

import { FeedbackSection } from "@/components/FeedbackSection";

interface ReviewComponentProps {
  onComplete?: () => void;
}

export function ReviewComponent({ onComplete }: ReviewComponentProps) {
  return <FeedbackSection onComplete={onComplete} />;
}
