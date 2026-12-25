import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = "" }: CardProps) {
  return (
    <div
      className={`rounded-[12px] border border-[#2C323D] bg-[#1A1E26] p-4 ${className}`}
    >
      {children}
    </div>
  );
}
