"use client";
/**
 * VendingMachine: pick a product and its coil turns until it drops into the tray, ready to take.
 *
 * Use when: selling or giving away a handful of small things, like merch, samples, templates or downloads.
 *
 * Usage:
 * ```tsx
 * <VendingMachine
 *   title="Snack bar"
 *   items={[{ id: "cola", name: "Cola", price: "$3", shape: "can" }]}
 *   onTake={(item) => addToCart(item.id)}
 * />
 * ```
 */
import * as React from "react";
import {
  Machine, Spot, blend, box, card, clack, css, drum, extrude, inkOn, lathe, paint, rect, rounded, sheet, tube,
  type MachineSetup, type MachineView, type Mesh, type Part, type Rgb, type V3, useSame,
} from "@/lib/machine";
import { cn } from "@/lib/utils";

export type VendingItem = {
  id: string;
  name: string;
  /** As it should read, like "$4" or "Free". */
  price: string;
  shape?: "can" | "box" | "bag" | "bottle";
  /** Red, green and blue from 0 to 1. Without it, items take turns with the theme's colours. */
  color?: [number, number, number];
};

export type VendingMachineProps = {
  /** Up to nine, three to a shelf. */
  items: VendingItem[];
  /** The lit sign. */
  title?: string;
  /** Text of the button once something is in the tray. */
  takeLabel?: string;
  sound?: boolean;
  /** Called when an item has dropped into the tray. */
  onVend?: (item: VendingItem) => void;
  /** Called when it is taken out. */
  onTake?: (item: VendingItem) => void;
  className?: string;
};

type Rig = { vend: (index: number) => void; take: () => void };

const VIEW: MachineView = { target: [0, 3.02, 0], size: [4.9, 7], yaw: -0.3, pitch: 0.1, lens: 24 };
const codeOf = (i: number) => `${"ABC"[Math.floor(i / 3)]}${(i % 3) + 1}`;
const SHELF = [4.02, 2.9, 1.78], COLUMN = [-1.24, -0.46, 0.32], FRONT = 0.42, TRAY_Y = 0.78;

/** Height and half-depth of each kind of product. */
const SIZES = { can: [0.66, 0.2], box: [0.74, 0.14], bag: [0.8, 0.12], bottle: [0.88, 0.17] } as const;

function shapes(): Record<NonNullable<VendingItem["shape"]>, Mesh> {
  const pillow = sheet((u, v) => {
    // Once round the bag: front on the way there, back on the way home.
    const a = u * Math.PI * 2, puff = Math.sin(v * Math.PI) ** 0.55;
    const crimp = 0.012 * Math.sin(u * 60) * (v < 0.08 || v > 0.92 ? 1 : 0);
    return [-Math.cos(a) * 0.29, v * 0.8, Math.sin(a) * (0.012 + 0.13 * puff) + crimp];
  }, 60, 24);
  // Lay the picture flat across the front instead of round it.
  for (let i = 0; i < pillow.data.length; i += 8) pillow.data[i + 6] = pillow.data[i] / 0.58 + 0.5;
  return {
    can: lathe(rounded([[0, 0.02], [0.15, 0], [0.2, 0.07], [0.2, 0.57], [0.155, 0.65], [0.14, 0.66], [0.135, 0.635], [0, 0.635]], 0.025, { open: true }), { wrap: true }),
    bottle: lathe(rounded([[0, 0], [0.17, 0], [0.17, 0.5], [0.06, 0.7], [0.06, 0.8], [0.075, 0.8], [0.075, 0.88], [0, 0.88]], 0.04, { open: true, steps: 5 }), { wrap: true }),
    box: box(0.52, 0.74, 0.28, 0.018),
    bag: pillow,
  };
}

