import { IronFilings } from "@/components/ui/iron-filings";

export default function IronFilingsDemo() {
  return (
    <IronFilings className="min-h-[38rem]">
      <h2 className="display text-[clamp(2.25rem,13cqi,7rem)] leading-[0.95]">Opposites sell</h2>
      <p className="mx-auto mt-5 max-w-sm text-base">Drag a magnet. Bring two ends together and see who gives in.</p>
    </IronFilings>
  );
}
