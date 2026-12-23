import { ClothImage } from "@/components/ui/cloth-image";

export default function ClothImageDemo() {
  return (
    <div className="grid w-full max-w-2xl justify-items-center">
      <ClothImage src="/art/arches.webp" alt="Pink arches and steps against a blue sky" ratio={0.85} wind={0.5} />
      <p className="text-sm text-muted">Grab the fabric and pull.</p>
    </div>
  );
}
