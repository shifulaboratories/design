import { MeteorField } from "@/components/ui/meteor-field";
import { buttonVariants } from "@/components/ui/button";

export default function MeteorFieldDemo() {
  return (
    <MeteorField className="grid min-h-[680px] place-items-center">
      <div className="flex max-w-2xl flex-col items-center gap-5 px-5 py-16 text-center">
        <h2 className="display text-(length:--type-hero) text-balance">Atlas 4 lands Friday</h2>
        <p className="max-w-md text-base text-foreground">Shared workspaces, offline mode and a new mobile app, all on one night.</p>
        <a href="#remind" className={buttonVariants({ size: "lg" })}>
          Remind me
        </a>
      </div>
    </MeteorField>
  );
}