const build = (items: VendingItem[], title: string, sound: boolean, rig: React.RefObject<Rig | null>, landed: () => void): MachineSetup => (m) => {
  const shell = { color: (c: { accent: V3 }) => c.accent, rough: 0.32, coat: 0.7 } as const;
  const chrome = { color: paint.chrome, metal: 1, rough: 0.15 } as const;
  const inner = { color: [0.86, 0.87, 0.88] as Rgb, rough: 0.6 } as const;
  const windowX = -0.46, windowY = 3.14;

  // Case: a front with a window and a hatch cut out, then sides and back.
  m.add(extrude(rect(3.7, 5.9, 0.2), 0.3, 0.09, [rect(2.44, 3.56, 0.1, windowX, windowY - 3.15), rect(1.9, 0.56, 0.1, windowX, TRAY_Y - 3.1)], 5), shell, { at: [0, 3.15, 0.9] });
  m.add(extrude(rect(3.68, 5.88, 0.2), 1.7, 0.05, [rect(3.3, 5.5, 0.1)]), shell, { at: [0, 3.15, -0.05] });
  m.add(box(3.6, 5.8, 0.1), inner, { at: [0, 3.15, -0.8] });
  m.add(box(0.06, 5.4, 1.6, 0.01), inner, { at: [0.82, 3.15, 0.0] });
  for (const x of [-1.5, 1.5]) for (const z of [-0.6, 0.8]) m.add(drum(0.13, 0.22, 0.03), { color: paint.ink }, { at: [x, 0.1, z] });
  m.add(extrude(rect(2.6, 3.72, 0.16), 0.1, 0.035, [rect(2.4, 3.52, 0.08)]), chrome, { at: [windowX, windowY, 1.05] });

  // Shelves, with a coil in every slot.
  const coils: { spin: Part; turn: number }[] = [];
  const coil = tube(Array.from({ length: 150 }, (_, i): V3 => {
    const t = i / 149, a = t * Math.PI * 2 * 5;
    return [Math.sin(a) * 0.25, Math.cos(a) * 0.25, -0.6 + t * 0.86];
  }), 0.014, 6);
  for (const [r, y] of SHELF.entries()) {
    m.add(box(2.5, 0.05, 1.2, 0.012), { color: paint.steel, metal: 0.8, rough: 0.35 }, { at: [windowX, y - 0.03, -0.12] });
    const tags = m.picture(960, 64, (ctx, c) => {
      ctx.fillStyle = css(paint.paper);
      ctx.fillRect(0, 0, 960, 64);
      ctx.textBaseline = "middle";
      COLUMN.forEach((x, i) => {
        const item = items[r * 3 + i];
        if (!item) return;
        const at = ((x - windowX) / 2.42 + 0.5) * 960;
        ctx.textAlign = "right";
        ctx.font = `700 40px ${m.fonts.sans}`;
        ctx.fillStyle = css(blend(c.accent, paint.ink, 0.25));
        ctx.fillText(codeOf(r * 3 + i), at - 14, 34);
        ctx.textAlign = "left";
        ctx.fillStyle = css(paint.ink);
        ctx.fillText(item.price, at + 4, 34);
      });
    });
    m.add(card(rect(2.42, 0.16)), { picture: tags, glow: 0.12, rough: 0.6 }, { at: [windowX, y - 0.06, 0.505] });
    for (const x of COLUMN) coils.push({ spin: m.add(coil, { color: paint.steel, metal: 1, rough: 0.25 }, { at: [x, y + 0.27, -0.1] }), turn: 0 });
  }

  // Products: the one in front, and two waiting behind it.
  const forms = shapes();
  const palette = (i: number): Rgb => {
    const c = m.colors.accent;
    return [c, paint.amber as Rgb, [0.13, 0.52, 0.5] as Rgb, paint.cream, [0.2, 0.24, 0.55] as Rgb, [0.86, 0.36, 0.45] as Rgb][(i + Math.floor(i / 3)) % 6];
  };
  const stock = items.slice(0, 9).map((item, i) => {
    const shape = item.shape ?? (["can", "bag", "box"] as const)[i % 3];
    const label = m.picture(384, 512, (ctx) => {
      const color = item.color ?? palette(i), ink = inkOn(color);
      const round = shape === "can" || shape === "bottle", w = 384, h = 512;
      ctx.fillStyle = css(color);
      ctx.fillRect(0, 0, w, h);
      if (round) {
        // Bare metal at the ends of a can, a cap on a bottle.
        ctx.fillStyle = shape === "can" ? "#cfd2d6" : css(blend(color, [0, 0, 0], 0.35));
        ctx.fillRect(0, 0, w, shape === "can" ? 40 : 70);
        if (shape === "can") ctx.fillRect(0, h - 34, w, 34);
      }
      const spots = round ? [0, 192, 384] : [192];
      for (const x of spots) {
        ctx.save();
        ctx.translate(x, 0);
        if (round) ctx.scale(0.58, 1);
        ctx.fillStyle = css(blend(color, ink, 0.16));
        ctx.beginPath();
        if (i % 3 === 0) ctx.arc(0, 250, 128, 0, 7);
        else if (i % 3 === 1) for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2, d = k % 2 ? 98 : 140;
          ctx.lineTo(Math.cos(a) * d, 250 + Math.sin(a) * d);
        }
        else for (let k = -2; k < 3; k++) ctx.rect(k * 62 - 18, 130, 36, 240);
        ctx.fill();
        ctx.fillStyle = css(ink);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const words = item.name.split(" "), lines = words.length > 1 ? [words[0], words.slice(1).join(" ")] : words;
        let size = 96;
        do ctx.font = `700 ${(size -= 3)}px ${m.fonts.display}`;
        while (Math.max(...lines.map((l) => ctx.measureText(l).width)) > 290);
        lines.forEach((l, k) => ctx.fillText(l, 0, 252 + (k - (lines.length - 1) / 2) * size * 1.02));
        ctx.restore();
      }
    });
    const metal = shape === "can" ? 0.35 : 0;
    const look = { picture: label, rough: shape === "box" ? 0.6 : 0.3, metal, coat: shape === "box" ? 0 : 0.5, spot: `item-${i}` };
    const home: V3 = [COLUMN[i % 3], SHELF[Math.floor(i / 3)] + (shape === "box" ? 0.37 : 0) + 0.02, FRONT - SIZES[shape][1] - 0.02];
    const row = [0, 1, 2].map((k) => m.add(forms[shape], look, { at: [home[0], home[1], home[2] - k * 0.4] }));
    m.spot(`item-${i}`, m.joint([home[0], SHELF[Math.floor(i / 3)] + 0.42, home[2]]), [0.6, 0.88, 0.3]);
    return { row, home, shape };
  });

  m.add(card(rect(2.42, 3.54)), { color: [0.85, 0.93, 1], opacity: 0.045, rough: 0.04, coat: 1 }, { at: [windowX, windowY, 1.02] });

  // Sign.
  const sign = m.picture(1280, 256, (ctx, c) => {
    ctx.fillStyle = css(blend(c.accent, [1, 0.97, 0.9], 0.9));
    ctx.fillRect(0, 0, 1280, 256);
    ctx.fillStyle = css(blend(c.accent, [0, 0, 0], 0.15));
    let size = 190;
    do ctx.font = `700 ${(size -= 4)}px ${m.fonts.display}`;
    while (ctx.measureText(title).width > 1150);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 640, 138);
  });
  m.add(card(rect(3.3, 0.66, 0.1)), { picture: sign, glow: 0.42, coat: 0.6, rough: 0.4 }, { at: [0, 5.52, 1.054] });
  m.add(extrude(rect(3.44, 0.8, 0.16), 0.1, 0.035, [rect(3.24, 0.6, 0.08)]), chrome, { at: [0, 5.52, 1.05] });

  // Panel: display, keypad, coin slot.
  const px = 1.3;
  let message = "";
  const display = m.picture(320, 128, (ctx, c) => {
    ctx.fillStyle = "#0a0c0b";
    ctx.fillRect(0, 0, 320, 128);
    ctx.fillStyle = css(blend(c.accent, [1, 1, 1], 0.25));
    ctx.font = `700 ${message.length > 5 ? 52 : 76}px ${m.fonts.mono}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(message || "HELLO", 160, 68);
  });
  m.add(box(0.74, 2.5, 0.06, 0.02, 0.08), { color: paint.ink, rough: 0.4, coat: 0.4 }, { at: [px, 3.55, 1.06] });
  m.add(card(rect(0.6, 0.26, 0.03)), { picture: display, glow: 0.95, rough: 0.15 }, { at: [px, 4.56, 1.096] });
  const legends = m.picture(384, 512, (ctx) => {
    ctx.fillStyle = css(paint.cream);
    ctx.fillRect(0, 0, 384, 512);
    ctx.fillStyle = css(paint.ink);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 66px ${m.fonts.sans}`;
    [..."ABC123456789"].forEach((k, i) => ctx.fillText(k, ((i % 3) + 0.5) * 128, (Math.floor(i / 3) + 0.53) * 128));
  });
  const button = box(0.17, 0.17, 0.08, 0.02);
  const keys = [..."ABC123456789"].map((k, i) => {
    const at: V3 = [px + ((i % 3) - 1) * 0.21, 4.22 - Math.floor(i / 3) * 0.21, 1.11];
    const part = m.add(button, { color: paint.cream, rough: 0.4 }, { at });
    m.add(card(rect(0.14, 0.14)), { picture: legends, crop: [(i % 3) / 3, 1 - (Math.floor(i / 3) + 1) / 4, 1 / 3, 1 / 4], rough: 0.4 }, { on: part, at: [0, 0, 0.0415] });
    return { k, part, down: 0 };
  });
  m.add(box(0.44, 0.52, 0.06, 0.02, 0.05), { color: paint.steel, metal: 1, rough: 0.3, finish: "brushed" }, { at: [px, 2.95, 1.09] });
  m.add(box(0.035, 0.22, 0.03, 0.01), { color: paint.black, rough: 0.9 }, { at: [px, 3.03, 1.112] });
  m.add(drum(0.06, 0.05, 0.015), chrome, { at: [px, 2.78, 1.13], turn: [Math.PI / 2, 0, 0] });

  // Tray and its flap.
  m.add(box(1.96, 0.62, 0.06), { color: [0.3, 0.3, 0.32], rough: 0.8 }, { at: [windowX, TRAY_Y, 0.3] });
  m.add(box(1.9, 0.05, 0.7, 0.01), { color: paint.steel, metal: 0.8, rough: 0.4 }, { at: [windowX, TRAY_Y - 0.3, 0.62] });
  m.add(extrude(rect(2.04, 0.7, 0.14), 0.1, 0.035, [rect(1.86, 0.52, 0.08)]), chrome, { at: [windowX, TRAY_Y + 0.05, 1.05] });
  const flap = m.joint([windowX, TRAY_Y + 0.31, 1.0]);
  m.add(box(1.84, 0.5, 0.03, 0.01), { color: [0.1, 0.1, 0.11], opacity: 0.22, rough: 0.08, coat: 1, spot: "tray" }, { on: flap, at: [0, -0.26, 0] });
  m.spot("tray", m.joint([windowX, TRAY_Y + 0.05, 1.05]), [1.86, 0.52, 0.1]);

  type Phase = "idle" | "code" | "coil" | "fall" | "tray" | "take";
  let phase: Phase = "idle", clock = 0, active = -1, speed = 0, y = 0, tilt = 0, swing = 0, knock = 0, restock = 0;
  const go = (next: Phase) => {
    phase = next;
    clock = 0;
  };
  const press = (k: string) => {
    keys.find((x) => x.k === k)!.down = 1;
    if (sound) clack(1900, 0.04, 0.2);
  };
  rig.current = {
    vend(i) {
      active = i;
      message = codeOf(i);
      display.draw();
      if (m.still) {
        go("tray");
        landed();
      } else {
        press(message[0]);
        go("code");
      }
      m.wake();
    },
    take() {
      go("take");
      if (sound) clack(260, 0.12, 0.4);
      m.wake();
    },
  };
  return (dt) => {
    clock += dt;
    m.lamps[0] = { at: [windowX, 4.9, 0.75], color: [1, 0.97, 0.9], power: 2.4 };
    m.lamps[1] = { at: [windowX, 2.3, 0.85], color: [1, 0.96, 0.88], power: 1.6 };
    for (const k of keys) {
      k.down = m.ease(k.down, 0, 11, dt);
      k.part.at[2] = 1.11 - k.down * 0.035;
    }
    swing = m.ease(swing, phase === "take" && clock < 0.75 ? 1 : knock * 0.35, 11, dt);
    knock = m.ease(knock, 0, 7, dt);
    flap.turn[0] = -swing * 1.25;
    if (active >= 0) {
      const { row, home, shape } = stock[active], [first, ...rest] = row, c = coils[active];
      const lying = SIZES[shape][1] + 0.02;
      // A box turns round its middle, the rest round their base.
      const drop = TRAY_Y - 0.27 + lying;
      if (phase === "code" && clock > 0.22) {
        press(message[1]);
        go("coil");
      } else if (phase === "coil") {
        // One turn of the coil moves everything along by one place.
        const t = Math.min(1, clock / 1.15), e = t * t * (3 - 2 * t);
        c.spin.turn[2] = -(c.turn + e * Math.PI * 2);
        first.at[2] = home[2] + e * 0.4;
        rest.forEach((p, k) => (p.at[2] = home[2] - (k + 1) * 0.4 + e * 0.4));
        first.turn[0] = Math.max(0, e - 0.78) * 1.2;
        if (sound && Math.floor(clock * 14) !== Math.floor((clock - dt) * 14)) clack(320, 0.05, 0.1);
        if (t >= 1) {
          c.turn += Math.PI * 2;
          speed = 0;
          y = home[1];
          tilt = first.turn[0];
          go("fall");
        }
      } else if (phase === "fall") {
        speed -= 17 * dt;
        y += speed * dt;
        tilt = Math.min(Math.PI / 2, tilt + dt * 3.4);
        if (y < drop) {
          y = drop;
          if (Math.abs(speed) > 1.3) {
            if (sound) clack(200, 0.14, Math.min(0.6, Math.abs(speed) * 0.07));
            knock = Math.min(1, Math.abs(speed) / 9);
            speed *= -0.24;
          } else {
            speed = 0;
            go("tray");
            landed();
          }
        }
        first.at = [home[0] + (windowX - home[0]) * Math.min(1, clock * 1.8), y, home[2] + 0.4 - Math.min(0.12, clock * 0.3)];
        first.turn[0] = tilt;
      } else if (phase === "tray") {
        first.at = [windowX, drop, home[2] + (shape === "box" ? 0.28 : -0.06)];
        first.turn = [Math.PI / 2, 0, 0];
        if (m.still) rest.forEach((p, k) => (p.at[2] = home[2] - k * 0.4));
      } else if (phase === "take") {
        const t = m.still ? 1 : Math.min(1, Math.max(0, clock - 0.18) / 0.75), e = 1 - (1 - t) ** 3;
        first.at = [windowX + e * 0.4, drop + e * 2.1, 0.5 + e * 3.2];
        first.turn = [(1 - e) * (Math.PI / 2), e * -0.3, 0];
        first.scale = t < 0.82 ? 1 + e * 0.1 : Math.max(0.001, (1 - t) / 0.18);
        if (t >= 1) {
          // It goes to the back of the row, ready for the next person.
          row.push(row.shift()!);
          first.scale = 1;
          first.turn = [0, 0, 0];
          restock = m.still ? 0 : 1;
          row.forEach((p, k) => (p.at = [home[0], home[1], home[2] - k * 0.4]));
          message = "";
          display.draw();
          go("idle");
          return true;
        }
      }
    }
    restock = m.ease(restock, 0, 6, dt);
    if (phase === "idle" && active >= 0) stock[active].row[2].at[2] = stock[active].home[2] - 0.8 - restock * 0.3;
    return phase === "code" || phase === "coil" || phase === "fall" || phase === "take" || swing > 0 || knock > 0 || restock > 0 || keys.some((k) => k.down > 0);
  };
};

