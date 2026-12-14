import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";

/**
 * Settings page: profile, notifications and plan, stacked in cards.
 * Built from card, input, switch, segmented-control, avatar, button and badge.
 */

const notifications = [
  { label: "New lead assigned to me", hint: "Email and in-app", on: true },
  { label: "Deal moves stage", hint: "In-app only", on: true },
  { label: "Weekly pipeline digest", hint: "Mondays at 8 AM", on: false },
];

export default function SettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-10">
      <div className="flex flex-col gap-1">
        <h1 className="display text-3xl">Settings</h1>
        <p className="text-sm text-muted">Manage your profile, alerts and plan.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>This is how teammates see you.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <Avatar name="Rosa Romero" size={56} />
            <div className="flex flex-col items-start gap-1">
              <p className="font-medium">Rosa Romero</p>
              <Badge tone="success" dot>
                Admin
              </Badge>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name">
              <Input defaultValue="Rosa Romero" />
            </Field>
            <Field label="Work email" hint="Used for sign-in and alerts.">
              <Input type="email" defaultValue="rosa@northwind.co" />
            </Field>
          </div>
        </CardContent>
        <CardFooter className="justify-end">
          <Button variant="ghost" size="sm">Cancel</Button>
          <Button size="sm">Save profile</Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
          <CardDescription>Choose what reaches you, and when.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col divide-y divide-border">
          {notifications.map((n) => (
            <div key={n.label} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div>
                <p className="text-sm">{n.label}</p>
                <p className="text-xs text-muted">{n.hint}</p>
              </div>
              <Switch defaultChecked={n.on} label={n.label} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Plan</CardTitle>
            <Badge tone="accent">Team · 8 seats</Badge>
          </div>
          <CardDescription>Switch billing period at any time. Changes apply at renewal.</CardDescription>
        </CardHeader>
        <CardContent>
          <SegmentedControl
            defaultValue="annual"
            options={[
              { value: "monthly", label: "Monthly" },
              { value: "annual", label: "Annual · save 20%" },
            ]}
          />
        </CardContent>
        <CardFooter className="justify-between">
          <p className="text-xs text-muted">Renews March 1 · $480 / year</p>
          <Button variant="outline" size="sm">Manage seats</Button>
        </CardFooter>
      </Card>
    </div>
  );
}
