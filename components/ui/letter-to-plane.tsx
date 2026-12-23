"use client";

/**
 * LetterToPlane: a written letter folds itself, crease by crease, into a paper plane and flies off with a loop.
 *
 * Use when: the page is about sending something, such as a newsletter, an email product, an invitation or a contact page.
 *
 * Usage:
 * ```tsx
 * <LetterToPlane
 *   letter={{ greeting: "Dear you,", lines: ["We wrote something down.", "It is short."], sign: "The team" }}
 *   chapters={[{ title: "Write it." }, { title: "Fold it." }, { title: "Send it." }]}
 * />
 * ```
 */
import * as React from "react";
import { clamp, lerp } from "@/lib/motion";
import { createProgram, mix, type SceneSetup } from "@/lib/scene";
import { isDark } from "@/lib/solids";
import { changes, ease, lean, room, Story, type Chapter, type StoryState } from "@/lib/story";

export type Letter = { greeting: string; lines: string[]; sign?: string };

export type LetterToPlaneProps = {
  /** What is written on the sheet. Long lines wrap. */
  letter: Letter;
  /** Three chapters: the letter, the folding and the flight. */
  chapters: Chapter[];
  as?: "h1" | "h2" | "h3";
  /** How long the story takes, in screen heights. */
  screens?: number;
  className?: string;
};

type P2 = [number, number];
type P3 = [number, number, number];
/** The sheet is 1 wide. y runs up from 0 at the top edge, where the nose will be. */
const LONG = 1.414;
const KEEL = 0.115;
const T = Math.PI / 180;

/** The three creases on the right half, as a point and a direction. What lies to the right of one gets folded. */
const creases: { at: P2; along: P2 }[] = [
  { at: [0, 0], along: [Math.SQRT1_2, -Math.SQRT1_2] },
  { at: [0, 0], along: [Math.sin(22.5 * T), -Math.cos(22.5 * T)] },
  { at: [KEEL, 0], along: [0, -1] },
];
type Facet = { paper: P2[]; flat: P2[]; folded: boolean[] };

/** Cuts the right half of the sheet along every crease. The left half is its mirror image. */
const facets = (() => {
  let list: Facet[] = [{ paper: [[0, 0], [0.5, 0], [0.5, -LONG], [0, -LONG]], flat: [[0, 0], [0.5, 0], [0.5, -LONG], [0, -LONG]], folded: [] }];
  creases.forEach(({ at, along }, c) => {
    const side = ([x, y]: P2) => -((x - at[0]) * along[1] - (y - at[1]) * along[0]);
    const flip = ([x, y]: P2): P2 => {
      const d = side([x, y]);
      return [x + 2 * d * along[1], y - 2 * d * along[0]];
    };
    list = list.flatMap((facet) =>
      [1, -1].flatMap((keep) => {
        const paper: P2[] = [], flat: P2[] = [];
        facet.flat.forEach((a, i) => {
          const j = (i + 1) % facet.flat.length, b = facet.flat[j];
          const da = side(a) * keep, db = side(b) * keep;
          if (da >= -1e-9) {
            paper.push(facet.paper[i]);
            flat.push(a);
          }
          if (da * db < -1e-12) {
            const t = da / (da - db), at_ = (p: P2, q: P2): P2 => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
            paper.push(at_(facet.paper[i], facet.paper[j]));
            flat.push(at_(a, b));
          }
        });
        const area = flat.reduce((sum, [x, y], i) => sum + x * flat[(i + 1) % flat.length][1] - y * flat[(i + 1) % flat.length][0], 0);
        if (flat.length < 3 || Math.abs(area) < 1e-6) return [];
        // The first two creases end up flat on the sheet; the wings only bend.
        return [{ paper, flat: keep > 0 && c < 2 ? flat.map(flip) : flat, folded: [...facet.folded, keep > 0] }];
      }),
    );
  });
  return list;
})();

/** Turns a point around a crease, out of the page. */
function bend([x, y, z]: P3, { at, along }: (typeof creases)[number], angle: number): P3 {
  const [ux, uy] = along, px = x - at[0], py = y - at[1];
  const c = Math.cos(angle), s = Math.sin(angle), d = (ux * px + uy * py) * (1 - c);
  // Rodrigues' formula, with the axis lying in the page.
  return [at[0] + px * c + uy * z * s + ux * d, at[1] + py * c - ux * z * s + uy * d, z * c + (ux * py - uy * px) * s];
}

