import { ArrowRight } from "lucide-react";
import { Button, TileButton } from "@/components/ui/button";

export default function ButtonDemo() {
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button>
          See the work <ArrowRight className="size-3.5" />
        </Button>
        <Button variant="accent">Get in touch</Button>
        <Button variant="outline">How it works</Button>
        <Button variant="ghost">Skip</Button>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button size="sm">Small</Button>
        <Button size="md">Medium</Button>
        <Button size="lg">Large</Button>
        <Button disabled>Disabled</Button>
      </div>
      <TileButton className="mt-2">Book a site visit</TileButton>
    </div>
  );
}
