import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertVariant = "info" | "success" | "warning" | "error";

interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}

const ALERT_STYLES: Record<AlertVariant, string> = {
  info: "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]",
  success:
    "border-[var(--status-success)]/35 bg-[var(--status-success-soft)] text-[var(--text-primary)]",
  warning:
    "border-[var(--status-warning)]/35 bg-[var(--status-warning-soft)] text-[var(--text-primary)]",
  error:
    "border-[var(--status-danger)]/40 bg-[var(--status-danger-soft)] text-[var(--text-primary)]",
};

const ALERT_ICONS: Record<AlertVariant, typeof Info> = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  error: AlertCircle,
};

const ICON_COLORS: Record<AlertVariant, string> = {
  info: "text-[var(--accent-cyan)]",
  success: "text-[var(--status-success)]",
  warning: "text-[var(--status-warning)]",
  error: "text-[var(--status-danger)]",
};

export function Alert({ variant = "info", title, children, className }: AlertProps) {
  const Icon = ALERT_ICONS[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm",
        ALERT_STYLES[variant],
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("mt-0.5 h-4 w-4 shrink-0", ICON_COLORS[variant])}
      />
      <div className="min-w-0 flex-1 space-y-0.5">
        {title ? <p className="font-medium">{title}</p> : null}
        <div className="text-xs leading-relaxed text-[var(--text-secondary)]">
          {children}
        </div>
      </div>
    </div>
  );
}
