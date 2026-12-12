import type {
  ApiResponse,
  AppResponseDTO,
  AuthResponse,
  CurrentUserResponse,
  LoginRequest,
  RegisterRequest,
  SetNewPasswordRequest,
} from "@/types/auth";

export class AuthApiError extends Error {
  readonly statusCode: number;
  readonly code?: string;

  constructor(message: string, statusCode = 500, code?: string) {
    super(message);
    this.name = "AuthApiError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

const AUTH_BASE_PATH = "/api/v1/auth";

function isAppResponseDTO<T>(payload: unknown): payload is AppResponseDTO<T> {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "statusCode" in payload &&
    "message" in payload
  );
}

function isApiResponse<T>(payload: unknown): payload is ApiResponse<T> {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "success" in payload &&
    "message" in payload
  );
}

function normalizeServerMessage(rawMessage: string | undefined, status: number): string {
  if (!rawMessage) {
    if (status === 401) return "Invalid email or password. Please check your credentials.";
    if (status === 403) return "You do not have permission to perform this action.";
    if (status === 409) return "An account or dealership with these details already exists.";
    if (status >= 500) return "Authentication service is temporarily unavailable. Please try again.";
    return "Unable to process your request. Please try again.";
  }

  const normalizedMap: Record<string, string> = {
    USER_ALREADY_EXISTS: "A user with this email already exists in this dealership.",
    USER_NOT_FOUND: "No account was found for that email address.",
    DEFAULT_PASSWORD_ALREADY_CHANGED: "This account's temporary password has already been updated. Please sign in with your password.",
    INVALID_DEFAULT_PASSWORD: "The temporary password entered does not match our records.",
    TENANT_NOT_FOUND: "The requested dealership workspace could not be found.",
    TENANT_CONTEXT_NOT_FOUND: "Dealership tenant context could not be resolved.",
    ACCESS_DENIED: "You do not have permission to perform this action.",
    "Bad credentials": "Invalid email or password. Please verify your credentials.",
  };

  return normalizedMap[rawMessage] ?? rawMessage;
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${AUTH_BASE_PATH}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new AuthApiError(
      "Unable to reach the authentication service. Please try again.",
      503,
      "NETWORK_ERROR"
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  let parsed: unknown = null;

  if (contentType.includes("application/json")) {
    try {
      parsed = await response.json();
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (isAppResponseDTO(parsed)) {
      throw new AuthApiError(
        normalizeServerMessage(parsed.message, parsed.statusCode || response.status),
        parsed.statusCode || response.status
      );
    }
    if (isApiResponse(parsed)) {
      throw new AuthApiError(
        normalizeServerMessage(parsed.message, response.status),
        response.status
      );
    }
    throw new AuthApiError(normalizeServerMessage(undefined, response.status), response.status);
  }

  if (isAppResponseDTO<T>(parsed)) {
    return (parsed.data ?? (parsed.message as unknown as T)) as T;
  }

  return parsed as T;
}

export const authApi = {
  login(payload: LoginRequest): Promise<AuthResponse> {
    return requestJson<AuthResponse>("/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  register(payload: RegisterRequest): Promise<string> {
    return requestJson<string>("/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  setNewPasswordUsingDefaultPassword(payload: SetNewPasswordRequest): Promise<string> {
    return requestJson<string>("/setNewPasswordUsingDefaultPassword", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getCurrentUser(signal?: AbortSignal): Promise<CurrentUserResponse> {
    return requestJson<CurrentUserResponse>("/me", { signal });
  },

  logout(): Promise<{ serverRevoked: boolean }> {
    return requestJson("/logout", { method: "POST" });
  },
};
