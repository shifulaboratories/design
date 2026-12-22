"use client";

import { KeyRound, Zap } from "lucide-react";
import { AuthForm, AuthSplit } from "@/components/ui/auth-form";

export default function AuthFormDemo() {
  return (
    <div className="w-full overflow-hidden rounded-ui border border-border">
      <AuthSplit
        className="min-h-[640px]"
        brand={{ name: "Northwind", logo: <Zap />, href: "#" }}
        quote={{
          text: "We moved our whole pipeline over in an afternoon, and the team actually logs their calls now.",
          name: "Ana Ruiz",
          role: "Head of Sales, Lumen",
        }}
        points={["Free for 14 days", "No card needed", "Cancel any time"]}
        footer="© 2026 Northwind Labs"
      >
        <AuthForm
          providers={[{ id: "sso", label: "Continue with SSO", icon: <KeyRound /> }]}
          termsHref="#"
          privacyHref="#"
          onSubmit={async (mode, values) => {
            await new Promise((r) => setTimeout(r, 800));
            if (mode === "sign-in" && values.password !== "correct horse") return "That email and password don't match. Try again or reset your password.";
          }}
        />
      </AuthSplit>
    </div>
  );
}
