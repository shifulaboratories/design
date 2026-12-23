import { Button } from "@/components/ui/button";
import { FlashlightPassword } from "@/components/ui/flashlight-password";
import { Field, Input } from "@/components/ui/input";

export default function FlashlightPasswordDemo() {
  return (
    <form className="w-full max-w-sm rounded-ui border border-border bg-surface p-6 shadow-ui" aria-label="Sign in">
      <p className="display text-2xl">Welcome back</p>
      <div className="mt-5 space-y-5">
        <Field label="Email">
          <Input type="email" name="email" defaultValue="ana@northwind.co" autoComplete="email" />
        </Field>
        <FlashlightPassword label="Password" name="password" defaultValue="paper-lantern-42" hint="Open the eye, then point at the letters" />
        <Button type="button" size="lg" className="w-full">
          Sign in
        </Button>
      </div>
    </form>
  );
}
