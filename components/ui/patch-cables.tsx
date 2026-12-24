"use client";
/**
 * PatchCables: two columns of sockets joined by real cables. Pull a plug out of one, let it swing, and it snaps into the next.
 *
 * Use when: people match things from two lists, like form fields to CRM columns, tools to workflows or leads to owners.
 *
 * Usage:
 * ```tsx
 * <PatchCables
 *   label="Match your columns"
 *   from={{ title: "Spreadsheet", ports: [{ id: "name", label: "Full name" }, { id: "mail", label: "E-mail" }] }}
 *   to={{ title: "CRM", ports: [{ id: "contact", label: "Contact" }, { id: "email", label: "Email" }] }}
 *   defaultLinks={{ name: "contact" }}
 *   onChange={(links) => save(links)}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { createLoop, useInView, useReducedMotion } from "@/lib/motion";
import { createRope, type Rope } from "@/lib/rope";

export type PatchPort = {
  id: string;
  label: string;
  /** A second line, like a sample value. */
  detail?: string;
};
export type PatchSide = { title: string; ports: PatchPort[] };
/** Which left socket goes to which right one, by id. */
export type PatchLinks = Record<string, string>;

export type PatchCablesProps = {
  /** What is being matched, for screen readers. */
  label: string;
  from: PatchSide;
  to: PatchSide;
  defaultLinks?: PatchLinks;
  /** Called with every link after each change. */
  onChange?: (links: PatchLinks) => void;
  className?: string;
};

const POINTS = 22;
/** From the middle of a socket to where the cable leaves the plug. */
const PLUG = 32;
const tones = ["var(--accent)", "var(--success)", "var(--foreground)", "var(--warning)", "color-mix(in oklab, var(--accent) 55%, var(--foreground))", "var(--danger)"];

type End = { side: 0 | 1; id: string } | null;
type Cable = {
  key: number;
  tone: string;
  rope: Rope;
  /** What each end is plugged into, left list first. Null is loose. */
  ends: [End, End];
  length: number;
  /** Fades as it falls away. */
  gone: number;
  /** Counts down after a plug goes in, for the click and the spark. */
  spark: [number, number];
  calm: number;
  parts?: SVGElement[];
};

