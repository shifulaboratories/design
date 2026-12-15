"use client";

import { Zap } from "lucide-react";
import { AuthForm } from "@/components/ui/auth-form";
import { AuthSplit } from "@/components/ui/auth-split";

export default function AuthSplitDemo() {
  return (
    <div className="w-full overflow-hidden rounded-ui border border-border">
      <AuthSplit
        className="min-h-[680px]"
        brand={{ name: "Northwind", logo: <Zap />, href: "#" }}
        quote={{
          text: "We moved our whole pipeline over in an afternoon, and the team actually logs their calls now.",
          name: "Ana Ruiz",
          role: "Head of Sales, Lumen",
        }}
        points={["Free for 14 days", "No card needed", "Cancel any time"]}
        footer="© 2026 Northwind Labs"
      >
        <AuthForm defaultMode="sign-up" termsHref="#" onSubmit={() => new Promise((r) => setTimeout(r, 800))} />
      </AuthSplit>
    </div>
  );
}
