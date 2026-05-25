"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface SliderProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "defaultValue" | "onChange"
  > {
  value: number[];
  onValueChange: (value: number[]) => void;
  min?: number;
  max?: number;
  step?: number;
}

export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
  (
    {
      className,
      value,
      onValueChange,
      min = 0,
      max = 100,
      step = 1,
      disabled,
      id,
      "aria-label": ariaLabel,
      ...props
    },
    ref,
  ) => {
    const currentValue = value[0] ?? min;
    const fillPercentage = ((currentValue - min) / (max - min)) * 100;

    return (
      <div className={cn("relative w-full py-2", className)}>
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/2 h-2 w-full -translate-y-1/2 rounded-full bg-stone-200"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-brand-primary/30"
          style={{ width: `${fillPercentage}%` }}
        />
        <input
          ref={ref}
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={currentValue}
          disabled={disabled}
          aria-label={ariaLabel ?? "Slider"}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={currentValue}
          onChange={(event) => {
            onValueChange([Number(event.target.value)]);
          }}
          className={cn(
            "relative z-10 h-2 w-full cursor-pointer appearance-none bg-transparent",
            "[&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-brand-primary [&::-webkit-slider-thumb]:shadow-md",
            "[&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-brand-primary [&::-moz-range-thumb]:shadow-md",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40 focus-visible:ring-offset-2",
            disabled && "cursor-not-allowed opacity-50",
          )}
          {...props}
        />
      </div>
    );
  },
);

Slider.displayName = "Slider";
