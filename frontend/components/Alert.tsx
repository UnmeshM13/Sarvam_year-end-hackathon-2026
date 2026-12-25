import React from "react";

type AlertVariant = "info" | "warning" | "danger" | "success";

interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

const STYLES: Record<AlertVariant, { box: string; tag: string }> = {
  info: { box: "border-[#2C323D] bg-[#1A1E26] text-[#F5F7FA]", tag: "INFO" },
  warning: { box: "border-[#B8F34A]/50 bg-[#1A1E26] text-[#F5F7FA]", tag: "NOTE" },
  danger: { box: "border-[#FF6B6B] bg-[#2A1719] text-[#F5F7FA]", tag: "STOP" },
  success: { box: "border-[#B8F34A] bg-[#192413] text-[#F5F7FA]", tag: "DONE" },
};

export function Alert({ variant = "info", title, children, className = "" }: AlertProps) {
  const s = STYLES[variant];
  return (
    <div
      role={variant === "danger" ? "alert" : "status"}
      className={`rounded-[12px] border p-3 text-[14px] leading-relaxed ${s.box} ${className}`}
    >
      <div className="flex items-start gap-2">
        <span
          className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold tracking-wide ${
            variant === "danger"
              ? "bg-[#FF6B6B] text-[#0F1115]"
              : variant === "success" || variant === "warning"
                ? "bg-[#B8F34A] text-[#0F1115]"
                : "bg-[#2C323D] text-[#F5F7FA]"
          }`}
        >
          {s.tag}
        </span>
        <div className="min-w-0 flex-1">
          {title ? <p className="font-semibold text-[14px] mb-1">{title}</p> : null}
          <div>{children}</div>
        </div>
      </div>
    </div>
  );
}
