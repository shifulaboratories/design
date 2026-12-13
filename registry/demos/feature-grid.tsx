import { BookOpen, Compass, Hammer, Layers, Palette, Zap } from "lucide-react";
import { FeatureGrid } from "@/components/ui/feature-grid";

export default function FeatureGridDemo() {
  return (
    <FeatureGrid
      eyebrow="What you get"
      title="Everything a small site needs, nothing it does not."
      features={[
        { icon: <Palette />, title: "Theme tokens", description: "Twenty-odd CSS variables. Change them and every component follows." },
        { icon: <Layers />, title: "Copy, don't install", description: "Each component is one file you own. No package to upgrade." },
        { icon: <Zap />, title: "Tailwind v4", description: "Utilities map straight to tokens: bg-surface, rounded-ui, font-display." },
        { icon: <Compass />, title: "Opinionated defaults", description: "Sizes, spacing and type are already decided, so you can just build." },
        { icon: <BookOpen />, title: "Readable source", description: "Short files, plain props, no wrappers around wrappers." },
        { icon: <Hammer />, title: "shadcn compatible", description: "Install any item with the shadcn CLI from a URL." },
      ]}
    />
  );
}
