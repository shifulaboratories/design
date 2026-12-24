"use client";
/**
 * MeaningMap: search shown as a flight through a galaxy of documents. Things that mean the same sit together, and a question lights up whatever is closest.
 *
 * Use when: AI search over files, notes or tickets should show why results belong together, not just list them.
 *
 * Usage:
 * ```tsx
 * <MeaningMap
 *   documents={[{ id: "1", title: "Refund policy", group: "Support", at: [0.2, 0.4, -0.1] }]}
 *   searches={[{ text: "customer wants money back", at: [0.25, 0.35, 0] }]}
 *   onSearch={async (text) => project(await embed(text))}
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, damp, lerp } from "@/lib/motion";
import { Scene, alpha, begin2d, mix, rotate, seeded, type SceneColor, type SceneSetup } from "@/lib/scene";

export type MapPoint = [x: number, y: number, z: number];
export type MapDocument = {
  id: string;
  title: string;
  /** Documents in a group share a colour and a label. */
  group: string;
  /** Where its embedding lands after projecting to three numbers, each from about -1 to 1. */
  at: MapPoint;
  href?: string;
};
export type MapSearch = { text: string; at: MapPoint };

export type MeaningMapProps = {
  documents: MapDocument[];
  /** Ready-made questions. The first one runs on arrival. */
  searches?: MapSearch[];
  /** Turns typed words into a point on the map. The search box shows only when this is set. */
  onSearch?: (text: string) => MapPoint | Promise<MapPoint>;
  /** How many results to light up. */
  results?: number;
  className?: string;
};

