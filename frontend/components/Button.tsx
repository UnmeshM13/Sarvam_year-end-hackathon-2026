"use client";

import React from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary: "bg-primary text-on-primary font-semibold hover:bg-primary-hover",
  secondary:
    "bg-surface-elevated text-foreground border border-border hover:border-border-strong font-medium",
  danger: "bg-danger-solid text-on-danger font-semibold hover:brightness-110",
  ghost: "bg-transparent text-muted hover:text-foreground",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      fullWidth = false,
      className = "",
      type = "button",
      ...props
    },
    ref
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={`min-h-[48px] rounded-[12px] px-4 py-3 text-[15px] leading-snug transition-transform duration-150 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.97] inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          variantClasses[variant]
        } ${fullWidth ? "w-full" : ""} ${className}`}
        {...props}
      />
    );
  }
);
