"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { authApi, AuthApiError } from "@/lib/api/auth";
import {
  loadRememberedEmail,
  saveRememberedEmail,
} from "@/lib/auth/session";
import {
  evaluatePasswordStrength,
  validateLoginForm,
  validateSetNewPasswordForm,
  type FieldErrors,
} from "@/lib/validation/auth";
import type { CurrentUserResponse } from "@/types/auth";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { FormField, getInputClassName } from "@/components/ui/FormField";
import { PasswordInput } from "@/components/ui/PasswordInput";

type LoginViewMode = "signin" | "activate" | "authenticated";

const STRENGTH_BAR_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-auth-line",
  1: "bg-red-500",
  2: "bg-amber-500",
  3: "bg-teal-500",
  4: "bg-emerald-600",
};

export function LoginView() {
  const searchParams = useSearchParams();
  const emailParam = searchParams.get("email") ?? "";
  const activateParam = searchParams.get("activate") === "1";

  const [mode, setMode] = useState<LoginViewMode>(activateParam ? "activate" : "signin");

  // Sign-in state
  const [email, setEmail] = useState(emailParam);
  const [password, setPassword] = useState("");
  const [rememberEmail, setRememberEmail] = useState(true);
  const [loginErrors, setLoginErrors] = useState<FieldErrors<"email" | "password">>({});
  const [isSubmittingLogin, setIsSubmittingLogin] = useState(false);

  // First-login password activation state
  const [defaultPassword, setDefaultPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [activateErrors, setActivateErrors] = useState<
    FieldErrors<"email" | "defaultPassword" | "newPassword" | "confirmPassword">
  >({});
  const [isSubmittingActivate, setIsSubmittingActivate] = useState(false);

  // Feedback & session state
  const [banner, setBanner] = useState<{
    variant: "error" | "success" | "info";
    title?: string;
    message: string;
  } | null>(
    activateParam
      ? {
          variant: "info",
          title: "Activate your account",
          message:
            "Enter the temporary password sent to your email and choose a permanent password.",
        }
      : null
  );
  const [user, setUser] = useState<CurrentUserResponse | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const remembered = loadRememberedEmail();
    setEmail(emailParam || remembered);
    setRememberEmail(Boolean(remembered));

    authApi.getCurrentUser(controller.signal)
      .then((currentUser) => {
        if (controller.signal.aborted) return;
        setUser(currentUser);
        setMode("authenticated");
        setBanner(null);
      })
      .catch(() => {
        // Keep the requested sign-in or activation view when no session is available.
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsCheckingSession(false);
      });

    return () => controller.abort();
  }, [emailParam]);

  const passwordStrength = evaluatePasswordStrength(newPassword);

  async function handleLoginSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBanner(null);

    const validationErrors = validateLoginForm({ email, password });
    setLoginErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSubmittingLogin(true);
    try {
      const trimmedEmail = email.trim();
      const response = await authApi.login({ email: trimmedEmail, password });

      saveRememberedEmail(rememberEmail ? trimmedEmail : null);

      if (response.passwordChangeRequired) {
        setDefaultPassword(password);
        setNewPassword("");
        setConfirmPassword("");
        setActivateErrors({});
        setPassword("");
        setMode("activate");
        setBanner({
          variant: "info",
          title: "Password update required",
          message:
            response.message ||
            "Your account is using a temporary default password. Set a new password to continue.",
        });
        return;
      }

      setUser(await authApi.getCurrentUser());
      setPassword("");
      setMode("authenticated");
    } catch (error) {
      const message =
        error instanceof AuthApiError
          ? error.message
          : "Unable to sign in right now. Please try again.";
      setBanner({
        variant: "error",
        title: "Authentication failed",
        message,
      });
    } finally {
      setIsSubmittingLogin(false);
    }
  }

  async function handleActivateSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBanner(null);

    const validationErrors = validateSetNewPasswordForm({
      email,
      defaultPassword,
      newPassword,
      confirmPassword,
    });
    setActivateErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSubmittingActivate(true);
    try {
      const trimmedEmail = email.trim();
      const serverMessage = await authApi.setNewPasswordUsingDefaultPassword({
        email: trimmedEmail,
        defaultPassword,
        newPassword,
        confirmPassword,
      });

      setDefaultPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPassword("");
      setMode("signin");
      setBanner({
        variant: "success",
        title: "Password updated",
        message:
          typeof serverMessage === "string" && serverMessage
            ? serverMessage
            : "Password changed successfully. Please sign in with your new password.",
      });
    } catch (error) {
      const message =
        error instanceof AuthApiError
          ? error.message
          : "Unable to update your password. Please try again.";
      setBanner({
        variant: "error",
        title: "Password update failed",
        message,
      });
    } finally {
      setIsSubmittingActivate(false);
    }
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      const { serverRevoked } = await authApi.logout();
      setUser(null);
      setMode("signin");
      setBanner({
        variant: "info",
        message: serverRevoked
          ? "You have been signed out."
          : "You are signed out on this device. Server-side sign-out could not be confirmed.",
      });
    } catch {
      setBanner({ variant: "error", message: "Unable to sign out. Please try again." });
    } finally {
      setIsLoggingOut(false);
    }
  }

  if (isCheckingSession) {
    return <p role="status" className="text-sm text-auth-muted">Checking your session...</p>;
  }

  if (mode === "authenticated" && user) {
    return (
      <div className="space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-auth-success/10 px-2.5 py-1 text-xs font-medium text-auth-success ring-1 ring-inset ring-auth-success/20">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Session Verified
          </div>
          <h1 className="auth-title">
            Welcome back{user.fullName ? `, ${user.fullName}` : ""}
          </h1>
          <p className="text-sm text-auth-muted">
            You are signed in to your Eigen tenant workspace.
          </p>
        </div>

        {banner && (
          <AlertBanner
            variant={banner.variant}
            title={banner.title}
            message={banner.message}
          />
        )}

        <div className="divide-y divide-auth-line rounded-xl border border-auth-line bg-auth-raised/70">
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
            <span className="font-medium text-auth-muted">Account Email</span>
            <span className="min-w-0 break-words text-right font-medium text-auth-ink">
              {user.email || email || "Verified User"}
            </span>
          </div>
          {user.tenantId && (
            <div className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
              <span className="font-medium text-auth-muted">Tenant ID</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-auth-ink">
                <Building2 className="h-3.5 w-3.5 text-auth-accent" aria-hidden="true" />
                {user.tenantId}
              </span>
            </div>
          )}
          {user.roles && user.roles.length > 0 && (
            <div className="flex items-start justify-between gap-4 px-4 py-3 text-xs">
              <span className="pt-0.5 font-medium text-auth-muted">Assigned Roles</span>
              <div className="flex flex-wrap justify-end gap-1.5">
                {user.roles.map((role) => (
                  <span
                    key={role}
                    className="rounded-md bg-auth-field px-2 py-0.5 font-mono text-[11px] font-medium text-auth-ink ring-1 ring-auth-line"
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="auth-button"
        >
          {isLoggingOut ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Signing out...
            </>
          ) : (
            <>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out of workspace
            </>
          )}
        </button>
      </div>
    );
  }

  if (mode === "activate") {
    return (
      <div className="space-y-6">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setBanner(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-auth-muted transition-colors hover:text-auth-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to sign in
          </button>
          <h1 className="auth-title">
            Set your new password
          </h1>
          <p className="text-sm text-auth-muted">
            Replace your temporary default password before accessing your dealership account.
          </p>
        </div>

        {banner && (
          <AlertBanner
            variant={banner.variant}
            title={banner.title}
            message={banner.message}
          />
        )}

        <form onSubmit={handleActivateSubmit} noValidate className="space-y-4">
          <FormField
            id="activate-email"
            label="Work Email"
            required
            error={activateErrors.email}
          >
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-auth-muted"
                aria-hidden="true"
              />
              <input
                id="activate-email"
                type="email"
                autoComplete="email"
                placeholder="admin@dealership.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (activateErrors.email) {
                    setActivateErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                aria-invalid={Boolean(activateErrors.email)}
                aria-describedby={activateErrors.email ? "activate-email-error" : undefined}
                className={getInputClassName(Boolean(activateErrors.email), true)}
              />
            </div>
          </FormField>

          <FormField
            id="default-password"
            label="Temporary Password"
            required
            error={activateErrors.defaultPassword}
            hint="Use the 12-character password emailed during registration."
          >
            <PasswordInput
              id="default-password"
              autoComplete="current-password"
              placeholder="Enter temporary password"
              value={defaultPassword}
              onChange={(e) => {
                setDefaultPassword(e.target.value);
                if (activateErrors.defaultPassword) {
                  setActivateErrors((prev) => ({
                    ...prev,
                    defaultPassword: undefined,
                  }));
                }
              }}
              hasError={Boolean(activateErrors.defaultPassword)}
              aria-invalid={Boolean(activateErrors.defaultPassword)}
            />
          </FormField>

          <FormField
            id="new-password"
            label="New Password"
            required
            error={activateErrors.newPassword}
          >
            <PasswordInput
              id="new-password"
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (activateErrors.newPassword) {
                  setActivateErrors((prev) => ({ ...prev, newPassword: undefined }));
                }
              }}
              hasError={Boolean(activateErrors.newPassword)}
              aria-invalid={Boolean(activateErrors.newPassword)}
            />

            {newPassword.length > 0 && (
              <div className="mt-2 space-y-2 rounded-lg border border-auth-line bg-auth-raised/80 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-auth-muted">Password strength</span>
                  <span className="font-semibold text-auth-ink">
                    {passwordStrength.label}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`h-1.5 rounded-full transition-colors ${
                        passwordStrength.score >= step
                          ? STRENGTH_BAR_COLORS[passwordStrength.score]
                          : "bg-auth-line"
                      }`}
                    />
                  ))}
                </div>
                <ul className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 text-[11px] text-auth-muted">
                  <li className="flex items-center gap-1.5">
                    <Check
                      className={`h-3 w-3 ${
                        passwordStrength.hasMinLength
                          ? "text-auth-success"
                          : "text-auth-muted"
                      }`}
                    />
                    8+ characters
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check
                      className={`h-3 w-3 ${
                        passwordStrength.hasUppercase
                          ? "text-auth-success"
                          : "text-auth-muted"
                      }`}
                    />
                    Uppercase letter
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check
                      className={`h-3 w-3 ${
                        passwordStrength.hasLowercase
                          ? "text-auth-success"
                          : "text-auth-muted"
                      }`}
                    />
                    Lowercase letter
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check
                      className={`h-3 w-3 ${
                        passwordStrength.hasNumberOrSymbol
                          ? "text-auth-success"
                          : "text-auth-muted"
                      }`}
                    />
                    Number or symbol
                  </li>
                </ul>
              </div>
            )}
          </FormField>

          <FormField
            id="confirm-password"
            label="Confirm New Password"
            required
            error={activateErrors.confirmPassword}
          >
            <PasswordInput
              id="confirm-password"
              autoComplete="new-password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (activateErrors.confirmPassword) {
                  setActivateErrors((prev) => ({
                    ...prev,
                    confirmPassword: undefined,
                  }));
                }
              }}
              hasError={Boolean(activateErrors.confirmPassword)}
              aria-invalid={Boolean(activateErrors.confirmPassword)}
            />
          </FormField>

          <button
            type="submit"
            disabled={isSubmittingActivate}
            className="auth-button mt-2"
          >
            {isSubmittingActivate ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Updating password...
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Update password &amp; continue
              </>
            )}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="auth-title">
          Sign in to your workspace
        </h1>
        <p className="text-sm text-auth-muted">
          Use your dealership work email and password.
        </p>
      </div>

      {banner && (
        <AlertBanner
          variant={banner.variant}
          title={banner.title}
          message={banner.message}
        />
      )}

      <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
        <FormField
          id="login-email"
          label="Work Email"
          required
          error={loginErrors.email}
        >
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-auth-muted"
              aria-hidden="true"
            />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="owner@dealership.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (loginErrors.email) {
                  setLoginErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              aria-invalid={Boolean(loginErrors.email)}
              aria-describedby={loginErrors.email ? "login-email-error" : undefined}
              className={getInputClassName(Boolean(loginErrors.email), true)}
            />
          </div>
        </FormField>

        <FormField
          id="login-password"
          label="Password"
          required
          error={loginErrors.password}
          rightSlot={
            <button
              type="button"
              onClick={() => {
                setBanner(null);
                setActivateErrors({});
                setMode("activate");
              }}
              className="text-xs font-medium text-auth-accent transition-colors hover:text-auth-accent hover:underline"
            >
              Use temporary password
            </button>
          }
        >
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (loginErrors.password) {
                setLoginErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
            hasError={Boolean(loginErrors.password)}
            aria-invalid={Boolean(loginErrors.password)}
            aria-describedby={loginErrors.password ? "login-password-error" : undefined}
          />
        </FormField>

        <div className="flex items-center justify-between pt-0.5">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-auth-muted select-none">
            <input
              type="checkbox"
              checked={rememberEmail}
              onChange={(e) => setRememberEmail(e.target.checked)}
              className="h-4 w-4 accent-auth-accent"
            />
            Remember my work email
          </label>
        </div>

        <button
          type="submit"
          disabled={isSubmittingLogin}
          className="auth-button"
        >
          {isSubmittingLogin ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <div className="border-t border-auth-line pt-5 text-xs text-auth-muted">
        New to Eigen?{" "}
        <Link
          href="/signup"
          className="font-semibold text-auth-accent transition-colors hover:text-auth-accent hover:underline"
        >
          Create a dealership account
        </Link>
      </div>
    </div>
  );
}
