import { Crop, Eraser, Hand, PaintBucket, Pencil, Type } from "lucide-react";
import { RadialMenu } from "@/components/ui/radial-menu";

const tools = [
  { label: "Draw", icon: <Pencil /> },
  { label: "Text", icon: <Type /> },
  { label: "Fill", icon: <PaintBucket /> },
  { label: "Move", icon: <Hand /> },
  { label: "Crop", icon: <Crop /> },
  { label: "Erase", icon: <Eraser /> },
];

export default function RadialMenuDemo() {
  return <RadialMenu label="Tools" items={tools} size={320} defaultOpen />;
}
