import * as React from "react";

import { cn } from "@/lib/utils";

type ButtonVariant = "default" | "cta" | "secondary" | "outline" | "ghost";
type ButtonSize = "default" | "sm" | "lg" | "icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantStyles: Record<ButtonVariant, string> = {
  default:
    "bg-brand-primary text-white shadow-md hover:bg-brand-primary-hover focus-visible:ring-brand-primary/40",
  cta: "bg-brand-accent text-white shadow-md hover:bg-brand-accent-hover focus-visible:ring-brand-accent/40",
  secondary:
    "bg-stone-100 text-foreground shadow-sm hover:bg-stone-200 focus-visible:ring-stone-300",
  outline:
    "border border-stone-200/90 bg-stone-50/90 text-foreground font-bold shadow-sm backdrop-blur-sm hover:bg-stone-100/90 focus-visible:ring-stone-300",
  ghost:
    "text-muted shadow-none hover:bg-stone-100 hover:text-foreground focus-visible:ring-stone-300",
};

const sizeStyles: Record<ButtonSize, string> = {
  default: "h-12 px-6 py-2 text-sm",
  sm: "h-10 rounded-xl px-4 text-xs",
  lg: "h-14 rounded-2xl px-8 text-base",
  icon: "h-12 w-12",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      type = "button",
      disabled,
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-2xl font-semibold tracking-tight transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F9F7F3] disabled:pointer-events-none disabled:opacity-50",
          variantStyles[variant],
          sizeStyles[size],
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";
