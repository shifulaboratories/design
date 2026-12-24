"use client";
/**
 * PaymentCoin: a struck metal coin that spins on its edge while a payment goes through. When it clears, the coin rattles down flat with a check on its face. Tap it to toss it.
 *
 * Use when: a checkout, payout, refund or tip needs a wait and a finish that feel like real money changing hands.
 *
 * Usage:
 * ```tsx
 * <PaymentCoin status={paid ? "paid" : "processing"} amount="$248.00" to="Northwind Studio" />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp, lerp } from "@/lib/motion";
import { Scene, createProgram, fullScreenVertex, mix, type SceneColor, type SceneSetup } from "@/lib/scene";
import { apply, isDark, spin, type Vec3 } from "@/lib/solids";

export type PaymentStatus = "processing" | "paid" | "declined";

export type PaymentCoinProps = {
  status: PaymentStatus;
  /** Already formatted, like "$248.00". */
  amount?: string;
  /** Who is being paid. */
  to?: string;
  /** One or two characters struck on the coin while it spins. */
  symbol?: string;
  /** Small capitals around the rim. */
  rim?: string;
  /** "accent" casts it in the theme's own colour. */
  metal?: "gold" | "silver" | "accent";
  /** Replaces the line for any state. */
  labels?: Partial<Record<PaymentStatus, string>>;
  className?: string;
};

