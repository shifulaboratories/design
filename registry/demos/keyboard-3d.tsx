import { Keyboard3d } from "@/components/ui/keyboard-3d";

export default function Keyboard3dDemo() {
  return (
    <div className="pt-14 pb-4">
      <Keyboard3d text="Type less. Ship more." description="Click the keyboard, then use your own. Return starts over." />
    </div>
  );
}
