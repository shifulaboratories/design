"use client";

import { Bell, CreditCard, Lock, User } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SettingsLayout, SettingsRow, SettingsSection } from "@/components/ui/settings-layout";
import { Switch } from "@/components/ui/switch";

export default function SettingsLayoutDemo() {
  return (
    <div className="w-full max-w-4xl rounded-ui border border-border bg-background p-[clamp(1rem,4cqi,1.5rem)]">
      <SettingsLayout
        title="Settings"
        description="Manage your profile, notifications and security."
        sections={[
          {
            id: "profile",
            label: "Profile",
            icon: <User />,
            content: (
              <div className="flex flex-col gap-5">
                <SettingsSection
                  title="Profile"
                  description="This is how teammates see you."
                  footer={
                    <button type="button" className={buttonVariants({ size: "sm" })}>
                      Save changes
                    </button>
                  }
                >
                  <SettingsRow label="Full name" htmlFor="set-name">
                    <Input id="set-name" defaultValue="Priya Desai" className="@md:w-64" />
                  </SettingsRow>
                  <SettingsRow label="Email" description="Used to sign in and for receipts." htmlFor="set-email">
                    <Input id="set-email" type="email" defaultValue="priya@lumen.dev" className="@md:w-64" />
                  </SettingsRow>
                  <SettingsRow label="Weekly summary" description="A Monday email with last week's numbers.">
                    <Switch label="Weekly summary" defaultChecked />
                  </SettingsRow>
                </SettingsSection>
                <SettingsSection
                  tone="danger"
                  title="Delete account"
                  description="Removes your profile and signs you out everywhere. Workspaces you own move to another admin."
                >
                  <SettingsRow label="Delete my account">
                    <button type="button" className={buttonVariants({ variant: "outline", size: "sm", className: "text-danger" })}>
                      Delete account
                    </button>
                  </SettingsRow>
                </SettingsSection>
              </div>
            ),
          },
          {
            id: "notifications",
            label: "Notifications",
            icon: <Bell />,
            content: (
              <SettingsSection title="Notifications" description="Pick what reaches you and where." footer="Changes save automatically">
                <SettingsRow label="Mentions" description="When someone @mentions you.">
                  <Switch label="Mentions" defaultChecked />
                </SettingsRow>
                <SettingsRow label="Deal updates" description="Stage changes on deals you own.">
                  <Switch label="Deal updates" defaultChecked />
                </SettingsRow>
                <SettingsRow label="Product news" description="A monthly note about what's new.">
                  <Switch label="Product news" />
                </SettingsRow>
              </SettingsSection>
            ),
          },
          {
            id: "security",
            label: "Security",
            icon: <Lock />,
            content: (
              <SettingsSection title="Security" description="Keep your account safe.">
                <SettingsRow label="Two-step sign in" description="Ask for a code from your authenticator app.">
                  <Switch label="Two-step sign in" />
                </SettingsRow>
              </SettingsSection>
            ),
          },
          { id: "billing", label: "Billing", icon: <CreditCard />, content: <SettingsSection title="Billing" description="Plan, invoices and payment method."><SettingsRow label="Plan">Growth · 8 seats</SettingsRow></SettingsSection> },
        ]}
      />
    </div>
  );
}
