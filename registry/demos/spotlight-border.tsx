import { GitBranch, Lock, Radio, Timer, Users, Zap } from "lucide-react";
import { SpotlightBorder } from "@/components/ui/spotlight-border";

const features = [
  { icon: Zap, title: "Instant sync", text: "Changes reach every tool in under a second." },
  { icon: Lock, title: "Private by default", text: "Your data stays in your own workspace." },
  { icon: GitBranch, title: "Version history", text: "Undo any change, even from last month." },
  { icon: Users, title: "Shared views", text: "One link shows the whole team the same page." },
  { icon: Radio, title: "Live alerts", text: "Know the moment a deal moves or stalls." },
  { icon: Timer, title: "Scheduled runs", text: "Reports are ready before you log in." },
];

const rest: ([string, string] | undefined)[] = [undefined, ["100%", "100%"], ["0%", "100%"], undefined, ["100%", "0%"], ["0%", "0%"]];

export default function SpotlightBorderDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))]">
      {features.map(({ icon: Icon, title, text }, i) => (
        <SpotlightBorder key={title} rest={rest[i]}>
          <Icon aria-hidden className="size-5 text-foreground" />
          <h3 className="mt-6 text-sm font-semibold">{title}</h3>
          <p className="mt-1 text-sm text-muted">{text}</p>
        </SpotlightBorder>
      ))}
    </div>
  );
}
