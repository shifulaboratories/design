"use client";

import { KeyRound, Mail, Zap } from "lucide-react";
import { AuthForm } from "@/components/ui/auth-form";

export default function AuthFormDemo() {
  return (
    <div className="flex w-full justify-center rounded-ui border border-border bg-surface px-6 py-10">
      <AuthForm
        brand={{ name: "Northwind", logo: <Zap /> }}
        providers={[
          { id: "sso", label: "Continue with SSO", icon: <KeyRound /> },
          { id: "magic", label: "Email me a sign-in link", icon: <Mail /> },
        ]}
        termsHref="#"
        privacyHref="#"
        onSubmit={async (mode, values) => {
          await new Promise((r) => setTimeout(r, 800));
          if (mode === "sign-in" && values.password !== "correct horse") return "That email and password don't match. Try again or reset your password.";
        }}
      />
    </div>
  );
}