export function VendingMachine({ items, title = "Snack bar", takeLabel = "Take it", sound = false, onVend, onTake, className }: VendingMachineProps) {
  const [chosen, setChosen] = React.useState<number | null>(null);
  const [state, setState] = React.useState<"idle" | "moving" | "ready">("idle");
  const [taken, setTaken] = React.useState<string | null>(null);
  const rig = React.useRef<Rig | null>(null);
  const arrived = React.useRef(() => {});
  const list = useSame(items);
  const setup = React.useCallback<MachineSetup>((m) => build(list, title, sound, rig, () => arrived.current())(m), [list, title, sound]);
  React.useEffect(() => {
    arrived.current = () => {
      setState("ready");
      if (chosen !== null) onVend?.(items[chosen]);
    };
  });
  // Picking hands over to the machine once React knows which item it is.
  React.useEffect(() => {
    if (state === "moving" && chosen !== null) rig.current?.vend(chosen);
  }, [state, chosen]);
  const item = chosen === null ? null : items[chosen];
  const take = () => {
    if (state !== "ready" || !item) return;
    rig.current?.take();
    setState("idle");
    setTaken(item.name);
    onTake?.(item);
  };

  return (
    <div className={cn("mx-auto flex w-full max-w-md flex-col items-center gap-3", className)}>
      <Machine label={title} setup={setup} view={VIEW} className="aspect-[49/70] w-full">
        {items.slice(0, 9).map((it, i) => (
          <Spot
            key={it.id}
            name={`item-${i}`}
            label={`${codeOf(i)}, ${it.name}, ${it.price}`}
            aria-disabled={state !== "idle"}
            onClick={() => {
              if (state !== "idle") return;
              setChosen(i);
              setTaken(null);
              setState("moving");
            }}
          />
        ))}
        {state === "ready" && <Spot name="tray" label={`${takeLabel}: ${item?.name}`} onClick={take} />}
      </Machine>
      <div aria-live="polite" className="flex min-h-24 flex-col items-center gap-2 text-center">
        {state === "ready" && item ? (
          <>
            <p className="text-foreground">
              <span className="font-medium">{item.name}</span> <span className="text-muted">{item.price}</span>
            </p>
            <button
              type="button"
              onClick={take}
              className="min-h-10 cursor-pointer rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {takeLabel}
            </button>
          </>
        ) : (
          <p className="text-sm text-muted">{state === "moving" ? `${item?.name} is on its way` : taken ? `${taken} is yours. Pick another?` : "Pick anything on the shelves."}</p>
        )}
      </div>
    </div>
  );
}