const fragment = `
uniform vec2 uSize; uniform vec3 uEye, uRight, uUp, uAhead, uAt, uU, uV, uN, uMetal; uniform float uDark, uDone, uDull, uGlint, uZoom;
uniform sampler2D uFaces; out vec4 color;
const float H = 0.085;
/** A photo studio: a big window, a strip light, a warm floor. */
vec3 studio(vec3 r) {
  float c = cos(uGlint), s = sin(uGlint);
  r.xz = mat2(c, -s, s, c) * r.xz;
  float window = smoothstep(0.62, 0.3, abs(r.x + 0.35)) * smoothstep(0.5, 0.2, abs(r.y - 0.62));
  float strip = smoothstep(0.13, 0.05, abs(r.x - 0.7)) * smoothstep(-0.5, 0.2, r.y);
  float bars = smoothstep(0.05, 0.0, abs(r.x + 0.35)) * 0.45;
  float sky = smoothstep(-0.35, 1.0, r.y);
  return vec3(0.1) + sky * vec3(0.42, 0.45, 0.5) + max(window - bars, 0.0) * 1.35 + strip * 1.0 + smoothstep(0.1, -0.9, r.y) * vec3(0.24, 0.17, 0.1);
}
/** Height of the design. Left half of the picture is the symbol, right half the result. */
float relief(vec2 p, float soft) {
  vec2 q = clamp(p * 0.5 + 0.5, 0.004, 0.996);
  float a = textureLod(uFaces, vec2(q.x * 0.5, q.y), soft).r, b = textureLod(uFaces, vec2(q.x * 0.5 + 0.5, q.y), soft).r;
  return mix(a, b, uDone);
}
vec4 trace(vec2 at) {
  vec2 s = (at * 2.0 - uSize) / min(uSize.x, uSize.y) * uZoom;
  vec3 ray = normalize(uAhead + uRight * s.x + uUp * s.y);
  vec3 o = uEye - uAt;
  o = vec3(dot(o, uU), dot(o, uV), dot(o, uN));
  vec3 d = vec3(dot(ray, uU), dot(ray, uV), dot(ray, uN));
  float best = 1e5; vec3 n = vec3(0.0); float dent = 0.0, side = 0.0;
  // The two faces.
  float t = (-sign(d.z) * H - o.z) / d.z;
  vec2 p = o.xy + d.xy * t;
  if (dot(p, p) < 1.0 && t > 0.0) {
    best = t; side = -sign(d.z);
    // Both faces read the right way round from their own side.
    vec2 q = vec2(p.x * side, p.y);
    float e = 0.006, lod = 1.0;
    vec2 slope = vec2(relief(q + vec2(e, 0), lod) - relief(q - vec2(e, 0), lod), relief(q + vec2(0, e), lod) - relief(q - vec2(0, e), lod));
    float r = length(p);
    vec2 lean = -slope * 2.1;
    // Lathe marks, and a rolled edge.
    lean += normalize(q + 1e-4) * (sin(r * 240.0) * 0.012 + smoothstep(0.965, 1.0, r) * 1.5);
    n = normalize(vec3(lean.x * side, lean.y, side));
    dent = relief(q, 1.0) - relief(q, 5.0);
  }
  // The edge, with its ridges.
  float a = dot(d.xy, d.xy), b = dot(o.xy, d.xy), c = dot(o.xy, o.xy) - 1.0, h = b * b - a * c;
  if (h > 0.0) {
    float u = (-b - sqrt(h)) / a; vec3 q = o + d * u;
    if (u > 0.0 && u < best && abs(q.z) < H) {
      best = u; dent = 0.0;
      float turn = atan(q.y, q.x), ridge = sin(turn * 110.0) * smoothstep(1.0, 0.75, abs(q.z) / H);
      vec2 round_ = q.xy + vec2(-q.y, q.x) * ridge * 0.55;
      n = normalize(vec3(round_, pow(abs(q.z) / H, 6.0) * sign(q.z) * 0.8));
    }
  }
  if (best < 1e4) {
    vec3 world = normalize(uU * n.x + uV * n.y + uN * n.z), r = reflect(ray, world);
    float facing = max(dot(-ray, world), 0.0), edge = pow(1.0 - facing, 5.0);
    vec3 metal = pow(uMetal, vec3(2.2));
    metal = mix(metal, vec3(dot(metal, vec3(0.33))) * 0.55, uDull);
    // Each spot on the face sees a slightly different part of the room, and lathe marks smear the light around it.
    vec2 spot = o.xy + d.xy * best;
    vec3 seen = normalize(r + (uU * spot.x + uV * spot.y) * 0.55);
    float around = atan(spot.y, spot.x) + uGlint * 2.0;
    float sweep = side != 0.0 ? pow(0.5 + 0.5 * cos(around * 2.0 - 1.1), 3.0) * 0.75 + pow(0.5 + 0.5 * cos(around * 2.0 + 0.4), 14.0) * 0.5 : 0.6;
    vec3 light = studio(seen) * mix(0.42, 1.12, sweep) * mix(1.0, 0.55, uDull);
    vec3 lit = metal * light * 1.32 + metal * max(dot(world, normalize(vec3(-0.4, 1.0, 0.5))), 0.0) * 0.3;
    lit = mix(lit, light, edge * 0.7);
    // Low parts keep a little grime.
    lit *= clamp(1.0 + dent * 1.5, 0.42, 1.25);
    // The highlight blows out softly.
    lit = lit / (1.0 + max(lit - 0.45, 0.0) * 0.55);
    return vec4(pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
  }
  // Its shadow on the table.
  if (ray.y < 0.0) {
    vec3 f = uEye - ray * (uEye.y / ray.y);
    float high = uAt.y;
    vec2 flat_ = uN.xz, dir = length(flat_) > 1e-3 ? normalize(flat_) : vec2(1.0, 0.0);
    vec2 g = f.xz - uAt.xz - vec2(0.12, -0.1) * high;
    vec2 half_ = vec2(abs(uN.y) + H * 1.4, 1.0);
    vec2 k = vec2(dot(g, dir), dot(g, vec2(-dir.y, dir.x)));
    float away = (length(k / half_) - 1.0) * min(half_.x, half_.y);
    float lift = max(0.0, high - sqrt(max(0.0, 1.0 - uN.y * uN.y)));
    float blur = 0.1 + lift * 0.5 + 0.22 * length(flat_);
    float ink = smoothstep(blur, -blur * 0.6, away) * mix(0.34, 0.6, uDark) / (1.0 + lift * 1.3);
    ink += smoothstep(1.0, 0.0, away) * 0.07;
    vec2 rim = abs(at / uSize * 2.0 - 1.0);
    return vec4(0.0, 0.0, 0.0, ink * smoothstep(1.0, 0.72, max(rim.x, rim.y)));
  }
  return vec4(0.0);
}
void main() {
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(float(i & 1), float(i >> 1)) * 0.5 - 0.25;
    vec4 c = trace(gl_FragCoord.xy + o.yx * vec2(1.0, 0.6) + o * vec2(0.4, 1.0));
    sum += vec4(c.rgb * c.a, c.a);
  }
  color = sum / 4.0;
}`;

const FACE = 512;

