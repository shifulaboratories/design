import { Pause, SkipBack, SkipForward } from "lucide-react";
import { LiquidGlass } from "@/components/ui/liquid-glass";

const control = "grid size-10 place-items-center rounded-full transition-colors hover:bg-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function LiquidGlassDemo() {
  return (
    <div className="relative isolate h-[460px] w-full max-w-3xl overflow-hidden rounded-ui">
      {/* Any photo, video or artwork works here. The glass bends whatever it floats over. */}
      <svg aria-hidden viewBox="0 0 768 460" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-10 size-full">
        <defs>
          <linearGradient id="lg-sky" x2="0" y2="1">
            <stop stopColor="#1b1464" />
            <stop offset="0.45" stopColor="#c2307a" />
            <stop offset="0.78" stopColor="#ff8a3d" />
            <stop offset="1" stopColor="#ffd36b" />
          </linearGradient>
          <linearGradient id="lg-sun" x2="0" y2="1">
            <stop stopColor="#fff3b0" />
            <stop offset="1" stopColor="#ff5a1f" />
          </linearGradient>
        </defs>
        <rect width="768" height="460" fill="url(#lg-sky)" />
        <circle cx="384" cy="236" r="150" fill="url(#lg-sun)" />
        {Array.from({ length: 9 }, (_, i) => (
          <path
            key={i}
            d={`M0 ${262 + i * 24} C 150 ${222 + i * 27}, 260 ${306 + i * 20}, 400 ${262 + i * 24} S 640 ${218 + i * 28}, 768 ${268 + i * 23} V460 H0 Z`}
            fill={["#7b2d8b", "#5a2a86", "#ff6b4a", "#432678", "#2f2168", "#ffb35c", "#241b58", "#1a1547", "#110e33"][i]}
          />
        ))}
        {Array.from({ length: 26 }, (_, i) => (
          <circle key={i} cx={(i * 149) % 768} cy={(i * 61) % 190} r={1 + (i % 3) * 0.7} fill="#fff" opacity={0.75} />
        ))}
      </svg>
      <LiquidGlass drag label="Now playing. Move with the arrow keys." className="absolute top-[118px] left-1/2 -ml-[150px] w-[300px] p-7">
        <p className="text-sm">Now playing</p>
        <p className="display mt-2 text-3xl">Night Swim</p>
        <p className="mt-1.5 text-sm">Ana Ruiz, from the album Tides</p>
        <div className="mt-6 flex items-center gap-3 text-xs tabular-nums">
          1:42
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/20">
            <div className="h-full w-[46%] rounded-full bg-foreground" />
          </div>
          3:38
        </div>
        <div className="mt-3 flex justify-center gap-4">
          <button type="button" aria-label="Previous" className={control}>
            <SkipBack aria-hidden className="size-5 fill-current" />
          </button>
          <button type="button" aria-label="Pause" className={control}>
            <Pause aria-hidden className="size-6 fill-current" />
          </button>
          <button type="button" aria-label="Next" className={control}>
            <SkipForward aria-hidden className="size-5 fill-current" />
          </button>
        </div>
      </LiquidGlass>
    </div>
  );
}
