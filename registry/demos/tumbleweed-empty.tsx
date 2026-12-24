import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TumbleweedEmpty } from "@/components/ui/tumbleweed-empty";

export default function TumbleweedEmptyDemo() {
  return (
    <TumbleweedEmpty title="No invoices yet" description="Send your first one and it shows up here." className="max-w-2xl">
      <Button>
        <Plus aria-hidden className="size-4" /> New invoice
      </Button>
    </TumbleweedEmpty>
  );
}