const turnX = ([x, y, z]: P3, a: number): P3 => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const turnY = ([x, y, z]: P3, a: number): P3 => [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)];
const turnZ = ([x, y, z]: P3, a: number): P3 => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];

/** The flight, as points the plane passes: up, over, round a loop and off to the right. */
const route = (() => {
  const stops: P2[] = [[0, -0.05], [0.02, 0.28], [0.34, 0.5], [0.66, 0.25], [0.46, -0.25], [-0.05, -0.5], [-0.5, -0.38], [-0.56, 0], [-0.28, 0.2], [-0.06, 0], [-0.02, -0.28], [0.22, -0.24], [0.36, 0.06]];
  const out: P2[] = [];
  for (let i = 0; i < stops.length - 1; i++)
    for (let k = 0; k < 24; k++) {
      const [a, b, c, d] = [-1, 0, 1, 2].map((o) => stops[Math.min(stops.length - 1, Math.max(0, i + o))]), t = k / 24;
      out.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)) as P2);
    }
  out.push(stops[stops.length - 1]);
  return out;
})();
/** Which way the plane is heading at each point, without jumps. */
const heading = (() => {
  let last = Math.PI / 2;
  return route.map((_, i) => {
    const a = route[Math.max(0, i - 2)], b = route[Math.min(route.length - 1, i + 2)];
    const raw = Math.atan2(b[1] - a[1], b[0] - a[0]);
    last += Math.atan2(Math.sin(raw - last), Math.cos(raw - last));
    return last;
  });
})();
const along = <V,>(list: V[], t: number, blend: (a: V, b: V, k: number) => V) => {
  const at = clamp(t) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(at));
  return blend(list[i], list[i + 1], at - i);
};

