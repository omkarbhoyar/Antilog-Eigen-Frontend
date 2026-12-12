import type { UserRole } from "@/types/auth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TENANT_CODE_REGEX = /^[A-Za-z0-9_-]{3,32}$/;

export type FieldErrors<T extends string> = Partial<Record<T | "_form", string>>;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function formatTenantCodeSlug(dealershipName: string): string {
  return dealershipName
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24);
}

export function validateLoginForm(values: {
  email: string;
  password: string;
}): FieldErrors<"email" | "password"> {
  const errors: FieldErrors<"email" | "password"> = {};

  if (!values.email.trim()) {
    errors.email = "Work email is required.";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Enter a valid email address (e.g. admin@dealership.com).";
  }

  if (!values.password) {
    errors.password = "Password is required.";
  }

  return errors;
}

export function validateRegisterForm(values: {
  dealershipName: string;
  tenantCode: string;
  fullName: string;
  email: string;
  roles: UserRole[];
}): FieldErrors<"dealershipName" | "tenantCode" | "fullName" | "email" | "roles"> {
  const errors: FieldErrors<
    "dealershipName" | "tenantCode" | "fullName" | "email" | "roles"
  > = {};

  if (!values.dealershipName.trim()) {
    errors.dealershipName = "Dealership name is required.";
  } else if (values.dealershipName.trim().length < 2) {
    errors.dealershipName = "Dealership name must be at least 2 characters.";
  }

  const trimmedCode = values.tenantCode.trim();
  if (!trimmedCode) {
    errors.tenantCode = "Tenant code is required.";
  } else if (!TENANT_CODE_REGEX.test(trimmedCode)) {
    errors.tenantCode =
      "Use 3–32 alphanumeric characters, hyphens, or underscores (no spaces).";
  }

  if (!values.fullName.trim()) {
    errors.fullName = "Administrator full name is required.";
  } else if (values.fullName.trim().length < 2) {
    errors.fullName = "Enter your full name.";
  }

  if (!values.email.trim()) {
    errors.email = "Administrator email is required.";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Enter a valid work email address.";
  }

  if (!values.roles.length) {
    errors.roles = "Select at least one role for the primary account.";
  }

  return errors;
}

export function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  hasMinLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumberOrSymbol: boolean;
} {
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumberOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password);

  const checks = [hasMinLength, hasUppercase, hasLowercase, hasNumberOrSymbol].filter(
    Boolean
  ).length as 0 | 1 | 2 | 3 | 4;

  const labels: Record<0 | 1 | 2 | 3 | 4, string> = {
    0: "Too weak",
    1: "Weak",
    2: "Fair",
    3: "Strong",
    4: "Industrial grade",
  };

  return {
    score: checks,
    label: labels[checks],
    hasMinLength,
    hasUppercase,
    hasLowercase,
    hasNumberOrSymbol,
  };
}

export function validateSetNewPasswordForm(values: {
  email: string;
  defaultPassword: string;
  newPassword: string;
  confirmPassword: string;
}): FieldErrors<"email" | "defaultPassword" | "newPassword" | "confirmPassword"> {
  const errors: FieldErrors<
    "email" | "defaultPassword" | "newPassword" | "confirmPassword"
  > = {};

  if (!values.email.trim()) {
    errors.email = "Email is required.";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.defaultPassword) {
    errors.defaultPassword = "Temporary password from your email is required.";
  }

  if (!values.newPassword) {
    errors.newPassword = "New password is required.";
  } else if (values.newPassword.length < 8) {
    errors.newPassword = "New password must be at least 8 characters long.";
  } else if (values.newPassword === values.defaultPassword) {
    errors.newPassword = "New password cannot match your temporary password.";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Please confirm your new password.";
  } else if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}
