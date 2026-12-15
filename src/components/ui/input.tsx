import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function Input({ className, hasError = false, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "w-full rounded-lg border bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
        hasError
          ? "border-[var(--status-danger)] focus:border-[var(--status-danger)]"
          : "border-[var(--border-subtle)] focus:border-[var(--accent-primary)]",
        className,
      )}
      {...props}
    />
  );
}

interface FormFieldProps {
  id: string;
  label: string;
  description?: string;
  error?: string;
  children: ReactNode;
}

export function FormField({ id, label, description, error, children }: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
      >
        {label}
      </label>
      {children}
      {description && !error ? (
        <p id={`${id}-description`} className="text-xs text-[var(--text-muted)]">
          {description}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs text-[var(--status-danger)]"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
