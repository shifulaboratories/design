import { GlassShapes } from "@/components/ui/glass-shapes";

export default function GlassShapesDemo() {
  return <GlassShapes text={"Look closer.\nThen ship it."} shapes={["ring", "orb", "cube"]} as="h3" className="h-[30rem]" />;
}
