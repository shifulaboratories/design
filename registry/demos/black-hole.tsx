import { BlackHole } from "@/components/ui/black-hole";

export default function BlackHoleDemo() {
  return (
    <BlackHole center={[0.5, 0.42]} className="min-h-[38rem] place-items-end justify-items-center">
      <div className="flex max-w-xl flex-col items-center gap-2 text-center">
        <h3 className="display text-(length:--type-title)">Past the point of no return</h3>
        <p>Drag to orbit it.</p>
      </div>
    </BlackHole>
  );
}
