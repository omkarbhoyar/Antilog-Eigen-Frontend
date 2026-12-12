"use client";

import React, { useState } from "react";
import { Lock } from "lucide-react";
import { getInputClassName } from "./FormField";

interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  id: string;
  hasError?: boolean;
}

export function PasswordInput({
  id,
  hasError,
  className = "",
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Lock
        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-auth-muted"
        aria-hidden="true"
      />
      <input
        id={id}
        type={visible ? "text" : "password"}
        className={`${getInputClassName(hasError, true)} pr-16 ${className}`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md px-2 py-1 font-mono text-[10px] uppercase tracking-wide text-auth-muted transition-colors hover:bg-auth-raised hover:text-auth-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-auth-focus"
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}