const vertex = `
layout(location = 0) in vec3 aAt; layout(location = 1) in vec3 aNormal; layout(location = 2) in vec2 aPaper; layout(location = 3) in float aDot;
uniform vec2 uSize, uAt; uniform float uScale, uFar, uDpr, uSoft; uniform vec2 uShadow;
out vec3 vAt, vNormal; out vec2 vPaper; out float vDot;
void main() {
  float near = uFar / (uFar - aAt.z);
  vec2 s = uAt + (aAt.xy * near + uShadow) * uScale;
  gl_Position = vec4(s / uSize * 2.0 - 1.0, uSoft > 0.0 ? 0.0 : -aAt.z / 6.0, 1.0);
  gl_PointSize = aDot * uDpr;
  vAt = aAt; vNormal = aNormal; vPaper = aPaper; vDot = aDot;
}`;
const fragment = `
uniform float uFar, uDots, uSoft; uniform vec3 uBack, uTrail; uniform sampler2D uLetter;
in vec3 vAt, vNormal; in vec2 vPaper; in float vDot; out vec4 color;
void main() {
  if (uSoft > 0.0) { color = vec4(0.0, 0.0, 0.0, uSoft); return; }
  if (uDots > 0.5) {
    float a = smoothstep(0.5, 0.36, length(gl_PointCoord - 0.5)) * step(0.1, vDot);
    color = vec4(uTrail * a, a); return;
  }
  vec3 look = normalize(vec3(0.0, 0.0, uFar) - vAt), n = normalize(vNormal);
  bool front = dot(n, look) > 0.0;
  if (!front) n = -n;
  vec3 paper = texture(uLetter, vec2(vPaper.x + 0.5, -vPaper.y / ${LONG})).rgb;
  // Outside: the brand colour, with a pale border and a faint weave.
  vec2 rim = min(vec2(0.5 - abs(vPaper.x), min(-vPaper.y, ${LONG} + vPaper.y)), vec2(1.0));
  float line = min(rim.x, rim.y);
  vec3 back = mix(uBack, vec3(1.0, 0.985, 0.95), smoothstep(0.028, 0.026, line));
  const vec3 SUN = normalize(vec3(-0.45, 0.65, 0.75));
  float lit = max(dot(n, SUN), 0.0);
  vec3 c = front ? paper : back;
  c = pow(c, vec3(2.2)) * (0.56 + 0.6 * lit);
  // Light that shines through from behind.
  c += pow(front ? paper : back, vec3(2.2)) * max(dot(-n, SUN), 0.0) * 0.22;
  color = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

/** Writes the letter on a sheet of paper. */
function write({ greeting, lines, sign }: Letter, body: string, display: string, accent: string) {
  const canvas = Object.assign(document.createElement("canvas"), { width: 768, height: 1086 });
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(0, 0, 768, 1086);
  // An airmail edge.
  for (let x = -40; x < 800; x += 64) {
    ctx.fillStyle = accent;
    for (const y of [0, 1072]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 32, y);
      ctx.lineTo(x + 22, y + 14);
      ctx.lineTo(x - 10, y + 14);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#1d1c1a";
  ctx.font = `600 58px ${display}`;
  ctx.fillText(greeting, 84, 190, 600);
  ctx.font = `400 34px ${body}`;
  ctx.fillStyle = "#3b3936";
  let y = 280;
  for (const text of lines) {
    let row = "";
    for (const word of text.split(" ")) {
      if (row && ctx.measureText(`${row} ${word}`).width > 600) {
        ctx.fillText(row, 84, y);
        y += 54;
        row = word;
      } else row = row ? `${row} ${word}` : word;
    }
    ctx.fillText(row, 84, y);
    y += 82;
  }
  if (sign) {
    ctx.fillStyle = "#1d1c1a";
    ctx.font = `600 42px ${display}`;
    ctx.fillText(sign, 84, Math.min(y + 30, 960), 600);
  }
  return canvas;
}

const plane =
  (letter: Letter) =>
  (story: StoryState): SceneSetup =>
  (canvas, root, redraw) => {
    const made = createProgram(canvas, vertex, fragment);
    if (!made) return null;
    const { gl, set, dispose } = made;
    const changed = changes();
    let ink: unknown = null;
    let gone = false;
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    [3, 3, 2, 1].reduce((offset, size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 36, offset * 4);
      return offset + size;
    }, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    document.fonts?.ready.then(() => {
      if (gone) return;
      ink = null;
      redraw();
    });

    return {
      dispose() {
        gone = true;
        dispose();
      },
      draw(f) {
        if (!changed(f, story) && ink === f.colors) return;
        if (ink !== f.colors) {
          ink = f.colors;
          const probe = root.appendChild(Object.assign(document.createElement("span"), { className: "display", hidden: true }));
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, write(letter, f.font, getComputedStyle(probe).fontFamily, f.colors.accent.css));
          probe.remove();
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        }
        const p = story.current;
        const space = room(f, story);
        const look = lean(f);
        // Corners in, edges in, in half, wings out.
        const angles = [ease(p, 0.13, 0.26) * 178, ease(p, 0.27, 0.4) * 178];
        const half = ease(p, 0.4, 0.5) * 82;
        const wing = ease(p, 0.46, 0.57) * 88;
        const lift = ease(p, 0.5, 0.62);
        const t = clamp((p - 0.6) / 0.38);
        const fly = t * t * (3 - 2 * t);
        const [px, py] = along(route, fly, (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]);
        const head = along(heading, fly, lerp) - Math.PI / 2;
        const rate = along(heading, Math.min(1, fly + 0.02), lerp) - along(heading, Math.max(0, fly - 0.02), lerp);

        const tall = LONG * 1.12;
        const start = Math.min((space.height * 0.86) / tall, (space.width * 0.7) / 1);
        // World units while flying: half the free space.
        const field = Math.min(space.width, space.height * 1.15) / 2.15;
        const scale = lerp(start, field * 0.56, ease(p, 0.46, 0.66)) * lerp(1, 1.7, ease(p, 0.84, 1));
        const tip = ease(p, 0.1, 0.2) * (1 - lift);

        const place = (at: P3): P3 => {
          let q: P3 = [at[0], at[1] + LONG * 0.5, at[2]];
          // Leaning back while it folds, so the flaps show; then rolled onto a wing in the air.
          q = turnY(q, lift * (0.62 - clamp(rate * 1.4, -0.45, 0.45)));
          q = turnX(q, -0.5 * tip - 0.32 * lift);
          q = turnY(q, 0.3 * tip * Math.sin(p * 14) + look.x * 0.22);
          q = turnX(q, look.y * 0.14);
          return turnZ(q, head * lift + (1 - lift) * -0.035);
        };
        const data: number[] = [];
        for (const mirror of [1, -1])
          for (const { paper, folded } of facets) {
            const fold = ([x, y]: P2, up: number): P3 => {
              let q: P3 = [x, y, up];
              folded.slice(0, 2).forEach((on, i) => {
                if (on) q = bend(q, creases[i], angles[i] * T);
              });
              // Paper has thickness, or the layers would fight over the same spot.
              q[2] += (folded[0] && angles[0] > 90 ? 0.0025 : 0) + (folded[1] && angles[1] > 90 ? 0.005 : 0);
              if (folded[2]) q = bend(q, creases[2], -wing * T);
              q = bend(q, { at: [0, 0], along: [0, -1] }, half * T);
              return [q[0] * mirror, q[1], q[2]];
            };
            const spots = paper.map((v) => place(fold(v, 0)));
            const zero = place([0, 0, 0]);
            const [a, b] = [fold(paper[0], 0), fold(paper[0], 1)];
            const normal = place([b[0] - a[0], b[1] - a[1], b[2] - a[2]]).map((v, i) => v - zero[i]);
            for (let i = 1; i < paper.length - 1; i++) for (const k of [0, i, i + 1]) data.push(...spots[k], ...normal, paper[k][0] * mirror, paper[k][1], 0);
          }
        const sheet = data.length / 9;

        // Dots left behind, evenly spaced along the route.
        const ratio = field / scale;
        let walked = 0;
        for (let i = 1, end = fly * (route.length - 1) - 12; i < end; i++) {
          walked += Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]);
          if (walked < 0.05) continue;
          walked = 0;
          const fresh = clamp((end - i) / 10);
          data.push((route[i][0] - px) * ratio, (route[i][1] - py) * ratio, -0.9, 0, 0, 1, 0, 0, fresh * lerp(2.5, 5, i / route.length) * Math.min(1.2, field / 260 + 0.4));
        }

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
        const far = 4.2;
        set("uSize", [f.width, f.height]);
        set("uDpr", canvas.width / f.width);
        set("uScale", scale);
        set("uFar", far);
        set("uBack", f.colors.accent.rgb);
        set("uTrail", mix(f.colors.background, f.colors.foreground, 0.55).rgb);
        const at = [space.x + px * field * lift, f.height - space.y + py * field * lift];

        // A soft shadow on the page: the same shape, stamped faintly a few times.
        gl.enable(gl.BLEND);
        set("uAt", at);
        set("uDots", 0);
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4, r = Math.sqrt(i / 14) * lerp(0.022, 0.06, lift);
          set("uShadow", [lerp(0.02, 0.16, lift) + Math.cos(a) * r, -lerp(0.035, 0.3, lift) + Math.sin(a) * r]);
          set("uSoft", isDark(f) ? 0.045 : 0.016);
          // Flat and depth-tested, so folded layers don't darken it twice.
          gl.clear(gl.DEPTH_BUFFER_BIT);
          gl.drawArrays(gl.TRIANGLES, 0, sheet);
        }
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);
        set("uShadow", [0, 0]);
        set("uSoft", 0);
        set("uDots", 1);
        gl.drawArrays(gl.POINTS, sheet, data.length / 9 - sheet);
        set("uDots", 0);
        gl.disable(gl.BLEND);
        gl.enable(gl.DEPTH_TEST);
        gl.drawArrays(gl.TRIANGLES, 0, sheet);
      },
    };
  };

export function LetterToPlane({ letter, chapters, as, screens = 5.5, className }: LetterToPlaneProps) {
  const { greeting, sign } = letter;
  const text = letter.lines.join("\n");
  const scene = React.useMemo(() => plane({ greeting, lines: text.split("\n"), sign }), [greeting, text, sign]);
  return (
    <Story
      chapters={chapters}
      as={as}
      marks={[0, 0.22, 0.62]}
      screens={screens}
      rest={1}
      scene={scene}
      maxDpr={2}
      label={`A letter that begins “${greeting}” folds itself into a paper plane and flies away`}
      className={className}
    />
  );
}
