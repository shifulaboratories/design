import { CalendarCheck } from "lucide-react";
import { TileButton, TileButtonIcon, tileButtonClassName } from "@/components/ui/tile-button";

export default function TileButtonDemo() {
  return (
    <div className="flex flex-col items-center gap-8 py-6">
      <div className="flex flex-wrap items-center justify-center gap-5">
        <TileButton size="sm">Get a quote</TileButton>
        <TileButton>Book a site visit</TileButton>
        <TileButton size="lg">Start free trial</TileButton>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-5">
        <TileButton icon={<CalendarCheck />}>Pick a time</TileButton>
        <a href="#pricing" className={tileButtonClassName({ size: "md" })}>
          See pricing
          <TileButtonIcon size="md" />
        </a>
      </div>
    </div>
  );
}
