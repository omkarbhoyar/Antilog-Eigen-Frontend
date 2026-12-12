import React from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupView } from "@/components/auth/SignupView";

export const metadata: Metadata = {
  title: "Create Dealership Account",
  description: "Register a new dealership tenant and administrator in Eigen by AntiLog.",
};

export default function SignupPage() {
  return (
    <AuthShell mode="signup">
      <SignupView />
    </AuthShell>
  );
}
