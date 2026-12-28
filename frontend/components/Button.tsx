"use client";

import React from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary: "bg-[#B8F34A] text-[#0F1115] font-semibold hover:brightness-95",
  secondary: "bg-[#1A1E26] text-[#F5F7FA] border border-[#2C323D] hover:bg-[#232833]",
  danger: "bg-[#FF6B6B] text-[#0F1115] font-semibold hover:brightness-95",
  ghost: "bg-transparent text-[#A7B0BE] hover:text-[#F5F7FA]",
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
        className={`min-h-[48px] rounded-[12px] px-4 py-3 text-[16px] transition disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8F34A] ${
          variantClasses[variant]
        } ${fullWidth ? "w-full" : ""} ${className}`}
        {...props}
      />
    );
  }
);
