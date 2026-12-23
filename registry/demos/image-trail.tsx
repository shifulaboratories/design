import { Aperture, Camera, Flower2, Mountain, Palette, Sailboat, Sun } from "lucide-react";
import { ImageTrail } from "@/components/ui/image-trail";

// Stand-ins for your own pictures. Swap each one for an <img className="size-full object-cover" />.
const shots = [
  { icon: Mountain, className: "bg-primary text-primary-foreground" },
  { icon: Sun, className: "bg-accent text-accent-foreground" },
  { icon: Camera, className: "bg-surface-2 text-foreground" },
  { icon: Sailboat, className: "bg-success text-background" },
  { icon: Flower2, className: "bg-danger text-background" },
  { icon: Palette, className: "bg-foreground text-background" },
  { icon: Aperture, className: "bg-warning text-background" },
];

export default function ImageTrailDemo() {
  return (
    <ImageTrail
      className="h-[35rem]"
      size={190}
      items={shots.map(({ icon: Icon, className }, i) => (
        <div key={i} className={`flex size-full items-center justify-center ${className}`}>
          <Icon className="size-12" strokeWidth={1.25} />
        </div>
      ))}
    >
      <div className="mt-[27rem] text-center">
        <h2 className="display text-3xl">Seven years of work</h2>
        <p className="mt-2 text-sm text-muted">Move your cursor to flick through it.</p>
      </div>
    </ImageTrail>
  );
}
