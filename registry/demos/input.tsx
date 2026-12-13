import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";

export default function InputDemo() {
  return (
    <form className="flex w-full max-w-sm flex-col gap-4">
      <Field label="Work email" hint="We reply within a day.">
        <Input type="email" placeholder="you@company.com" />
      </Field>
      <Field label="Trade">
        <Input placeholder="Restaurants, law, e-commerce…" />
      </Field>
      <Button type="button" className="w-full">Get in touch</Button>
    </form>
  );
}
