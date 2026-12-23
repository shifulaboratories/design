"use client";
/**
 * PaperPlaneSend: the message itself becomes the send animation. The sheet folds along real creases into a paper plane, takes a run-up, loops and leaves a dotted trail, and a sent note appears where the letter was.
 *
 * Use when: someone sends a message, proposal, invite or contact form and the sending should feel like sending.
 *
 * Usage:
 * ```tsx
 * <PaperPlaneSend sent={sent} to="Ana Ruiz" message="Hi Ana, the proposal is ready.">
 *   <Button onClick={() => setSent(true)}>Send</Button>
 * </PaperPlaneSend>
 * ```
 */
import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, lerp } from "@/lib/motion";
import { Scene, begin2d, mix, type SceneFrame, type SceneSetup } from "@/lib/scene";
import { apply, dot, isDark, spin, type Turn, type Vec3 } from "@/lib/solids";

export type PaperPlaneSendProps = {
  /** Turn it on to fold and fly. Turn it off for a fresh sheet. */
  sent: boolean;
  /** Who it goes to. */
  to: string;
  /** Written on the sheet. A few short lines look best. */
  message: string;
  /** Shown once it has flown. */
  sentLabel?: string;
  /** Called when the plane is away. */
  onDone?: () => void;
  /** Under the letter, usually the send button. */
  children?: React.ReactNode;
  className?: string;
};

/** The sheet is 2 wide and TALL high. Every crease of a dart runs through the nose, the middle of its top edge. */
const TALL = 2.6;
const DEG = Math.PI / 180;
const KEEL = 9 * DEG;
const FOLD = 1.9;
const FLY = 2.7;
const dir = (angle: number): Vec3 => [Math.sin(angle), -Math.cos(angle), 0];

/** Where a crease at this angle leaves the sheet, measured from the nose. */
const leave = (angle: number): Vec3 => {
  const t = Math.tan(angle);
  return t * TALL <= 1 ? [t * TALL, -TALL, 0] : [1, -1 / t, 0];
};
const corner = Math.atan(1 / TALL);
const wedge = (from: number, to: number): Vec3[] => [[0, 0, 0], leave(from), ...(from < corner && to > corner ? [[1, -TALL, 0] as Vec3] : []), leave(to)];
/** Half the sheet, as four wedges. The other half is its mirror image. */
const parts = [
  { points: wedge(0, KEEL), wing: false, flap: false },
  { points: wedge(KEEL, 45 * DEG), wing: true, flap: false },
  { points: wedge(45 * DEG, 90 * DEG - KEEL), wing: true, flap: true },
  { points: wedge(90 * DEG - KEEL, 90 * DEG - 1e-6), wing: false, flap: true },
];

const smooth = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const unit = (v: Vec3): Vec3 => {
  const long = Math.hypot(...v) || 1;
  return [v[0] / long, v[1] / long, v[2] / long];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Points the plane: its nose is y and its top is z. */
const face = (forward: Vec3, up: Vec3): Turn => {
  const f = unit(forward);
  const side = unit(cross(f, up));
  return [side, f, cross(side, f)];
};
const blend = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => lerp(v, b[i], t)) as Vec3;