const between = (a: MapPoint, b: MapPoint) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Closest documents first, with a score out of 100. */
function nearest(documents: MapDocument[], at: MapPoint, count: number) {
  return documents
    .map((document, index) => ({ document, index, score: Math.round(100 * Math.exp(-0.55 * between(document.at, at))) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count);
}

/** Walks around the colour wheel, so groups differ but still belong to the theme. */
function shiftHue({ rgb }: SceneColor, turn: number): SceneColor {
  const c = Math.cos(turn), s = Math.sin(turn), k = 0.57735;
  const [r, g, b] = rgb;
  const even = k * k * (r + g + b) * (1 - c);
  const out = [r * c + k * (b - g) * s + even, g * c + k * (r - b) * s + even, b * c + k * (g - r) * s + even].map((v) => clamp(v)) as SceneColor["rgb"];
  return { css: alpha({ css: "", rgb: out }, 1), rgb: out };
}

function createMap(documents: MapDocument[], groups: string[]) {
  let query: { at: MapPoint; hits: number[]; since: number } | null = null;
  let hot = -1;
  let clock = 0;
  let redraw = () => {};
  const random = seeded(11);
  const centres = groups.map((g) => {
    const own = documents.filter((d) => d.group === g);
    return [0, 1, 2].map((k) => own.reduce((sum, d) => sum + d.at[k], 0) / own.length) as MapPoint;
  });
  const bell = () => (random() + random() + random() - 1.5) / 1.5;
  // Dust: most of it gathers round the groups, the rest drifts between them.
  const dust = Array.from({ length: 1500 }, (_, i) => {
    const group = i % (groups.length + 1);
    const c = centres[group];
    const at: MapPoint = c ? [c[0] + bell() * 0.62, c[1] + bell() * 0.48, c[2] + bell() * 0.62] : [bell() * 2, bell() * 1.3, bell() * 2];
    return { at, group: c ? group : -1, size: 1 + random() ** 3 * 2.2, twinkle: random() * 7 };
  });

  const setup: SceneSetup = (canvas, root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    const target: MapPoint = [0, 0, 0];
    let zoom = 1;
    let yaw = 0;
    const glow = documents.map(() => 0);
    return {
      draw(f) {
        begin2d(ctx, f);
        clock = f.time;
        const { width: w, height: h, colors } = f;
        const dark = colors.foreground.rgb[1] > colors.background.rgb[1];
        const ease = (a: number, b: number, speed: number) => (f.still ? b : damp(a, b, speed, f.dt));
        const age = query ? (f.still ? 9 : f.time - query.since) : -1;
        const arrive = query ? clamp(age / 0.9) : 0;
        for (let k = 0; k < 3; k++) target[k] = ease(target[k], query ? query.at[k] * 0.78 : 0, 2.6);
        zoom = ease(zoom, query ? 1.16 : 1, 2.2);
        if (query && !f.still) yaw += f.dt * 0.05;
        const lens = 3.4;
        const scale = Math.min(w * 0.42, h * 0.52) * zoom;
        const look = f.yaw + yaw;
        const project = (p: MapPoint) => {
          const [x, y, z] = rotate(p[0] - target[0], p[1] - target[1], p[2] - target[2], look, f.pitch);
          const near = lens / Math.max(0.35, lens - z);
          return [w / 2 + x * near * scale, h / 2 - y * near * scale, near, z] as const;
        };
        const hues = groups.map((_, i) => mix(shiftHue(colors.accent, (i / groups.length) * Math.PI * 2), colors.foreground, dark ? 0.12 : 0.18));

        // Clouds of colour behind each group.
        centres.forEach((c, i) => {
          const [x, y, near] = project(c);
          const size = scale * 0.72 * near;
          const cloud = ctx.createRadialGradient(x, y, 0, x, y, size);
          cloud.addColorStop(0, alpha(hues[i], dark ? 0.2 : 0.14));
          cloud.addColorStop(1, alpha(hues[i], 0));
          ctx.fillStyle = cloud;
          ctx.fillRect(x - size, y - size, size * 2, size * 2);
        });

        // The question's ripple lights the dust it passes.
        const wave = query ? age * 1.25 - 0.7 : -9;
        for (const d of dust) {
          const [x, y, near, z] = project(d.at);
          if (x < 0 || y < 0 || x > w || y > h) continue;
          const lit = query ? Math.exp(-(((between(d.at, query.at) - wave) / 0.13) ** 2)) * clamp(2.4 - wave) : 0;
          const shine = 0.75 + 0.25 * Math.sin(f.time * 1.5 + d.twinkle);
          const size = d.size * near * (1 + lit * 1.4);
          ctx.fillStyle = alpha(d.group < 0 ? colors.muted : hues[d.group], clamp((0.62 + z * 0.3) * shine + lit * 0.8, 0.1, 1));
          if (size < 2.2) ctx.fillRect(x - size / 2, y - size / 2, size, size);
          else {
            ctx.beginPath();
            ctx.arc(x, y, size / 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (query) {
          const [x, y, near] = project(query.at);
          // It drops in from above, then rings go out.
          const fall = 1 - (1 - arrive) ** 3;
          const top = lerp(-40, y, fall);
          const beam = ctx.createLinearGradient(0, top - 190, 0, top);
          beam.addColorStop(0, alpha(colors.accent, 0));
          beam.addColorStop(1, alpha(colors.accent, 0.75 * (1 - clamp((age - 0.9) / 1.2)) + 0.12));
          ctx.fillStyle = beam;
          ctx.fillRect(x - 1, top - 190, 2, 190);
          for (let k = 0; k < 3; k++) {
            const u = f.still ? (k + 1) / 3.6 : ((age - 0.8) * 0.42 + k / 3) % 1;
            if (age < 0.8 || u < 0) continue;
            ctx.beginPath();
            ctx.ellipse(x, y, u * scale * 0.62 * near, u * scale * 0.62 * near * Math.max(0.24, Math.abs(Math.sin(f.pitch))), 0, 0, Math.PI * 2);
            ctx.strokeStyle = alpha(colors.accent, (1 - u) * 0.5);
            ctx.lineWidth = 1.25;
            ctx.stroke();
          }
          query.hits.forEach((hit, rank) => {
            const grow = clamp((age - 0.95 - rank * 0.13) / 0.5);
            if (!grow) return;
            const [dx, dy] = project(documents[hit].at);
            const lift = Math.min(60, Math.hypot(dx - x, dy - y) * 0.3);
            ctx.beginPath();
            for (let k = 0; k <= 20; k++) {
              const t = (k / 20) * grow;
              const px = lerp(x, dx, t), py = lerp(y, dy, t) - Math.sin(t * Math.PI) * lift;
              if (k) ctx.lineTo(px, py);
              else ctx.moveTo(px, py);
            }
            ctx.strokeStyle = alpha(colors.accent, hot === hit ? 1 : 0.62 - rank * 0.06);
            ctx.lineWidth = hot === hit ? 2.5 : 1.5;
            ctx.stroke();
            if (!f.still) {
              const t = (f.time * 0.7 + rank * 0.23) % 1;
              if (t < grow) {
                ctx.beginPath();
                ctx.arc(lerp(x, dx, t), lerp(y, dy, t) - Math.sin(t * Math.PI) * lift, 2.2, 0, Math.PI * 2);
                ctx.fillStyle = colors.accent.css;
                ctx.fill();
              }
            }
          });
          ctx.beginPath();
          ctx.arc(x, top, 13, 0, Math.PI * 2);
          ctx.fillStyle = alpha(colors.accent, 0.22);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x, top, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = colors.accent.css;
          ctx.fill();
        }

        documents.forEach((d, i) => {
          const rank = query ? query.hits.indexOf(i) : -1;
          glow[i] = ease(glow[i], hot === i ? 1.4 : rank >= 0 && age > 1.1 + rank * 0.13 ? 1 : 0, 9);
          const [x, y, near, z] = project(d.at);
          const size = (3 + glow[i] * 2.6) * near;
          const hue = hues[groups.indexOf(d.group)];
          if (glow[i] > 0.02) {
            ctx.beginPath();
            ctx.arc(x, y, size * 2.6, 0, Math.PI * 2);
            ctx.fillStyle = alpha(hue, 0.2 * glow[i]);
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(x, y, size, 0, Math.PI * 2);
          ctx.fillStyle = alpha(hue, clamp(0.72 + z * 0.3, 0.35, 1));
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = colors.background.css;
          ctx.stroke();
        });

        // Names, nearest result first, skipping any that would cover another.
        const taken: number[][] = [];
        const names = [...root.querySelectorAll<HTMLElement>("[data-name]")];
        const rank = (el: HTMLElement) => {
          if (el.dataset.name === "query") return -2;
          const i = Number(el.dataset.name);
          return Number.isNaN(i) ? 99 : i === hot ? -1 : query && query.hits.includes(i) ? query.hits.indexOf(i) : 999;
        };
        for (const el of names.sort((a, b) => rank(a) - rank(b))) {
          const key = el.dataset.name!;
          const group = key.startsWith("group:") ? groups.indexOf(key.slice(6)) : -1;
          const i = Number(key);
          let point: readonly number[] | null = null;
          let show = 0;
          if (key === "query") {
            if (query) point = project(query.at);
            show = clamp((age - 0.7) * 3);
          } else if (group >= 0) {
            point = project([centres[group][0], centres[group][1] + 0.42, centres[group][2]]);
            show = query ? 0.0 : 1;
          } else if (rank(el) < 99) {
            point = project(documents[i].at);
            show = i === hot ? 1 : clamp((age - 1.2 - rank(el) * 0.13) * 3);
          }
          const wide = el.offsetWidth, tall = el.offsetHeight;
          let hide = !point || show <= 0;
          if (point && !hide) {
            const x = clamp(point[0] - wide / 2, 6, w - wide - 6);
            const spots = key === "query" ? [point[1] + 18] : [point[1] - tall - 10, point[1] + 10];
            const y = spots.find((t) => t > 4 && t + tall < h - 4 && !taken.some(([l, u, r, b]) => x < r + 4 && x + wide > l - 4 && t < b + 3 && t + tall > u - 3));
            if (y === undefined) hide = true;
            else {
              taken.push([x, y, x + wide, y + tall]);
              el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
            }
          }
          el.style.visibility = hide ? "hidden" : "visible";
          el.style.opacity = String(show);
        }
      },
    };
  };
  return {
    setup,
    ask(at: MapPoint, hits: number[]) {
      query = { at, hits, since: clock };
      redraw();
    },
    point(i: number) {
      hot = i;
      redraw();
    },
  };
}

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function MeaningMap({ documents, searches = [], onSearch, results = 5, className }: MeaningMapProps) {
  const [asked, setAsked] = React.useState<MapSearch | null>(searches[0] ?? null);
  const [typed, setTyped] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const groups = React.useMemo(() => [...new Set(documents.map((d) => d.group))], [documents]);
  const map = React.useMemo(() => createMap(documents, groups), [documents, groups]);
  const hits = React.useMemo(() => (asked ? nearest(documents, asked.at, results) : []), [documents, asked, results]);

  React.useEffect(() => {
    if (asked) map.ask(asked.at, hits.map((h) => h.index));
  }, [map, asked, hits]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = typed.trim();
    if (!text || !onSearch || busy) return;
    setBusy(true);
    try {
      setAsked({ text, at: await onSearch(text) });
      setTyped("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Search by meaning" className={cn("@container w-full max-w-5xl text-foreground", className)}>
      <div className="grid gap-4 @3xl:grid-cols-[minmax(0,1fr)_18rem]">
        <Scene
          setup={map.setup}
          drag
          spin={0.05}
          yaw={0.5}
          pitch={0.32}
          maxPitch={1.1}
          label="Map of documents by meaning. Drag or use the arrow keys to look around."
          className="aspect-square w-full overflow-clip rounded-ui border border-border bg-background @md:aspect-[4/3] @3xl:aspect-auto @3xl:min-h-120"
        >
          <div aria-hidden className="pointer-events-none text-xs font-medium whitespace-nowrap">
            {asked && <span data-name="query" className="absolute top-0 left-0 max-w-60 truncate rounded-[calc(var(--radius)*0.6)] bg-primary px-2.5 py-1 text-primary-foreground">{asked.text}</span>}
            {documents.map((d, i) => (
              <span key={d.id} data-name={i} className="invisible absolute top-0 left-0 max-w-44 truncate rounded-[calc(var(--radius)*0.6)] border border-border bg-surface px-2 py-0.5">{d.title}</span>
            ))}
            {groups.map((g) => (
              <span key={g} data-name={`group:${g}`} className="invisible absolute top-0 left-0 text-sm font-semibold">{g}</span>
            ))}
          </div>
        </Scene>

        <div className="flex min-w-0 flex-col gap-3">
          {onSearch && (
            <form onSubmit={submit} className="relative">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                aria-label="Ask in your own words"
                placeholder="Ask in your own words"
                className={cn("h-11 w-full rounded-control border border-border bg-surface pr-12 pl-10 text-base text-foreground placeholder:text-muted @3xl:text-sm", ring)}
              />
              <button type="submit" aria-label="Search" disabled={busy} className={cn("absolute top-1.5 right-1.5 grid size-8 cursor-pointer place-items-center rounded-control bg-primary text-primary-foreground transition-opacity motion-reduce:transition-none hover:opacity-90 disabled:opacity-60", ring)}>
                <ArrowRight aria-hidden className="size-4" />
              </button>
            </form>
          )}
          {searches.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {searches.map((s) => (
                <button
                  key={s.text}
                  type="button"
                  aria-pressed={asked?.text === s.text}
                  onClick={() => setAsked({ ...s })}
                  className={cn(
                    "min-h-8 cursor-pointer rounded-[calc(var(--radius)*0.7)] border px-2.5 py-1 text-left text-sm transition-colors motion-reduce:transition-none",
                    ring,
                    asked?.text === s.text ? "border-accent bg-surface text-foreground" : "border-border text-muted hover:text-foreground",
                  )}
                >
                  {s.text}
                </button>
              ))}
            </div>
          )}
          <ol aria-label={asked ? `Closest to ${asked.text}` : "Results"} aria-live="polite" className="flex flex-col">
            {hits.map(({ document: d, index, score }, i) => {
              const Row = d.href ? "a" : "div";
              return (
                <li
                  key={`${asked?.text}-${d.id}`}
                  className="sd-meaning-hit border-b border-border last:border-0"
                  style={{ animationDelay: `${1.1 + i * 0.13}s` }}
                  onPointerEnter={() => map.point(index)}
                  onPointerLeave={() => map.point(-1)}
                >
                  <Row href={d.href} onFocus={() => map.point(index)} onBlur={() => map.point(-1)} className={cn("flex items-center gap-3 py-2.5", d.href && ["rounded-control hover:text-accent", ring])}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{d.title}</span>
                      <span className="block text-xs text-muted">{d.group}</span>
                    </span>
                    <span className="h-1 w-12 overflow-hidden rounded-pill bg-surface-2">
                      <span className="block h-full rounded-pill bg-accent" style={{ width: `${score}%` }} />
                    </span>
                    <span className="w-9 text-right text-xs text-muted tabular-nums">{score}%</span>
                  </Row>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <style href="sd-meaning-map" precedence="default">{`
        @keyframes sd-meaning-hit { from { transform: translateX(-10px) } }
        .sd-meaning-hit { animation: sd-meaning-hit .5s cubic-bezier(.2,.8,.2,1) backwards }
        @media (prefers-reduced-motion: reduce) { .sd-meaning-hit { animation: none } }
      `}</style>
    </section>
  );
}
