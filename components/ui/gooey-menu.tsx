"use client";
/**
 * GooeyMenu: a round button whose actions pull away from it like drops of liquid, stay joined for a
 * moment, then snap free. Closing pours them back in.
 *
 * Use when: one floating button holds three to six quick actions, like share, create or contact.
 *
 * Usage:
 * ```tsx
 * <GooeyMenu
 *   label="Create"
 *   items={[
 *     { label: "Note", icon: <Pencil />, onSelect: addNote },
 *     { label: "Photo", icon: <Camera />, onSelect: addPhoto },
 *     { label: "Voice", icon: <Mic />, onSelect: record },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

export type GooeyMenuItem = { label: string; icon: React.ReactNode; onSelect?: () => void; href?: string };

export type GooeyMenuProps = {
  /** Accessible name of the main button. */
  label: string;
  /** Up to six. */
  items: GooeyMenuItem[];
  /** Main button's icon. It turns 45° when open, so a plus becomes a close. */
  icon?: React.ReactNode;
  /** The way the actions fan out, in degrees: 0 is right, 90 is up, 180 is left. */
  angle?: number;
  /** How wide the fan is, in degrees. */
  spread?: number;
  /** How far the actions travel, in pixels. */
  distance?: number;
  defaultOpen?: boolean;
  className?: string;
};

const MAX = 6;
const slots = Array.from({ length: MAX }, (_, i) => `drop${i}`);

export function GooeyMenu({ label, items, icon = <Plus />, angle = 90, spread = 180, distance = 104, defaultOpen = false, className }: GooeyMenuProps) {
  const id = React.useId();
  const goo = `goo${id.replace(/[^a-zA-Z0-9]/g, "")}`;
  const shown = items.slice(0, MAX);
  const [open, setOpen] = React.useState(defaultOpen);
  const root = React.useRef<HTMLDivElement>(null);
  const main = React.useRef<HTMLButtonElement>(null);
  const core = React.useRef<HTMLSpanElement>(null);
  const drops = React.useRef<(HTMLSpanElement | null)[]>([]);
  const actions = React.useRef<(HTMLLIElement | null)[]>([]);

  const heading = (i: number) => ((angle + spread / 2 - (shown.length > 1 ? (i / (shown.length - 1)) * spread : spread / 2)) * Math.PI) / 180;

  const spring = useSpring(
    Object.fromEntries([...slots, "core"].map((k) => [k, k !== "core" && defaultOpen ? 1 : 0])) as Record<string, number>,
    (now, speed) => {
      shown.forEach((_, i) => {
        const [drop, action] = [drops.current[i], actions.current[i]];
        if (!drop || !action) return;
        const out = now[slots[i]];
        const way = heading(i);
        const at = `translate(${(Math.cos(way) * distance * out).toFixed(2)}px, ${(-Math.sin(way) * distance * out).toFixed(2)}px)`;
        const pull = clamp(Math.abs(speed[slots[i]]) / 22, 0, 0.4);
        // Each drop stretches along its path, so the neck to the main button looks pulled.
        drop.style.transform = `${at} rotate(${-way}rad) scale(${(0.7 + clamp(out) * 0.3) * (1 + pull)}, ${(0.7 + clamp(out) * 0.3) * (1 - pull * 0.5)})`;
        action.style.transform = `${at} scale(${0.4 + clamp(out) * 0.6})`;
        action.style.opacity = String(clamp(out * 2 - 0.8));
      });
      if (core.current) core.current.style.transform = `scale(${1 + clamp(now.core, -0.3, 0.3)})`;
    },
    { stiffness: 230, damping: 15, perValue: { core: { stiffness: 340, damping: 11 } } },
  );

  // Drops leave one after another, and the main button gives a little each time.
  React.useEffect(() => {
    const timers = shown.map((_, i) =>
      setTimeout(
        () => {
          if (spring.values[slots[i]] === (open ? 1 : 0)) return;
          spring.to({ [slots[i]]: open ? 1 : 0 });
          spring.kick({ core: open ? -1.3 : 1.1 });
        },
        (open ? i : shown.length - 1 - i) * 45,
      ),
    );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a change of `open` moves them
  }, [spring, open, shown.length]);

  React.useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const targets = () => [main.current, ...actions.current.slice(0, shown.length).map((li) => li?.firstElementChild)].filter(Boolean) as HTMLElement[];
  const keys = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") {
      setOpen(false);
      main.current?.focus();
      return;
    }
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const all = targets();
    all[(all.indexOf(document.activeElement as HTMLElement) + by + all.length) % all.length]?.focus();
  };

  const choose = (item: GooeyMenuItem) => {
    item.onSelect?.();
    setOpen(false);
    main.current?.focus({ preventScroll: true });
  };
  const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
  const reach = distance + 52;

  return (
    <div ref={root} onKeyDown={keys} className={cn("relative size-16", className)}>
      {/* Blur everything, then keep only what is still dense: shapes that nearly touch run together. */}
      <svg aria-hidden className="absolute size-0">
        <filter id={goo} colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="soft" />
          <feColorMatrix in="soft" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" />
        </filter>
      </svg>
      <div aria-hidden className="pointer-events-none absolute drop-shadow-[0_10px_16px_rgb(0_0_0/0.28)]" style={{ inset: -reach + 32 }}>
        <div className="grid size-full place-items-center" style={{ filter: `url(#${goo})` }}>
          <span ref={core} className="col-start-1 row-start-1 size-16 rounded-full bg-primary" />
          {shown.map((item, i) => (
            <span
              key={item.label}
              ref={(el) => {
                drops.current[i] = el;
              }}
              className="col-start-1 row-start-1 size-13 rounded-full bg-primary"
            />
          ))}
        </div>
      </div>

      <button
        ref={main}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className={cn("absolute inset-0 z-10 grid place-items-center rounded-full text-primary-foreground [&_svg]:size-6", focus)}
      >
        <span aria-hidden className={cn("transition-[rotate] duration-500 ease-[cubic-bezier(0.3,1.6,0.5,1)] motion-reduce:transition-none", open && "rotate-135")}>
          {icon}
        </span>
      </button>
      <ul id={id} inert={!open} className="absolute top-1/2 left-1/2">
        {shown.map((item, i) => {
          const Tag = item.href ? "a" : "button";
          return (
            <li
              key={item.label}
              ref={(el) => {
                actions.current[i] = el;
              }}
              className="absolute -top-6.5 -left-6.5 size-13"
              style={{ opacity: defaultOpen ? 1 : 0 }}
            >
              <Tag
                {...(item.href ? { href: item.href } : { type: "button" as const })}
                aria-label={item.label}
                onClick={() => choose(item)}
                className={cn("group relative grid size-full place-items-center rounded-full text-primary-foreground [&_svg]:size-5", focus)}
              >
                <span aria-hidden className="transition-[scale] duration-200 group-hover:scale-125 motion-reduce:transition-none">
                  {item.icon}
                </span>
                <span
                  aria-hidden
                  className="pointer-events-none absolute bottom-full mb-2 translate-y-1 rounded-[calc(var(--radius)*0.5)] border border-border bg-background px-2 py-1 text-xs font-medium whitespace-nowrap text-foreground opacity-0 shadow-ui transition-[opacity,translate] duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none"
                >
                  {item.label}
                </span>
              </Tag>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