function createLetter() {
  let look = { sent: false, message: "", to: "" };
  let finish = () => {};
  let redraw = () => {};
  const setup: SceneSetup = (canvas, _root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    const page = document.createElement("canvas");
    let written = "";
    /** Seconds since it was sent, or -1 while it is still a letter. */
    let since = look.sent ? 0 : -1;
    let fresh = 1;
    let told = false;
    let route: { x: number; y: number; at: number }[] = [];
    let routed = "";

    const write = (f: SceneFrame) => {
      const k = 260;
      Object.assign(page, { width: 2 * k, height: TALL * k });
      const c = page.getContext("2d")!;
      c.fillStyle = "#fdfcf9";
      c.fillRect(0, 0, page.width, page.height);
      c.fillStyle = f.colors.accent.css;
      c.fillRect(44, 46, 44, 6);
      c.fillStyle = "#1c1b1a";
      c.textBaseline = "alphabetic";
      c.font = `600 34px ${f.font}`;
      c.fillText(`To ${look.to}`, 44, 104, page.width - 88);
      c.font = `400 28px ${f.font}`;
      c.fillStyle = "#4a4845";
      let y = 168;
      for (const paragraph of look.message.split("\n")) {
        let line = "";
        for (const word of paragraph.split(" ")) {
          if (line && c.measureText(`${line} ${word}`).width > page.width - 88) {
            c.fillText(line, 44, y);
            y += 42;
            line = word;
          } else line = line ? `${line} ${word}` : word;
        }
        c.fillText(line, 44, y);
        y += paragraph ? 42 : 20;
      }
    };

    /** The way out: a run-up, a full loop, then up and away. */
    const plan = (w: number, h: number) => {
      const points: [number, number][] = [];
      const [x0, y0] = [w * 0.5, h * 0.52];
      const r = Math.min(h * 0.2, w * 0.15);
      const [bx, by] = [w * 0.56, h * 0.72];
      for (let i = 0; i < 40; i++) {
        const t = i / 40;
        // Back a little first, then down into the loop.
        const x = (1 - t) ** 3 * x0 + 3 * (1 - t) ** 2 * t * (w * 0.1) + 3 * (1 - t) * t ** 2 * (bx - w * 0.3) + t ** 3 * bx;
        const y = (1 - t) ** 3 * y0 + 3 * (1 - t) ** 2 * t * (h * 0.44) + 3 * (1 - t) * t ** 2 * by + t ** 3 * by;
        points.push([x, y]);
      }
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        points.push([bx + Math.sin(a) * r + (i / 60) * r * 0.5, by - r + Math.cos(a) * r]);
      }
      const [cx, cy] = [bx + r * 0.5, by];
      const [ex, ey] = [w * 0.85, h * 0.2];
      for (let i = 0; i <= 50; i++) {
        const t = i / 50;
        points.push([
          (1 - t) ** 3 * cx + 3 * (1 - t) ** 2 * t * (cx + w * 0.14) + 3 * (1 - t) * t ** 2 * (ex - w * 0.12) + t ** 3 * ex,
          (1 - t) ** 3 * cy + 3 * (1 - t) ** 2 * t * cy + 3 * (1 - t) * t ** 2 * (ey + h * 0.07) + t ** 3 * ey,
        ]);
      }
      let at = 0;
      route = points.map(([x, y], i) => {
        if (i) at += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
        return { x, y, at };
      });
    };
    const onRoute = (share: number) => {
      const goal = clamp(share) * route[route.length - 1].at;
      let i = 1;
      while (i < route.length - 1 && route[i].at < goal) i++;
      const [a, b] = [route[i - 1], route[i]];
      const t = clamp((goal - a.at) / (b.at - a.at || 1));
      return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), dx: b.x - a.x, dy: b.y - a.y };
    };

    const sheet = (f: SceneFrame, x: number, y: number, scale: number, turn: Turn, fold: number, flat: number) => {
      const lay = smooth(clamp(fold / 0.44));
      const half = smooth(clamp((fold - 0.4) / 0.32));
      const wings = smooth(clamp((fold - 0.62) / 0.38));
      const [a, b, c] = [lay * 178 * DEG, half * 84 * DEG, wings * 95 * DEG];
      // Balanced around its middle, not its nose.
      const middle = lerp(TALL / 2, TALL * 0.58, half);
      const place = (p: Vec3, part: (typeof parts)[number], mirror: number): Vec3 => {
        let q = p;
        if (part.flap) q = apply(spin(dir(45 * DEG), a), q);
        if (part.wing) q = apply(spin(dir(KEEL), c), q);
        q = apply(spin([0, 1, 0], b), q);
        return apply(turn, [q[0] * mirror, q[1] + middle, q[2] + half * 0.12]);
      };
      const project = ([px, py, pz]: Vec3): [number, number] => {
        const near = 7 / (7 - pz);
        return [x + px * scale * near, y - py * scale * near];
      };
      const light = unit([-0.35, 0.8, 0.75]);
      const groups = [1, -1].flatMap((mirror) =>
        [false, true].map((wing) => {
          const list = parts.filter((p) => p.wing === wing).map((part) => {
            const at = part.points.map((p) => place(p, part, mirror));
            const n = unit(cross(at[1].map((v, i) => v - at[0][i]) as Vec3, at[at.length - 1].map((v, i) => v - at[0][i]) as Vec3));
            // Wedges run anticlockwise on the right half, so its printed side faces along n.
            return { part, at, n: n.map((v) => v * mirror) as Vec3, mirror };
          });
          const base = list.find((l) => !l.part.flap)!;
          const depth = base.at.reduce((s, p) => s + p[2], 0) / base.at.length;
          // The flap lies on the printed side.
          const ordered = base.n[2] > 0 ? list : [...list].reverse();
          return { depth, ordered };
        }),
      );
      groups.sort((p, q) => p.depth - q.depth);
      for (const { ordered } of groups)
        for (const { part, at, n, mirror } of ordered) {
          const outline = at.map(project);
          ctx.beginPath();
          outline.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
          ctx.closePath();
          const front = n[2] > 0;
          const bright = Math.abs(dot(n, light));
          // Fully lit while flat, so it starts as a clean letter.
          const shade = lerp(0.62 + 0.38 * bright, 1, flat);
          ctx.fillStyle = mix({ css: "", rgb: [0.43, 0.45, 0.52] }, { css: "", rgb: [0.992, 0.988, 0.976] }, shade * (front ? 1 : 0.95)).css;
          ctx.fill();
          ctx.strokeStyle = ctx.fillStyle;
          ctx.lineWidth = 0.8;
          ctx.stroke();
          if (front && scale > 26) {
            ctx.save();
            ctx.clip();
            const o = project(place([0, 0, 0], part, mirror));
            // Three corners of this piece's own plane fix how the writing lies on it.
            const s = project(place([0.5, 0, 0], part, mirror));
            const d = project(place([0, -0.5, 0], part, mirror));
            const k = page.width / 2;
            const m = mirror * 0.5 * k;
            ctx.transform((s[0] - o[0]) / m, (s[1] - o[1]) / m, (d[0] - o[0]) / (0.5 * k), (d[1] - o[1]) / (0.5 * k), o[0], o[1]);
            ctx.globalCompositeOperation = "multiply";
            ctx.drawImage(page, -k, 0);
            ctx.restore();
          }
          ctx.strokeStyle = `rgb(40 40 60 / ${(0.16 * (1 - flat)).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
    };

    return {
      draw(f) {
        const { width: w, height: h } = f;
        const key = [look.message, look.to, f.font, f.colors.accent.css].join("|");
        if (key !== written) {
          written = key;
          write(f);
        }
        if (routed !== `${w}x${h}`) {
          routed = `${w}x${h}`;
          plan(w, h);
        }
        if (!look.sent) {
          if (since >= 0) fresh = f.still ? 1 : 0;
          since = -1;
          told = false;
        } else since = f.still ? 99 : since < 0 ? 0 : since + f.dt;
        fresh = Math.min(1, fresh + f.dt / 0.7);
        begin2d(ctx, f);

        const scale = Math.min((h * 0.8) / TALL, w * 0.3);
        const fold = since < 0 ? 0 : clamp(since / FOLD);
        const t = since < 0 ? 0 : clamp((since - FOLD * 0.86) / FLY);
        // Slow off the hand, quick through the loop, gliding at the end.
        const share = t < 0.24 ? 0.12 * (t / 0.24) ** 2 : 0.12 + 0.88 * (1 - (1 - (t - 0.24) / 0.76) ** 1.7);
        const spot = onRoute(share);
        const away = smooth(clamp(share * 1.6));
        const hover = f.still || t < 1 ? 0 : Math.min(1, since - FOLD - FLY + 0.4);
        const bob = f.still ? 0 : Math.sin(f.time * 1.7);

        if (t > 0) {
          // The trail starts behind the plane and stays.
          const long = route[route.length - 1].at;
          const tail = 0.13;
          ctx.fillStyle = mix(f.colors.accent, f.colors.background, 0.1).css;
          for (let at = 0.02; at < share - 0.05; at += 13 / long) {
            const p = onRoute(at);
            const grow = clamp((share - 0.05 - at) / tail);
            ctx.globalAlpha = grow * lerp(0.3, 0.9, at);
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        const enter = 1 - (1 - fresh) ** 3;
        const lift = fold > 0 ? Math.sin(clamp(fold) * Math.PI) * 10 : 0;
        const { x } = spot;
        const y = spot.y - lift + (1 - enter) * h * 0.75 + (since < 0 ? bob * 3 : 0) + hover * bob * 5;
        // From lying flat towards the viewer to flying along the route, seen from above its side.
        const go = smooth(clamp((fold - 0.5) / 0.5));
        const tangent = unit([spot.dx, -spot.dy, 0]);
        const headingTo: Vec3 = t > 0 ? tangent : [0.94, 0.2, 0];
        const steer = smooth(clamp(share / 0.16));
        const forward = blend(blend([0, 1, 0], [0.86, 0.34, 0.3], go), [headingTo[0], headingTo[1], 0.12], steer);
        const over = unit([-headingTo[1], headingTo[0], 0]);
        const up = blend(blend([0, 0, 1], [-0.25, 0.75, 0.66], go), [over[0] * 0.72, over[1] * 0.72, 0.66 + hover * bob * 0.12], steer);
        const tilt = since < 0 ? f.pointer.over : 0;
        const lean = spin([0, 1, 0], ((f.pointer.x / w - 0.5) * 0.5 * tilt) + (since < 0 ? bob * 0.03 : 0));
        const nod = spin([1, 0, 0], (f.pointer.y / h - 0.5) * 0.4 * tilt);
        const base = face(forward, up);
        const turn = base.map((v) => apply(nod, apply(lean, v))) as Turn;
        const size = scale * lerp(1, 0.86, go) * lerp(1, 0.55, away);

        // Shadow under the letter while it is one.
        const flat = 1 - clamp(fold * 6);
        if (fold < 0.58) {
          ctx.save();
          ctx.globalAlpha = (isDark(f) ? 0.5 : 0.2) * Math.max(0, 1 - fold * 1.7) * enter;
          ctx.filter = "blur(14px)";
          ctx.fillStyle = "#000";
          ctx.beginPath();
          const [hw, hh] = [size * lerp(0.96, 0.4, fold), size * TALL * 0.5 * 0.96];
          ctx.roundRect(x - hw, y + 16 - hh, hw * 2, hh * 2, 12);
          ctx.fill();
          ctx.restore();
        }
        sheet(f, x, y, size, turn, fold, flat);
        if (look.sent && !told && since > FOLD + FLY * 0.72) {
          told = true;
          finish();
        }
      },
    };
  };
  return {
    setup,
    set(next: typeof look) {
      look = next;
      redraw();
    },
    onFinish(fn: () => void) {
      finish = fn;
    },
  };
}

export function PaperPlaneSend({ sent, to, message, sentLabel, onDone, children, className }: PaperPlaneSendProps) {
  const [letter] = React.useState(createLetter);
  const [gone, setGone] = React.useState(false);
  if (!sent && gone) setGone(false);
  React.useEffect(() => {
    letter.onFinish(() => {
      setGone(true);
      onDone?.();
    });
  }, [letter, onDone]);
  React.useEffect(() => letter.set({ sent, message, to }), [letter, sent, message, to]);
  return (
    <div className={cn("flex w-full max-w-xl flex-col items-center gap-5 text-foreground", className)}>
      <Scene setup={letter.setup} className="h-[25rem] w-full">
        <div className="grid h-full place-items-center">
          <p className="sr-only">
            To {to}: {message}
          </p>
          <div role="status">
            {gone && (
              <div className="flex max-w-48 flex-col items-center gap-3 rounded-ui bg-background/85 px-5 py-4 text-center motion-reduce:animate-none!" style={{ animation: "sd-plane-sent 500ms cubic-bezier(0.2, 1.3, 0.4, 1) both" }}>
                <span className="grid size-12 place-items-center rounded-full bg-accent text-accent-foreground">
                  <Check aria-hidden className="size-6" strokeWidth={2.75} />
                </span>
                <span className="text-lg font-medium">{sentLabel ?? `Sent to ${to}`}</span>
              </div>
            )}
          </div>
        </div>
        <style href="sd-paper-plane-send" precedence="default">{`
          @keyframes sd-plane-sent { from { opacity: 0; transform: scale(0.7); } }
        `}</style>
      </Scene>
      {children}
    </div>
  );
}
