import React from "react";

type AlertVariant = "info" | "warning" | "danger" | "success";

interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

const STYLES: Record<AlertVariant, { box: string; pill: string; tag: string }> = {
  info: {
    box: "border-border bg-surface text-foreground",
    pill: "bg-surface-elevated text-muted",
    tag: "INFO",
  },
  warning: {
    box: "border-warning/60 bg-warning-soft text-foreground",
    pill: "bg-warning text-on-primary",
    tag: "NOTE",
  },
  danger: {
    box: "border-danger bg-danger-soft text-foreground",
    pill: "bg-danger-solid text-on-danger",
    tag: "STOP",
  },
  success: {
    box: "border-success/60 bg-success-soft text-foreground",
    pill: "bg-success text-on-success",
    tag: "DONE",
  },
};

export function Alert({ variant = "info", title, children, className = "" }: AlertProps) {
  const s = STYLES[variant];
  return (
    <div
      role={variant === "danger" ? "alert" : "status"}
      className={`rounded-[12px] border p-3 text-[14px] leading-relaxed ${s.box} ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <span
          className={`mt-0.5 shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold tracking-wide ${s.pill}`}
        >
          {s.tag}
        </span>
        <div className="min-w-0 flex-1 break-words">
          {title ? <p className="font-semibold text-[14px] mb-1 text-foreground">{title}</p> : null}
          <div>{children}</div>
        </div>
      </div>
    </div>
  );
}
