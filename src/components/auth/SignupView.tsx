"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Hash,
  Loader2,
  Mail,
  Shield,
  User,
} from "lucide-react";
import { authApi, AuthApiError } from "@/lib/api/auth";
import {
  formatTenantCodeSlug,
  validateRegisterForm,
  type FieldErrors,
} from "@/lib/validation/auth";
import { DEALERSHIP_ROLES, type UserRole } from "@/types/auth";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { FormField, getInputClassName } from "@/components/ui/FormField";

export function SignupView() {
  const [dealershipName, setDealershipName] = useState("");
  const [tenantCode, setTenantCode] = useState("");
  const [tenantCodeManuallyEdited, setTenantCodeManuallyEdited] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [roles, setRoles] = useState<UserRole[]>(["DEALERSHIP_OWNER"]);

  const [errors, setErrors] = useState<
    FieldErrors<"dealershipName" | "tenantCode" | "fullName" | "email" | "roles">
  >({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function handleDealershipNameChange(value: string) {
    setDealershipName(value);
    if (errors.dealershipName) {
      setErrors((prev) => ({ ...prev, dealershipName: undefined }));
    }
    if (!tenantCodeManuallyEdited) {
      setTenantCode(formatTenantCodeSlug(value));
      if (errors.tenantCode) {
        setErrors((prev) => ({ ...prev, tenantCode: undefined }));
      }
    }
  }

  function handleTenantCodeChange(value: string) {
    const sanitized = value.toUpperCase().replace(/\s+/g, "-");
    setTenantCode(sanitized);
    setTenantCodeManuallyEdited(sanitized.length > 0);
    if (errors.tenantCode) {
      setErrors((prev) => ({ ...prev, tenantCode: undefined }));
    }
  }

  function toggleRole(roleValue: UserRole) {
    setRoles((prev) => {
      if (prev.includes(roleValue)) {
        if (prev.length === 1) return prev; // Keep at least one role selected
        return prev.filter((r) => r !== roleValue);
      }
      return [...prev, roleValue];
    });
    if (errors.roles) {
      setErrors((prev) => ({ ...prev, roles: undefined }));
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const validationErrors = validateRegisterForm({
      dealershipName,
      tenantCode,
      fullName,
      email,
      roles,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const responseMessage = await authApi.register({
        dealershipName: dealershipName.trim(),
        tenantCode: tenantCode.trim(),
        fullName: fullName.trim(),
        email: email.trim(),
        roles,
      });

      setSuccessMessage(
        typeof responseMessage === "string" && responseMessage
          ? responseMessage
          : "Registration successful. Login credentials have been sent to your email."
      );
    } catch (error) {
      const message =
        error instanceof AuthApiError
          ? error.message
          : "Unable to complete dealership registration. Please try again.";
      setServerError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (successMessage) {
    const encodedEmail = encodeURIComponent(email.trim());

    return (
      <div className="space-y-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-auth-success/10 text-auth-success ring-1 ring-inset ring-auth-success/20">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="space-y-1.5">
          <h1 className="auth-title">
            Dealership workspace created
          </h1>
          <p className="text-sm leading-relaxed text-auth-muted">{successMessage}</p>
        </div>

        <div className="divide-y divide-auth-line rounded-xl border border-auth-line bg-auth-raised/70 text-xs">
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="font-medium text-auth-muted">Dealership</span>
            <span className="min-w-0 break-words text-right font-semibold text-auth-ink">{dealershipName.trim()}</span>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="font-medium text-auth-muted">Tenant Code</span>
            <span className="min-w-0 break-words rounded bg-auth-field px-2 py-0.5 text-right font-mono font-semibold text-auth-accent ring-1 ring-auth-line">
              {tenantCode.trim()}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="font-medium text-auth-muted">Admin Email</span>
            <span className="min-w-0 break-words text-right font-medium text-auth-ink">{email.trim()}</span>
          </div>
        </div>

        <AlertBanner
          variant="info"
          title="Next step: First-time password activation"
          message="Check your inbox for your temporary 12-character password, then proceed to sign in and set your permanent password."
        />

        <div className="space-y-2.5">
          <Link
            href={`/login?email=${encodedEmail}&activate=1`}
            className="auth-button"
          >
            Continue to sign in &amp; activate
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => {
              setSuccessMessage(null);
              setDealershipName("");
              setTenantCode("");
              setTenantCodeManuallyEdited(false);
              setFullName("");
              setEmail("");
              setRoles(["DEALERSHIP_OWNER"]);
            }}
            className="inline-flex w-full items-center justify-center rounded-lg border border-auth-line bg-auth-field px-4 py-2 text-xs font-semibold text-auth-ink transition-colors hover:bg-auth-raised"
          >
            Register another dealership
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="auth-title">
          Create your dealership account
        </h1>
        <p className="text-sm text-auth-muted">
          Set up your dealership workspace and primary administrator.
        </p>
      </div>

      {serverError && (
        <AlertBanner
          variant="error"
          title="Registration failed"
          message={serverError}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField
          id="dealership-name"
          label="Dealership Name"
          required
          error={errors.dealershipName}
        >
          <div className="relative">
            <Building2
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-auth-muted"
              aria-hidden="true"
            />
            <input
              id="dealership-name"
              type="text"
              autoComplete="organization"
              placeholder="Apex Precision Motors"
              value={dealershipName}
              onChange={(e) => handleDealershipNameChange(e.target.value)}
              aria-invalid={Boolean(errors.dealershipName)}
              aria-describedby={
                errors.dealershipName ? "dealership-name-error" : undefined
              }
              className={getInputClassName(Boolean(errors.dealershipName), true)}
            />
          </div>
        </FormField>

        <FormField
          id="tenant-code"
          label="Tenant Code"
          required
          error={errors.tenantCode}
          hint="Unique workspace code (auto-generated from dealership name, editable)."
          rightSlot={
            tenantCodeManuallyEdited ? (
              <button
                type="button"
                onClick={() => {
                  setTenantCodeManuallyEdited(false);
                  setTenantCode(formatTenantCodeSlug(dealershipName));
                }}
                className="text-[11px] font-medium text-auth-accent hover:underline"
              >
                Auto-sync
              </button>
            ) : null
          }
        >
          <div className="relative">
            <Hash
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-auth-muted"
              aria-hidden="true"
            />
            <input
              id="tenant-code"
              type="text"
              placeholder="APEX-PRECISION-MOTORS"
              value={tenantCode}
              onChange={(e) => handleTenantCodeChange(e.target.value)}
              aria-invalid={Boolean(errors.tenantCode)}
              aria-describedby={
                errors.tenantCode ? "tenant-code-error" : "tenant-code-hint"
              }
              className={`${getInputClassName(Boolean(errors.tenantCode), true)} font-mono text-[13px] uppercase tracking-wide`}
            />
          </div>
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id="full-name"
            label="Admin Full Name"
            required
            error={errors.fullName}
          >
            <div className="relative">
              <User
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-auth-muted"
                aria-hidden="true"
              />
              <input
                id="full-name"
                type="text"
                autoComplete="name"
                placeholder="Aarav Mehta"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) {
                    setErrors((prev) => ({ ...prev, fullName: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? "full-name-error" : undefined}
                className={getInputClassName(Boolean(errors.fullName), true)}
              />
            </div>
          </FormField>

          <FormField
            id="signup-email"
            label="Admin Work Email"
            required
            error={errors.email}
          >
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-auth-muted"
                aria-hidden="true"
              />
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                placeholder="owner@apexmotors.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) {
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "signup-email-error" : undefined}
                className={getInputClassName(Boolean(errors.email), true)}
              />
            </div>
          </FormField>
        </div>

        <FormField
          id="role-selector"
          label="Dealership Roles"
          required
          error={errors.roles}
          hint="Select one or more operational roles for your primary account."
        >
          <div
            id="role-selector"
            role="group"
            aria-label="Dealership roles"
            className="grid grid-cols-1 gap-2 sm:grid-cols-2"
          >
            {DEALERSHIP_ROLES.map((role) => {
              const selected = roles.includes(role.value);
              return (
                <button
                  key={role.value}
                  type="button"
                  onClick={() => toggleRole(role.value)}
                  aria-pressed={selected}
                  title={role.description}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-auth-focus ${
                    selected
                      ? "border-auth-accent bg-auth-accent/10 text-auth-ink"
                      : "border-auth-line bg-auth-field text-auth-ink hover:border-auth-line hover:bg-auth-raised"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Shield
                        className={`h-3.5 w-3.5 shrink-0 ${
                          selected ? "text-auth-accent" : "text-auth-muted"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate text-xs font-semibold">{role.label}</span>
                    </div>
                  </div>
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                      selected
                        ? "border-auth-accent text-auth-accent"
                        : "border-auth-line bg-auth-field"
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                  </span>
                </button>
              );
            })}
          </div>
        </FormField>

        <div className="rounded-lg border border-auth-line/80 bg-auth-raised px-3.5 py-2.5 text-xs leading-relaxed text-auth-muted">
          For security, Eigen generates a 12-character temporary password and
          sends it to your email upon workspace creation.
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="auth-button"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creating dealership workspace...
            </>
          ) : (
            <>
              Create dealership account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <div className="border-t border-auth-line pt-5 text-xs text-auth-muted">
        Already have an Eigen account?{" "}
        <Link
          href="/login"
          className="font-semibold text-auth-accent transition-colors hover:text-auth-accent hover:underline"
        >
          Sign in instead
        </Link>
      </div>
    </div>
  );
}
