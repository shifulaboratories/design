import { SmokeWord } from "@/components/ui/smoke-word";

export default function SmokeWordDemo() {
  return (
    <SmokeWord text="Midnight" className="min-h-[30rem] rounded-none!">
      <p className="mb-4 text-sm">Doors at ten. Blow on it while you wait.</p>
    </SmokeWord>
  );
}
