import { MagnifyingLens } from "@/components/ui/magnifying-lens";

const facts = [
  "Hull: 118 planks of larch, steamed and bent by hand",
  "Sail: 41 square metres, stitched in one long week",
  "Rope: 640 metres, and every end is whipped",
  "Nails: 3,204 copper nails, one of them bent",
  "Varnish: nine coats, sanded between each",
  "Keel: one oak trunk, felled in the winter of 2019",
  "Compass: older than anyone who has sailed her",
  "Name: chosen by a seven year old",
  "Ballast: two tonnes of river stone",
  "Lamp: runs on oil, smells of Sundays",
  "Anchor: found, cleaned, never explained",
  "Bunks: four, and you will want the one by the hatch",
];

export default function MagnifyingLensDemo() {
  return (
    <MagnifyingLens start={{ x: 0.36, y: 0.56 }} size={280} zoom={1.9} className="w-full">
      <div className="flex flex-col gap-8 px-[clamp(1.25rem,6cqi,3.5rem)] py-14">
        <h2 className="display text-[clamp(2.5rem,18cqi,11rem)] leading-[0.86]">
          Look
          <br />
          <span className="text-accent">closer.</span>
        </h2>
        <ul className="columns-[11rem] gap-6 text-[0.625rem] leading-[1.7]">
          {facts.map((fact) => (
            <li key={fact} className="break-inside-avoid border-b border-border py-1">
              {fact}
            </li>
          ))}
        </ul>
      </div>
    </MagnifyingLens>
  );
}
