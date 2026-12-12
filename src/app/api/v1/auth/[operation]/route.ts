import { NextRequest, NextResponse } from "next/server";
import type { AppResponseDTO } from "@/types/auth";

const apiPath = "/api/v1/auth/";
const sessionCookie = "eigen_session";
const formOperations = new Set(["login", "register", "setNewPasswordUsingDefaultPassword"]);

type RouteContext = { params: Promise<{ operation: string }> };
type BackendLogin = {
  accessToken?: string;
  passwordChangeRequired?: boolean;
  message?: string;
};

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function failure(message: string, status: number) {
  return json({ message, statusCode: status }, status);
}

function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(sessionCookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: apiPath,
    ...(token ? {} : { maxAge: 0 }),
  });
}

async function callBackend(operation: string, method: string, body?: string, token?: string) {
  const backendOrigin = process.env.BACKEND_URL ?? "http://127.0.0.1:8080";
  try {
    const response = await fetch(new URL(apiPath + operation, backendOrigin), {
      method,
      body,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status >= 500) {
      return { status: 502, data: { message: "Authentication service is temporarily unavailable." } };
    }
    const data: unknown = await response.json().catch(() => null);
    if (response.ok && data === null && operation !== "logout") {
      return { status: 502, data: { message: "Unexpected authentication service response." } };
    }
    return { status: response.status, data };
  } catch {
    return { status: 503, data: { message: "Authentication service is temporarily unavailable." } };
  }
}

function isSameOrigin(request: NextRequest) {
  const origin = process.env.APP_ORIGIN || request.nextUrl.origin;
  return request.headers.get("origin") === origin;
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { operation } = await params;
  if (operation !== "me") return failure("Not found.", 404);

  const token = request.cookies.get(sessionCookie)?.value;
  if (!token) return failure("Sign in to continue.", 401);

  const result = await callBackend(operation, "GET", undefined, token);
  const response = json(result.data, result.status);
  if (result.status === 401 || result.status === 403) setSessionCookie(response, "");
  return response;
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const { operation } = await params;
  if (operation !== "logout" && !formOperations.has(operation)) return failure("Not found.", 404);
  if (!isSameOrigin(request)) return failure("Request origin is not allowed.", 403);

  if (operation === "logout") {
    const token = request.cookies.get(sessionCookie)?.value;
    const result = token ? await callBackend(operation, "POST", undefined, token) : null;
    const serverRevoked = !result || result.status === 200 || result.status === 401;
    const response = json({ serverRevoked });
    setSessionCookie(response, "");
    return response;
  }

  if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") {
    return failure("Expected a JSON request.", 415);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return failure("Invalid JSON request.", 400);
  }
  const result = await callBackend(operation, "POST", JSON.stringify(body));
  if (result.status >= 400 || operation !== "login") return json(result.data, result.status);

  const login = (result.data as AppResponseDTO<BackendLogin> | null)?.data;
  if (login?.passwordChangeRequired === true) {
    return json({ passwordChangeRequired: true, message: login.message });
  }
  if (typeof login?.accessToken !== "string" || !login.accessToken) {
    return failure("Authentication did not return a session.", 502);
  }
  const response = json({ passwordChangeRequired: false });
  setSessionCookie(response, login.accessToken);
  return response;
}
