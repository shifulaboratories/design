import { SwingingLamp } from "@/components/ui/swinging-lamp";

export default function SwingingLampDemo() {
  return (
    <SwingingLamp>
      <h2 className="display text-[clamp(2.25rem,13cqi,8rem)] leading-[0.95]">Made after dark</h2>
      <p className="mx-auto mt-5 max-w-md text-base">Throw the lamp. Click it to switch it off.</p>
    </SwingingLamp>
  );
}
