import React, { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginView } from "@/components/auth/LoginView";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Eigen dealership workspace by AntiLog.",
};

function LoginSkeleton() {
  return (
    <div className="animate-pulse space-y-5" aria-hidden="true">
      <div className="space-y-2">
        <div className="h-7 w-48 rounded bg-auth-line" />
        <div className="h-4 w-64 rounded bg-auth-raised" />
      </div>
      <div className="space-y-4">
        <div className="h-10 w-full rounded-lg bg-auth-raised" />
        <div className="h-10 w-full rounded-lg bg-auth-raised" />
        <div className="h-10 w-full rounded-lg bg-auth-line" />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthShell mode="login">
      <Suspense fallback={<LoginSkeleton />}>
        <LoginView />
      </Suspense>
    </AuthShell>
  );
}
