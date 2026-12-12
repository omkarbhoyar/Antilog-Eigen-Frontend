"use client";

import React from "react";

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  error,
  hint,
  required,
  rightSlot,
  children,
}: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-xs font-semibold tracking-tight text-auth-ink"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-auth-accent" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {rightSlot}
      </div>

      {children}

      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-auth-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-auth-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function getInputClassName(hasError?: boolean, hasLeadingIcon?: boolean): string {
  return [
    "min-h-11 w-full rounded-lg border bg-auth-field py-2.5 text-base text-auth-ink placeholder:text-auth-muted sm:text-sm",
    "transition-colors duration-150 focus:outline-none focus:ring-2",
    hasLeadingIcon ? "pl-10 pr-3.5" : "px-3.5",
    hasError
      ? "border-auth-error focus:border-auth-error focus:ring-auth-error/20"
      : "border-auth-line hover:border-auth-muted focus:border-auth-focus focus:ring-auth-focus/20",
  ].join(" ");
}
