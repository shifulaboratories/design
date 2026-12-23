import { EmbroideredPatch } from "@/components/ui/embroidered-patch";

const moon = "M62 14a30 30 0 1 0 24 47 25 25 0 0 1-24-47z";
const waves =
  "M8 67c7 0 7-6 14-6s7 6 14 6 7-6 14-6 7 6 14 6 7-6 14-6 7 6 14 6v10c-7 0-7-6-14-6s-7 6-14 6-7-6-14-6-7 6-14 6-7-6-14-6-7 6-14 6z M20 85c5 0 5-5 10-5s5 5 10 5 5-5 10-5 5 5 10 5 5-5 10-5 5 5 10 5v9c-5 0-5-5-10-5s-5 5-10 5-5-5-10-5-5 5-10 5-5-5-10-5-5 5-10 5z";
const stars = "M26 16l3 8 8 3-8 3-3 8-3-8-8-3 8-3z M74 36l2 5 5 2-5 2-2 5-2-5-5-2 5-2z";

export default function EmbroideredPatchDemo() {
  return (
    <figure className="grid w-full max-w-md justify-items-center gap-3">
      <EmbroideredPatch
        label="Night Swim Club patch: a moon and stars over waves"
        viewBox="0 0 100 100"
        fill={0.74}
        fabric="#172554"
        edge="#f4b740"
        layers={[
          { path: moon, color: "#ffe9b0", angle: 32 },
          { path: stars, color: "#ffffff", angle: 90 },
          { path: waves, color: "#4cc3e8", angle: 78 },
        ]}
      />
      <figcaption className="text-center text-foreground">Night Swim Club, member since 2026</figcaption>
    </figure>
  );
}