/** Draws both faces as heights: white is high. */
function engrave(symbol: string, rim: string, result: "check" | "cross", font: string) {
  const sheet = Object.assign(document.createElement("canvas"), { width: FACE * 2, height: FACE });
  const ctx = sheet.getContext("2d")!;
  ctx.fillStyle = "#707070";
  ctx.fillRect(0, 0, FACE * 2, FACE);
  for (const side of [0, 1]) {
    ctx.save();
    ctx.translate(FACE * (side + 0.5), FACE / 2);
    const R = FACE / 2;
    const ring = (radius: number, wide: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide * R;
      ctx.beginPath();
      ctx.arc(0, 0, radius * R, 0, Math.PI * 2);
      ctx.stroke();
    };
    ctx.filter = "blur(1.2px)";
    ring(0.95, 0.1, "#fff");
    ring(0.59, 0.018, "#c8c8c8");
    ctx.fillStyle = "#e4e4e4";
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * R * 0.855, Math.sin(a) * R * 0.855, R * 0.014, 0, Math.PI * 2);
      ctx.fill();
    }
    // Words run around the rim, one letter at a time.
    const letters = [...`${rim.toUpperCase()} • `.repeat(Math.max(1, Math.round(34 / (rim.length + 3))))];
    ctx.font = `700 ${R * 0.135}px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    letters.forEach((letter, i) => {
      ctx.save();
      ctx.rotate((i / letters.length) * Math.PI * 2);
      ctx.fillText(letter, 0, -R * 0.72);
      ctx.restore();
    });
    ctx.fillStyle = ctx.strokeStyle = "#fff";
    if (side === 0) {
      let px = R * 0.86;
      ctx.font = `700 ${px}px ${font}`;
      px *= Math.min(1, (R * 0.86) / ctx.measureText(symbol).width);
      ctx.font = `700 ${px}px ${font}`;
      const box = ctx.measureText(symbol);
      ctx.fillText(symbol, 0, (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
    } else {
      ctx.lineWidth = R * 0.14;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.beginPath();
      const lines = result === "check" ? [[-0.3, 0.02], [-0.08, 0.24], [0.33, -0.22]] : [[-0.23, -0.23], [0.23, 0.23], [NaN, 0], [0.23, -0.23], [-0.23, 0.23]];
      let up = true;
      for (const [x, y] of lines) {
        if (Number.isNaN(x)) up = true;
        else {
          if (up) ctx.moveTo(x * R, y * R);
          else ctx.lineTo(x * R, y * R);
          up = false;
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  return sheet;
}

const metals: Record<"gold" | "silver", SceneColor> = {
  gold: { css: "", rgb: [0.98, 0.76, 0.36] },
  silver: { css: "", rgb: [0.86, 0.88, 0.92] },
};
const flat = { u: [1, 0, 0] as Vec3, v: [0, 0, -1] as Vec3, n: [0, 1, 0] as Vec3 };
const SETTLE = 2.1;

function createCoin() {
  let look = { status: "processing" as PaymentStatus, symbol: "$", rim: "", metal: "gold" as PaymentCoinProps["metal"] };
  let redraw = () => {};
  const setup: SceneSetup = (canvas, _root, again) => {
    const p = createProgram(canvas, fullScreenVertex, fragment);
    if (!p) return null;
    const { gl } = p;
    redraw = again;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    let struck = "";
    /** Which way it leans, how far the face has turned, and seconds since the payment came back. */
    let heading = 0.55;
    let settling = look.status === "processing" ? -1 : 9;
    let twistFrom = 0;
    let twistTo = 0;
    let twist = heading;
    let toss = -1;
    let camera = settling < 0 ? 0 : 1;
    let dull = 0;
    return {
      press() {
        if (settling > SETTLE && toss < 0) toss = 0;
      },
      draw(f) {
        const { status, symbol, rim, metal = "gold" } = look;
        const done = status !== "processing";
        const key = [symbol, rim, status === "declined", f.font].join("|");
        if (key !== struck) {
          struck = key;
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, engrave(symbol, rim, status === "declined" ? "cross" : "check", f.font));
          gl.generateMipmap(gl.TEXTURE_2D);
        }
        if (!done) {
          if (settling >= 0) twist = heading;
          settling = toss = -1;
        } else if (settling < 0) {
          settling = f.still ? 9 : 0;
          twistFrom = twist;
          twistTo = Math.ceil((twist + 5) / (Math.PI * 2)) * Math.PI * 2;
        }
        let lean: number;
        let high = 0;
        if (f.still) {
          heading = 0.62;
          twist = done ? 0 : heading;
          lean = done ? 0 : Math.PI / 2 - 0.1;
          camera = Number(done);
          dull = Number(status === "declined");
          settling = done ? 9 : -1;
        } else if (!done) {
          heading += f.dt * (5.2 + Math.sin(f.time * 0.9) * 1.1);
          twist = heading;
          lean = Math.PI / 2 - 0.09 - Math.sin(f.time * 2.3) * 0.035;
        } else {
          settling += f.dt;
          // A spinning coin circles faster the flatter it lies, then stops dead.
          const s = clamp(settling / SETTLE);
          lean = (Math.PI / 2 - 0.09) * (1 - s) ** 0.72 * (1 - 0.35 * Math.sin(s * Math.PI));
          heading += s < 1 ? f.dt * Math.min(34, 5.5 / Math.max(0.12, Math.sqrt(Math.sin(lean)))) : 0;
          twist = lerp(twistFrom, twistTo, 1 - (1 - clamp(s * 1.15)) ** 2);
        }
        const goal = done && settling > SETTLE * 0.35 ? 1 : 0;
        if (!f.still) {
          camera = damp(camera, goal, 3.2, f.dt);
          dull = damp(dull, Number(status === "declined"), 3, f.dt);
        }
        // Tip it over sideways, then turn the face by twist so the design stays upright.
        const axis: Vec3 = [Math.cos(heading), 0, -Math.sin(heading)];
        let turn = spin(axis, lean);
        let flip = 0;
        if (toss >= 0) {
          toss += f.dt / 0.95;
          if (toss < 1) {
            high = 4 * toss * (1 - toss) * 1.5;
            flip = toss * Math.PI * 4;
          } else {
            // A last rattle where it lands.
            const late = (toss - 1) * 0.95;
            const left = Math.max(0, 1 - late / 0.55);
            heading += f.dt * 26;
            turn = spin([Math.cos(heading), 0, -Math.sin(heading)], left * 0.2);
            lean = left * 0.2;
            if (left === 0) toss = -1;
          }
        }
        const over = spin([1, 0, 0], -flip);
        const place = (v: Vec3) => apply(over, apply(turn, v));
        const [u0, v0, n] = [place(flat.u), place(flat.v), place(flat.n)];
        const [ct, st] = [Math.cos(twist), Math.sin(twist)];
        const u = u0.map((x, i) => x * ct + v0[i] * st) as Vec3;
        const v = v0.map((x, i) => x * ct - u0[i] * st) as Vec3;

        const pitch = lerp(0.2, 1.02, camera) + (f.pointer.over * (f.pointer.y / f.height - 0.5)) * 0.25;
        const yaw = f.pointer.over * (f.pointer.x / f.width - 0.5) * 0.5;
        const look3: Vec3 = [0, lerp(0.92, 0.1, camera) + high * 0.35, 0];
        const [cp, sp, cy, sy] = [Math.cos(pitch), Math.sin(pitch), Math.cos(yaw), Math.sin(yaw)];
        const ahead: Vec3 = [-sy * cp, -sp, -cy * cp];
        p.set("uSize", [canvas.width, canvas.height]);
        p.set("uEye", look3.map((x, i) => x - ahead[i] * 7) as Vec3);
        p.set("uAhead", ahead);
        p.set("uRight", [cy, 0, -sy]);
        p.set("uUp", [-sy * sp, cp, -cy * sp]);
        p.set("uZoom", 0.205);
        p.set("uAt", [0, Math.abs(Math.sin(Math.acos(clamp(n[1], -1, 1)))) * (toss >= 0 && toss < 1 ? 0.3 : 1) + 0.085 * Math.abs(n[1]) + high, 0]);
        p.set("uU", u);
        p.set("uV", v);
        p.set("uN", n);
        p.set("uMetal", metal === "accent" ? mix(f.colors.accent, metals.silver, 0.16).rgb : metals[metal].rgb);
        p.set("uDark", isDark(f) ? 1 : 0);
        p.set("uDone", done ? clamp((settling - 0.25) / 0.5) : 0);
        p.set("uDull", dull * 0.85);
        p.set("uGlint", yaw * 1.6 + Math.sin(f.time * 0.5) * 0.25 * camera);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose: p.dispose,
    };
  };
  return {
    setup,
    set(next: typeof look) {
      look = next;
      redraw();
    },
  };
}

export function PaymentCoin({ status, amount, to, symbol = "$", rim = "Thank you", metal = "gold", labels, className }: PaymentCoinProps) {
  const [coin] = React.useState(createCoin);
  React.useEffect(() => coin.set({ status, symbol, rim, metal }), [coin, status, symbol, rim, metal]);
  const line = labels?.[status] ?? { processing: "Processing payment", paid: "Payment received", declined: "Payment declined" }[status];
  return (
    <div className={cn("flex w-full max-w-sm flex-col items-center text-center text-foreground", className)}>
      <style href="sd-payment-coin" precedence="default">{`
        @keyframes sd-coin-in { from { opacity: 0; transform: translateY(10px); } }
      `}</style>
      <Scene
        setup={coin.setup}
        fallback={<div className="absolute inset-[24%] rounded-full bg-warning" />}
        className={cn("aspect-[1/0.86] w-full", status !== "processing" && "cursor-pointer")}
      />
      {amount && <p className="display text-4xl tabular-nums">{amount}</p>}
      <p role="status" className="mt-2">
        <span key={status} className="inline-block motion-reduce:animate-none!" style={{ animation: "sd-coin-in 400ms cubic-bezier(0.2, 0.9, 0.3, 1) both" }}>
          <span className={cn("font-medium", status === "paid" && "text-success", status === "declined" && "text-danger")}>{line}</span>
          {to && <span className="block text-sm text-muted">{to}</span>}
        </span>
      </p>
    </div>
  );
}
