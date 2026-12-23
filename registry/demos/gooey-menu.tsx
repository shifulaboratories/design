import { Camera, FileText, Link2, Mic, Pencil } from "lucide-react";
import { GooeyMenu } from "@/components/ui/gooey-menu";

const items = [
  { label: "Note", icon: <Pencil /> },
  { label: "Photo", icon: <Camera /> },
  { label: "File", icon: <FileText /> },
  { label: "Voice", icon: <Mic /> },
  { label: "Link", icon: <Link2 /> },
];

export default function GooeyMenuDemo() {
  return (
    <div className="flex h-80 w-full max-w-md flex-col items-center justify-end pb-16">
      <GooeyMenu label="Create" items={items} defaultOpen />
    </div>
  );
}
