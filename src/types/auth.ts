export type UserRole =
  | "SUPER_ADMIN"
  | "PLATFORM_ADMIN"
  | "DEALERSHIP_OWNER"
  | "DEALERSHIP_ADMIN"
  | "SALES_MANAGER"
  | "SALES_EXECUTIVE"
  | "INVENTORY_MANAGER"
  | "ACCOUNTANT";

export interface RoleOption {
  value: UserRole;
  label: string;
  description: string;
}

export const DEALERSHIP_ROLES: RoleOption[] = [
  {
    value: "DEALERSHIP_OWNER",
    label: "Dealership Owner",
    description: "Primary organization owner with full dealership governance",
  },
  {
    value: "DEALERSHIP_ADMIN",
    label: "Dealership Admin",
    description: "Manages staff accounts, tenant settings, and permissions",
  },
  {
    value: "SALES_MANAGER",
    label: "Sales Manager",
    description: "Leads showroom pipeline, quotes, and sales team operations",
  },
  {
    value: "INVENTORY_MANAGER",
    label: "Inventory Manager",
    description: "Oversees vehicle stock, procurement, and yard readiness",
  },
  {
    value: "ACCOUNTANT",
    label: "Accountant",
    description: "Handles invoicing, taxation, and financial reconciliation",
  },
  {
    value: "SALES_EXECUTIVE",
    label: "Sales Executive",
    description: "Customer inquiries, test drives, and deal closing",
  },
];

export interface AppResponseDTO<T = unknown> {
  message: string;
  data: T | null;
  status: string;
  statusCode: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
  timestamp: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  tenantCode: string;
  dealershipName: string;
  email: string;
  fullName: string;
  roles: UserRole[];
}

export interface SetNewPasswordRequest {
  email: string;
  defaultPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface AuthResponse {
  message?: string;
  passwordChangeRequired: boolean;
}

export interface CurrentUserResponse {
  id: string;
  email: string;
  fullName: string;
  tenantId: string | null;
  roles: UserRole[];
}
