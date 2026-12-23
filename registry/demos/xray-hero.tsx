/* eslint-disable @next/next/no-img-element -- plain images keep the demo easy to copy */
import { XrayHero } from "@/components/ui/xray-hero";
import { buttonVariants } from "@/components/ui/button";

export default function XrayHeroDemo() {
  return (
    <XrayHero
      front={<img src="/heroes/radio.webp" alt="Orange portable radio with a black grille" className="size-full object-cover object-[72%_50%]" />}
      inside={<img src="/heroes/radio-xray.webp" alt="X-ray of the radio: two speakers, a circuit board, three batteries and a tuning coil" className="size-full object-cover object-[72%_50%]" />}
      // The photos never change with the theme, so the text on them has fixed colours too.
      insideText={
        <div className="flex max-w-xs flex-col gap-4 text-white @2xl:max-w-sm">
          <p className="display text-(length:--type-hero)">41 parts inside.</p>
          <p className="leading-relaxed">Every one of them can be replaced with a coin and five minutes.</p>
        </div>
      }
    >
      <div className="flex max-w-xs flex-col items-start gap-4 text-neutral-900 @2xl:max-w-sm">
        <h2 className="display text-(length:--type-hero)">Simple outside.</h2>
        <p className="leading-relaxed">One dial, three buttons and a handle. Move over it to see the rest.</p>
        <a href="#" className={buttonVariants()}>
          Order the R1
        </a>
      </div>
    </XrayHero>
  );
}