export function PatchCables({ label, from, to, defaultLinks = {}, onChange, className }: PatchCablesProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const layer = React.useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(root);
  const [links, setLinks] = React.useState(defaultLinks);
  /** A socket picked with a click or key, waiting for its partner. */
  const [picked, setPicked] = React.useState<End>(null);
  const [said, setSaid] = React.useState("");
  const engine = React.useRef<{ sync: (links: PatchLinks) => void } | null>(null);
  const id = React.useId();
  const names = (side: 0 | 1, port: string) => (side ? to : from).ports.find((p) => p.id === port)?.label ?? port;

  const change = (next: PatchLinks, message: string) => {
    setLinks(next);
    setPicked(null);
    setSaid(message);
    onChange?.(next);
  };
  const join = (a: string, b: string) => {
    const next = Object.fromEntries(Object.entries(links).filter(([x, y]) => x !== a && y !== b));
    change({ ...next, [a]: b }, `${names(0, a)} connected to ${names(1, b)}`);
  };
  const cut = (a: string) => {
    const next = { ...links };
    delete next[a];
    change(next, `${names(0, a)} disconnected`);
  };
  const act = (side: 0 | 1, port: string) => {
    if (picked && picked.side !== side) return side ? join(picked.id, port) : join(port, picked.id);
    if (picked?.side === side && picked.id === port) return setPicked(null);
    const mine = side ? Object.keys(links).find((k) => links[k] === port) : links[port] && port;
    if (mine) return cut(mine);
    setPicked({ side, id: port });
    setSaid(`${names(side, port)} picked. Choose a socket under ${(side ? from : to).title}.`);
  };
  // The drag handlers live outside React's render, so they reach these through a ref.
  const calls = React.useRef({ join, cut, act, links });
  React.useEffect(() => {
    calls.current = { join, cut, act, links };
  });

  React.useEffect(() => {
    const box = root.current!, svg = layer.current!;
    const cables: Cable[] = [];
    let made = 0;
    let drag: { cable: Cable; end: 0 | 1; id: number; x: number; y: number; over: End; moved: number; home: End } | null = null;

    const socket = (end: End) => {
      const el = end && box.querySelector<HTMLElement>(`[data-side="${end.side}"][data-port="${CSS.escape(end.id)}"] [data-socket]`);
      if (!el) return null;
      const a = box.getBoundingClientRect(), b = el.getBoundingClientRect(), k = box.offsetWidth / (a.width || 1);
      return { x: (b.left + b.width / 2 - a.left) * k, y: (b.top + b.height / 2 - a.top) * k };
    };
    /** Where the cable leaves a plug that sits in this socket. */
    const tail = (end: End) => {
      const at = socket(end);
      return at && { x: at.x + (end!.side ? -PLUG : PLUG), y: at.y };
    };
    const make = (tag: string, attrs: Record<string, string>, parent: SVGElement) => {
      const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      parent.append(el);
      return el;
    };
    const free = () => {
      const used = new Set(cables.filter((c) => !c.gone).map((c) => c.tone));
      return tones.find((t) => !used.has(t)) ?? tones[made % tones.length];
    };
    const spawn = (ends: [End, End], a: { x: number; y: number }, b: { x: number; y: number }): Cable => {
      const far = Math.hypot(b.x - a.x, b.y - a.y);
      const length = Math.max(60, far * 1.12 + 26);
      const rope = createRope({ points: POINTS, length, from: [a.x, a.y, 0], along: [(b.x - a.x) / length, (b.y - a.y) / length, 0] });
      const g = make("g", {}, svg);
      const line = { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" };
      const tone = free();
      const cable: Cable = { key: made++, tone, rope, ends, length, gone: 0, spark: [0, 0], calm: 0 };
      const plug = () => {
        const p = make("g", {}, g);
        make("circle", { cx: "32", r: "6", fill: "none", stroke: tone, "stroke-width": "2", opacity: "0", "data-spark": "" }, p);
        // From the cable outwards: a sleeve, the grip in the cable's colour with a light top edge, then the metal tip.
        make("rect", { x: "24", y: "-3.5", width: "12", height: "7", rx: "3", fill: "color-mix(in oklab, var(--foreground) 45%, var(--background))" }, p);
        make("rect", { x: "-2", y: "-4.5", width: "9", height: "9", rx: "3", fill: `color-mix(in oklab, ${tone} 78%, black)` }, p);
        make("rect", { x: "5", y: "-7.5", width: "22", height: "15", rx: "5", fill: tone }, p);
        make("rect", { x: "8", y: "-5", width: "16", height: "3", rx: "1.5", fill: "white", opacity: "0.4" }, p);
        return p;
      };
      cable.parts = [
        g,
        make("path", { ...line, stroke: "black", "stroke-width": "7", opacity: "0.13", transform: "translate(3 9)" }, g),
        make("path", { ...line, stroke: `color-mix(in oklab, ${tone} 78%, black)`, "stroke-width": "7" }, g),
        make("path", { ...line, stroke: tone, "stroke-width": "4.5", transform: "translate(-0.4 -0.8)" }, g),
        make("path", { ...line, stroke: "white", "stroke-width": "1.3", opacity: "0.42", transform: "translate(-0.8 -2)" }, g),
        plug(),
        plug(),
      ];
      cables.push(cable);
      return cable;
    };
    const paint = (c: Cable) => {
      const [g, ...rest] = c.parts!;
      const p = (i: number) => c.rope.point(i);
      let d = `M${p(0)[0].toFixed(1)} ${p(0)[1].toFixed(1)}`;
      for (let i = 1; i < POINTS - 1; i++) {
        const [x, y] = p(i), [x2, y2] = p(i + 1);
        d += `Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + x2) / 2).toFixed(1)} ${((y + y2) / 2).toFixed(1)}`;
      }
      d += `L${p(POINTS - 1)[0].toFixed(1)} ${p(POINTS - 1)[1].toFixed(1)}`;
      for (let i = 0; i < 4; i++) rest[i].setAttribute("d", d);
      for (const k of [0, 1] as const) {
        const [x, y] = p(k ? POINTS - 1 : 0), [ax, ay] = p(k ? POINTS - 4 : 3);
        // A plug in a socket points straight into it. A loose one follows the cable.
        const loose = Math.atan2(y - ay, x - ax), seated = c.ends[k] ?? (drag?.cable === c && drag.end === k ? drag.over : null);
        const angle = seated ? (seated.side ? 0 : Math.PI) : loose;
        const pop = c.spark[k];
        rest[4 + k].setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((angle * 180) / Math.PI).toFixed(1)}) scale(${(1 + Math.sin(pop * Math.PI * 3) * pop * 0.22).toFixed(3)})`);
        const ring = rest[4 + k].firstElementChild!;
        ring.setAttribute("r", (8 + (1 - pop) * 20).toFixed(1));
        ring.setAttribute("opacity", pop.toFixed(2));
      }
      g.setAttribute("opacity", (1 - c.gone).toFixed(2));
    };
    const pinEnds = (c: Cable) => {
      let a = drag?.cable === c && drag.end === 0 ? drag : tail(c.ends[0]);
      let b = drag?.cable === c && drag.end === 1 ? drag : tail(c.ends[1]);
      if (drag?.cable === c && drag.over) {
        // Close to a socket the plug is drawn in before you let go.
        const near = tail(drag.over)!;
        if (drag.end) b = near;
        else a = near;
      }
      if (a) c.rope.pin(0, a.x, a.y);
      else c.rope.free(0);
      if (b) c.rope.pin(POINTS - 1, b.x, b.y);
      else c.rope.free(POINTS - 1);
      if (a && b) {
        const want = Math.max(60, Math.hypot(b.x - a.x, b.y - a.y) * 1.12 + 26);
        c.length += (want - c.length) * 0.2;
        c.rope.setLength(c.length);
      }
    };
    const loop = createLoop((dt) => {
      let busy = false;
      for (const c of [...cables]) {
        pinEnds(c);
        const moved = c.rope.step(dt, { gravity: [0, 2100, 0], keep: 0.12, stiff: 0.12 });
        c.spark = c.spark.map((s) => Math.max(0, s - dt * 1.9)) as [number, number];
        if (!c.ends[0] && !c.ends[1] && drag?.cable !== c) c.gone += dt * 1.5;
        c.calm = moved < 0.012 && !c.spark[0] && !c.spark[1] && !c.gone ? c.calm + 1 : 0;
        if (c.gone >= 1) {
          c.parts![0].remove();
          cables.splice(cables.indexOf(c), 1);
          continue;
        }
        paint(c);
        if (c.calm < 12) busy = true;
      }
      return busy || !!drag;
    });
    /** Brings everything to rest at once: with reduced motion, and after a resize. */
    const settle = () => {
      for (const c of [...cables]) {
        if (!c.ends[0] && !c.ends[1]) {
          c.parts![0].remove();
          cables.splice(cables.indexOf(c), 1);
          continue;
        }
        c.spark = [0, 0];
        for (let i = 0; i < 90; i++) {
          pinEnds(c);
          c.rope.step(1 / 45, { gravity: [0, 2100, 0], keep: 0.02, stiff: 0.12 });
        }
        paint(c);
      }
    };
    const wake = () => {
      for (const c of cables) c.calm = 0;
      if (reduced) {
        if (!drag) settle();
      } else loop.start();
    };

    const sync = (next: PatchLinks) => {
      const wanted = new Map(Object.entries(next));
      for (const c of cables) {
        const [a, b] = c.ends;
        if (a && b && wanted.get(a.id) === b.id) wanted.delete(a.id);
        else if (drag?.cable !== c && (a || b)) {
          // Unplugged: give the freed end a flick so it falls clear.
          c.ends = [null, null];
          c.rope.free(0);
          c.rope.free(POINTS - 1);
          c.rope.push(POINTS - 1, -120, -200);
          c.rope.push(0, 120, -160);
        }
      }
      for (const [a, b] of wanted) {
        const ends: [End, End] = [{ side: 0, id: a }, { side: 1, id: b }];
        const p = tail(ends[0]), q = tail(ends[1]);
        if (!p || !q) continue;
        const c = spawn(ends, p, q);
        c.spark = [1, 1];
      }
      wake();
    };
    engine.current = { sync };
    svg.replaceChildren();
    sync(calls.current.links);
    settle();

    const local = (e: PointerEvent) => {
      const b = box.getBoundingClientRect(), k = box.offsetWidth / (b.width || 1);
      return { x: (e.clientX - b.left) * k, y: (e.clientY - b.top) * k };
    };
    const portOf = (e: Event): End => {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-port]") : null;
      return el ? { side: el.dataset.side === "1" ? 1 : 0, id: el.dataset.port! } : null;
    };
    const mark = (end: End) => {
      for (const el of box.querySelectorAll<HTMLElement>("[data-port]")) el.toggleAttribute("data-near", !!end && el.dataset.port === end.id && el.dataset.side === String(end.side));
    };
    const down = (e: PointerEvent) => {
      const port = portOf(e);
      if (!port || e.button !== 0 || !(e.target as Element).closest("[data-grab]")) return;
      const at = local(e);
      const own = cables.find((c) => c.ends[port.side]?.id === port.id && !c.gone);
      const cable = own ?? spawn(port.side ? [null, port] : [port, null], port.side ? at : tail(port)!, port.side ? tail(port)! : at);
      // An occupied socket gives up its plug. An empty one hands you a new cable.
      drag = { cable, end: own ? port.side : port.side ? 0 : 1, id: e.pointerId, ...at, over: null, moved: 0, home: own ? port : null };
      if (own) drag.over = port;
      else cable.parts![0].setAttribute("visibility", "hidden");
      box.setPointerCapture(e.pointerId);
      wake();
    };
    const move = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      const at = local(e);
      drag.moved += Math.hypot(at.x - drag.x, at.y - drag.y);
      Object.assign(drag, at);
      if (drag.moved < 5) return;
      drag.cable.parts![0].removeAttribute("visibility");
      drag.cable.ends[drag.end] = null;
      let best: End = null, least = 34;
      for (const el of box.querySelectorAll<HTMLElement>(`[data-port][data-side="${drag.end}"]`)) {
        const end: End = { side: drag.end, id: el.dataset.port! }, p = socket(end)!;
        const far = Math.hypot(p.x - at.x, p.y - at.y);
        // Letting go anywhere on the row counts too.
        const r = el.getBoundingClientRect(), on = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
        if (on || far < least) [best, least] = [end, on ? 0 : far];
      }
      drag.over = best;
      mark(best);
      if (reduced) {
        pinEnds(drag.cable);
        drag.cable.rope.step(1 / 30, { gravity: [0, 2100, 0], keep: 0.02 });
        paint(drag.cable);
      } else loop.start();
    };
    const up = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      const { cable, end, over, moved, home } = drag;
      drag = null;
      mark(null);
      if (moved < 5) {
        // A click: the row's own click handler deals with it.
        if (home) cable.ends[end] = home;
        else {
          cable.parts![0].remove();
          cables.splice(cables.indexOf(cable), 1);
        }
        wake();
        return;
      }
      dragged = true;
      setTimeout(() => (dragged = false));
      const other = cable.ends[end ? 0 : 1];
      if (over && other && e.type === "pointerup") {
        cable.ends[end] = over;
        cable.spark[end] = 1;
        calls.current.join(...((end ? [other.id, over.id] : [over.id, other.id]) as [string, string]));
      } else if (home) calls.current.cut(end ? other!.id : home.id);
      else {
        cable.ends = [null, null];
        wake();
      }
      wake();
    };
    let dragged = false;
    const click = (e: MouseEvent) => {
      const port = portOf(e);
      if (port && !dragged) calls.current.act(port.side, port.id);
    };
    box.addEventListener("pointerdown", down);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerup", up);
    box.addEventListener("pointercancel", up);
    box.addEventListener("click", click);
    const resize = new ResizeObserver(() => !drag && settle());
    resize.observe(box);
    return () => {
      loop.stop();
      resize.disconnect();
      box.removeEventListener("pointerdown", down);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerup", up);
      box.removeEventListener("pointercancel", up);
      box.removeEventListener("click", click);
      engine.current = null;
    };
  }, [reduced, inView]);

  React.useEffect(() => {
    engine.current?.sync(links);
  }, [links]);

  const column = (side: 0 | 1, data: PatchSide) => (
    <div role="group" aria-labelledby={`${id}-${side}`} className="min-w-0">
      <h3 id={`${id}-${side}`} className="px-1 text-sm font-medium text-muted">{data.title}</h3>
      <ul className="mt-2 grid grid-cols-1 gap-2">
        {data.ports.map((port) => {
          const mate = side ? Object.keys(links).find((k) => links[k] === port.id) : links[port.id];
          const on = picked?.side === side && picked.id === port.id;
          const wanted = !!picked && picked.side !== side;
          return (
            <li key={port.id}>
              <button
                type="button"
                data-side={side}
                data-port={port.id}
                data-grab
                aria-pressed={on}
                className={cn(
                  "group/port flex min-h-14 w-full cursor-grab touch-none items-center gap-2 rounded-ui border border-border bg-surface py-2 text-left shadow-ui transition-colors select-none active:cursor-grabbing motion-reduce:transition-none",
                  "hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent data-near:bg-surface-2",
                  // Narrow, the sockets hang over the inner edge so the names keep their room.
                  side ? "pr-1.5 @sm:pr-3 @sm:pl-2.5" : "flex-row-reverse pl-2 @sm:pr-2.5 @sm:pl-3",
                )}
              >
                <span
                  data-socket
                  aria-hidden
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full bg-[color-mix(in_oklab,var(--foreground)_16%,var(--surface))] shadow-[inset_0_1px_2px_rgb(0_0_0/0.3),0_1px_0_rgb(255_255_255/0.25)] ring-2 ring-transparent transition-shadow motion-reduce:transition-none",
                    side ? "-ml-3.5 @sm:ml-0" : "-mr-3.5 @sm:mr-0",
                    "group-data-near/port:ring-accent",
                    (on || wanted) && "ring-accent",
                  )}
                >
                  <span className="size-3 rounded-full bg-[color-mix(in_oklab,black_70%,var(--foreground))] shadow-[inset_0_2px_3px_black]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium wrap-break-word text-foreground">{port.label}</span>
                  {port.detail && <span className="block truncate text-xs text-muted">{port.detail}</span>}
                  <span className="sr-only">{mate ? `, connected to ${names(side ? 0 : 1, mate)}` : ", not connected"}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <div ref={root} role="group" aria-label={label} className={cn("@container relative w-full text-foreground select-none", className)}>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(3rem,0.55fr)_minmax(0,1fr)] @sm:grid-cols-[minmax(0,1fr)_minmax(3.5rem,0.9fr)_minmax(0,1fr)]">
        {column(0, from)}
        <span />
        {column(1, to)}
      </div>
      <svg ref={layer} aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible" />
      <p role="status" className="sr-only">{said}</p>
    </div>
  );
}
