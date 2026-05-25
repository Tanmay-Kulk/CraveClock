"use client";

import { cn } from "@/lib/utils";

interface HeroSectionProps {
  className?: string;
}

export function HeroSection({ className }: HeroSectionProps) {
  return (
    <section
      className={cn(
        "relative z-10 mx-auto w-full max-w-4xl px-4 py-12 text-center sm:px-6 sm:py-16 md:py-20",
        className,
      )}
      aria-labelledby="hero-heading"
    >
      <h1
        id="hero-heading"
        className="text-balance font-sans text-3xl font-bold leading-[1.2] tracking-tight text-foreground sm:text-4xl md:text-5xl"
      >
        Tired to decide What to Eat?
        <br />
        Don&apos;t Worry,{" "}
        <span className="crave-hero-brand">CraveClock</span> has come to your{" "}
        <span className="crave-hero-rescue">rescue</span>!
      </h1>
    </section>
  );
}
