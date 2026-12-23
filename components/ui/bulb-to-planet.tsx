"use client";

/**
 * BulbToPlanet: an idea takes off. A light bulb switches on, swells into a hot-air balloon, climbs through the clouds and ends as a ringed planet.
 *
 * Use when: a page tells the story of something small getting big, such as a launch, an accelerator, a studio or a funding round.
 *
 * Usage:
 * ```tsx
 * <BulbToPlanet
 *   chapters={[
 *     { title: "It starts with an idea." },
 *     { title: "Then it leaves the ground." },
 *     { title: "One day it has its own orbit.", actions: <a href="/apply">Apply now</a> },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { clamp, lerp } from "@/lib/motion";
import { createProgram, fullScreenVertex, type SceneSetup } from "@/lib/scene";
import { changes, ease, lean, room, Story, type Chapter, type StoryState } from "@/lib/story";

export type BulbToPlanetProps = {
  /** Three chapters: the bulb, the balloon and the planet. */
  chapters: Chapter[];
  as?: "h1" | "h2" | "h3";
  /** How long the story takes, in screen heights. */
  screens?: number;
  className?: string;
};

const fragment = `
uniform vec2 uSize, uAt; uniform float uDpr, uScale;
uniform float uLit, uCloth, uWorld, uNight, uClimb, uRing, uSpin, uRope;
uniform vec4 uNeck; /* wide end, narrow end, length, blend */
uniform vec4 uBase; uniform vec3 uBasket; uniform vec2 uLean; uniform vec3 uAccent;
out vec4 color;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; }
  return s;
}
float blend(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float line(vec3 p, vec3 a, vec3 b) { vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }

/** The round part: a ball and a cone that together are a bulb, a balloon or, with no cone left, a planet. */
float skin(vec3 p) {
  float ball = length(p) - 1.0;
  float b = (uNeck.x - uNeck.y) / uNeck.z, a = sqrt(max(1.0 - b * b, 0.0));
  vec2 q = vec2(length(p.xz), -p.y);
  float k = dot(q, vec2(-b, a));
  float cone = k < 0.0 ? length(q) - uNeck.x : k > a * uNeck.z ? length(q - vec2(0.0, uNeck.z)) - uNeck.y : dot(q, vec2(a, b)) - uNeck.x;
  // A balloon's cloth bulges between its seams.
  float seams = abs(sin(atan(p.x, p.z) * 8.0 + uSpin * 8.0));
  return blend(ball, cone, uNeck.w) - 0.035 * uCloth * (1.0 - uWorld) * (sqrt(seams) - 0.6) * smoothstep(1.0, 0.7, abs(p.y));
}
/** The screw cap, which turns into the basket and then into a moon. */
float cap(vec3 p) {
  p -= uBase.xyz;
  float a = atan(p.x, p.z), r = length(p.xz);
  float thread = 0.022 * sin(p.y * 42.0 + a);
  vec2 c = vec2(r - 0.4 - thread * step(-0.24, p.y), abs(p.y) - 0.3);
  float screw = length(max(c + 0.05, 0.0)) + min(max(c.x, c.y) + 0.05, 0.0) - 0.05;
  screw = min(screw, length(p * vec3(1.0, 1.6, 1.0) + vec3(0.0, 0.52, 0.0)) - 0.22);
  vec3 q = abs(p) - vec3(0.27, 0.2, 0.27) - p.y * vec3(0.12, 0.0, 0.12) + 0.07;
  float basket = length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.07;
  basket = max(basket, -(length(max(abs(p - vec3(0.0, 0.2, 0.0)) - vec3(0.2, 0.14, 0.2), 0.0)) - 0.03));
  float d = mix(screw, basket, uBasket.x);
  return mix(d, length(p) - uBase.w, uBasket.y) ;
}
float ropes(vec3 p) {
  if (uRope < 0.01) return 1e3;
  p.xz = abs(p.xz);
  return line(p, vec3(0.17, -uNeck.z * 0.96, 0.17), vec3(0.25, uBase.y + 0.2, 0.25)) - 0.011 * uRope;
}
float map(vec3 p) { return min(min(skin(p), cap(p) * 0.85), ropes(p)); }
vec3 normalAt(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.0015;
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
/** How close a line of sight comes to a stretch of filament. */
float near(vec3 ro, vec3 rd, vec3 a, vec3 b) {
  vec3 u = b - a, w = a - ro;
  float uu = dot(u, u), ud = dot(u, rd), uw = dot(u, w), dw = dot(rd, w);
  float s = clamp((ud * dw - uw) / max(uu - ud * ud, 1e-4), 0.0, 1.0);
  vec3 q = a + u * s - ro;
  return length(q - rd * dot(q, rd));
}
const vec3 WARM = vec3(1.0, 0.72, 0.36);

vec3 sky(vec2 at) {
  vec2 q = at / uSize.y;
  // A dark room, then dusk, then space.
  vec3 wall = vec3(0.045, 0.04, 0.05) * (0.7 + 0.5 * q.y);
  float halo = length((at - uAt) / uScale);
  wall += WARM * uLit * (0.26 * exp(-halo * 0.62) + 0.3 * exp(-halo * 1.9));
  float h = q.y - uClimb * 0.16;
  vec3 dusk = mix(vec3(0.98, 0.5, 0.28), vec3(0.55, 0.2, 0.36), smoothstep(-0.02, 0.2, h));
  dusk = mix(dusk, vec3(0.13, 0.12, 0.33), smoothstep(0.1, 0.42, h));
  dusk = mix(dusk, vec3(0.04, 0.06, 0.2), smoothstep(0.4, 1.0, h));
  vec3 space = mix(vec3(0.012, 0.014, 0.035), vec3(0.05, 0.03, 0.09), fbm(q * 2.2 + 4.0) * smoothstep(0.9, 0.1, abs(q.y - 0.5 + (q.x - 0.9) * 0.4)));
  float dusky = smoothstep(0.0, 1.0, uCloth);
  vec3 c = mix(wall, dusk, dusky);
  c = mix(c, space, uNight);
  // Stars come out from the top down.
  float out_ = clamp(uNight * 1.3 + (q.y - 0.75) * dusky, 0.0, 1.0);
  for (int i = 0; i < 2; i++) {
    vec2 g = at / (i == 0 ? 34.0 : 71.0), cell = floor(g);
    float r = hash(cell + float(i) * 17.0);
    vec2 spot = vec2(hash(cell + 3.7), hash(cell + 9.1)) * 0.7 + 0.15;
    c += vec3(0.9, 0.94, 1.0) * step(0.62, r) * out_ * smoothstep(i == 0 ? 0.9 : 1.5, 0.2, length(fract(g) - spot) * (i == 0 ? 34.0 : 71.0)) * (0.35 + r * 0.6);
  }
  return c;
}
/** Banks of cloud that sink past as the balloon climbs. \`front\` ones pass before it. */
vec4 clouds(vec2 at, bool front) {
  vec4 sum = vec4(0.0);
  float show = uCloth * (1.0 - smoothstep(0.55, 1.0, uNight));
  if (show < 0.01) return sum;
  vec2 q = at / uSize.y;
  for (int i = 0; i < 2; i++) {
    float n = float(i) + (front ? 2.0 : 0.0), deep = 1.0 + n * 0.55;
    vec2 u = vec2(q.x * (2.4 - n * 0.35) + n * 5.3 + uSpin * 0.05 * deep, q.y * 3.4);
    float level = 0.34 - n * 0.09 - (uClimb - 0.35) * deep * 0.62;
    float puff = fbm(u) * 0.75 + fbm(u * 2.7 + 8.0) * 0.25;
    float a = smoothstep(0.0, 0.17, puff * 0.5 - 0.12 - abs(q.y - level) * (1.15 - n * 0.1));
    float top = smoothstep(-0.12, 0.2, q.y - level + (puff - 0.5) * 0.5);
    vec3 c = mix(vec3(0.42, 0.2, 0.4), vec3(1.0, 0.72, 0.6), top);
    c = mix(c, vec3(0.2, 0.18, 0.4), uNight * 0.8);
    a *= show * (front ? 0.92 : 0.75);
    sum = vec4(mix(sum.rgb, c, a), a + sum.a * (1.0 - a));
  }
  return sum;
}
void over(inout vec3 under, vec4 c) { under = mix(under, c.rgb, c.a); }

void main() {
  vec2 at = gl_FragCoord.xy / uDpr;
  vec3 c = sky(at);
  { vec4 k = clouds(at, false); c = c * (1.0 - k.a) + k.rgb * k.a; }

  vec2 s = (at - uAt) / uScale;
  vec3 ro = vec3(0.0, 0.0, 11.0), rd = normalize(vec3(s / 11.0, -1.0));
  // Tipping the world a little: a pointer's lean, and a planet's tilt.
  float tip = uLean.y * 0.12 + uWorld * 0.36, yaw = uLean.x * 0.25;
  ro.yz *= turn(-tip); rd.yz *= turn(-tip);
  ro.xz *= turn(yaw); rd.xz *= turn(yaw);
  ro.xy *= turn(-uWorld * 0.32); rd.xy *= turn(-uWorld * 0.32);
  vec3 sun = normalize(mix(vec3(-0.55, 0.45, 0.7), vec3(-0.7, 0.5, 0.85), uWorld));

  // The ring lies flat around the middle. What is behind the planet is drawn first.
  float ringAt = -ro.y / rd.y;
  vec3 onRing = ro + rd * ringAt;
  float far = length(onRing.xz);
  vec4 ring = vec4(0.0);
  if (uRing > 0.01) {
    float outer = mix(1.0, 2.25, uRing), inner = mix(1.0, 1.38, uRing), px = 1.5 / (uScale * uDpr) / max(abs(rd.y), 0.05);
    float a = smoothstep(inner - px, inner + px, far) * smoothstep(outer + px, outer - px, far);
    float grain = 0.55 + 0.45 * noise(vec2(far * 34.0, 1.0)) * noise(vec2(far * 11.0, 7.0)) * 2.0;
    a *= grain * (1.0 - 0.85 * smoothstep(0.035, 0.015, abs(far - mix(1.0, 1.86, uRing))));
    float along = dot(onRing, sun), off = length(onRing - sun * along);
    float shade = along < 0.0 ? smoothstep(0.94, 1.06, off) : 1.0;
    ring = vec4(mix(mix(uAccent, vec3(1.0, 0.9, 0.78), 0.62), vec3(1.0), 0.15) * (0.08 + 0.92 * shade), a * 0.92 * smoothstep(0.0, 0.25, uRing));
  }

  // March to the surface, only near it.
  float t = 11.0 - 4.4, close = 1e3, best = t;
  if (abs(s.x) < 2.9 && abs(s.y) < 3.4) for (int i = 0; i < 90 && t < 15.5; i++) {
    float d = map(ro + rd * t);
    if (d / t < close) { close = d / t; best = t; }
    if (d < 0.0012) break;
    t += d * 0.82;
  }
  float pixel = 1.0 / (uScale * uDpr * 11.0);
  float cover = 1.0 - smoothstep(0.0002, 0.0002 + pixel * 1.4, close);

  if (uRing > 0.01 && (cover < 0.5 || ringAt > best)) over(c, ring);
  // Air around the planet.
  vec3 q = ro - rd * dot(ro, rd);
  if (uWorld > 0.0) c += mix(uAccent, vec3(1.0, 0.8, 0.65), 0.4) * uWorld * exp(-max(length(q) - 1.0, 0.0) * 9.0) * 0.55 * smoothstep(-0.7, 0.6, dot(normalize(q), sun));

  if (cover > 0.0) {
    vec3 p = ro + rd * best, n = normalAt(p);
    float dSkin = skin(p), dCap = cap(p) * 0.85, dRope = ropes(p);
    float facing = max(dot(n, -rd), 0.0), edge = pow(1.0 - facing, 3.0), light = max(dot(n, sun), 0.0);
    vec3 r = reflect(rd, n), body;
    if (dSkin < min(dCap, dRope)) {
      // Glass: you see the room, the wire inside and a window's reflection.
      vec3 glass = c * 0.9 + vec3(0.02);
      float pane = smoothstep(0.2, 0.17, abs(r.x + 0.68)) * smoothstep(0.3, 0.27, abs(r.y - 0.6)) * step(0.02, abs(r.y - 0.6)) * step(0.015, abs(r.x + 0.68));
      glass += vec3(0.85, 0.9, 1.0) * (pane * 0.42 * step(0.0, r.z) + edge * 0.3);
      float wire = 1e3, stem = 1e3;
      vec3 a = vec3(-0.34, 0.12, 0.0);
      for (int i = 1; i <= 8; i++) {
        vec3 b = vec3(-0.34 + 0.085 * float(i), 0.12 + ((i & 1) == 1 ? 0.2 : 0.0), 0.05 * sin(float(i)));
        wire = min(wire, near(ro, rd, a, b)); a = b;
      }
      stem = min(near(ro, rd, vec3(-0.34, 0.12, 0.0), vec3(-0.1, -1.2, 0.0)), near(ro, rd, vec3(0.34, 0.12, 0.0), vec3(0.1, -1.2, 0.0)));
      glass = mix(glass, vec3(0.5, 0.48, 0.46), smoothstep(0.018, 0.01, stem) * 0.8);
      glass = mix(glass, vec3(0.45, 0.4, 0.38), smoothstep(0.02, 0.012, wire));
      glass += (vec3(1.0, 0.93, 0.8) * smoothstep(0.03, 0.012, wire) * 1.4 + WARM * (exp(-wire * 9.0) * 1.1 + exp(-wire * 2.4) * 0.62)) * uLit;

      // Cloth: striped panels, lit from the side and from the flame inside.
      float angle = atan(p.x, p.z) + uSpin, panel = floor(angle * 8.0 / 3.14159265);
      vec3 dye = mod(panel, 2.0) < 1.0 ? uAccent : vec3(0.98, 0.93, 0.86);
      dye = mix(dye, vec3(0.22, 0.1, 0.2), smoothstep(0.03, 0.0, abs(p.y + 0.18) - 0.09) * 0.92);
      float seam = smoothstep(0.0, 0.12, abs(sin(angle * 8.0)));
      vec3 cloth = pow(dye, vec3(1.6)) * (vec3(0.3, 0.24, 0.42) + vec3(1.05, 0.82, 0.66) * light) * (0.72 + 0.28 * seam);
      cloth += dye * WARM * (0.75 * smoothstep(0.5, -1.5, p.y)) + edge * vec3(0.9, 0.45, 0.4) * 0.3;

      // Planet: the stripes let go and become weather.
      float lon = atan(p.x, p.z) + uSpin, lat = asin(clamp(p.y, -1.0, 1.0));
      vec2 w = vec2(cos(lon), sin(lon)) * cos(lat);
      float swirl = fbm(vec2(w.x * 2.2 + w.y * 1.3 + 5.0, lat * 5.0 + w.y * 0.8)) - 0.47;
      float band = lat * 7.0 + swirl * 2.6;
      vec3 deep = pow(uAccent, vec3(1.7)) * 0.62, pale = mix(uAccent, vec3(1.0, 0.93, 0.84), 0.78);
      vec3 gas = mix(deep, pale, smoothstep(-0.7, 0.8, sin(band)) * 0.85 + 0.1 * sin(band * 3.1 + swirl * 5.0));
      gas = mix(gas, uAccent, smoothstep(0.35, 0.8, noise(vec2(band * 1.3, 3.0))) * 0.55);
      vec2 eye = vec2(mod(lon - 0.4 + 3.14159, 6.28318) - 3.14159, (lat + 0.42) * 2.1);
      gas = mix(gas, mix(vec3(1.0, 0.95, 0.88), uAccent * 0.75, 0.5 + 0.5 * sin(length(eye) * 40.0 + atan(eye.y, eye.x) * 2.0)), smoothstep(0.32, 0.2, length(eye)) * 0.85);
      float day = smoothstep(-0.12, 0.75, dot(n, sun));
      vec3 air = mix(uAccent, vec3(1.0, 0.85, 0.7), 0.5);
      vec3 globe = gas * (day * 1.12 + 0.012) + air * pow(1.0 - facing, 2.2) * day * 0.85;
      if (uRing > 0.3) {
        // The ring's shadow falls across the clouds.
        float k = -p.y / sun.y; vec3 hit = p + sun * k; float away = length(hit.xz);
        if (k > 0.0) globe *= 1.0 - 0.62 * uRing * smoothstep(1.36, 1.44, away) * smoothstep(2.28, 2.2, away);
      }
      body = mix(mix(glass, cloth, smoothstep(0.12, 0.75, uCloth)), globe, uWorld);
    } else {
      vec3 b = p - uBase.xyz;
      float metalShade = 0.25 + 0.75 * smoothstep(-0.3, 0.9, r.y) + smoothstep(0.16, 0.05, abs(r.x + 0.5)) * 0.9;
      vec3 brass = vec3(0.62, 0.58, 0.54) * metalShade * (0.35 + 0.5 * light) + WARM * uLit * 0.4 * smoothstep(-0.2, 0.4, b.y);
      if (b.y < -0.29) brass *= 0.5;
      float weave = 0.72 + 0.28 * sin(b.y * 88.0) * sin((b.x + b.z) * 44.0 + step(0.0, sin(b.y * 44.0)) * 3.14159);
      vec3 wicker = vec3(0.6, 0.36, 0.2) * weave * (vec3(0.4, 0.32, 0.45) + vec3(1.0, 0.8, 0.6) * light) + WARM * 0.35 * smoothstep(0.05, 0.25, b.y);
      if (b.y > 0.17) wicker = vec3(0.34, 0.17, 0.12) * (0.6 + light);
      float pits = fbm(b.xy * 16.0 + 2.0);
      vec3 rock = vec3(0.72, 0.7, 0.74) * (0.6 + pits * 0.7) * smoothstep(-0.05, 0.7, dot(n, sun));
      body = mix(mix(brass, wicker, smoothstep(0.3, 0.8, uBasket.x)), rock, uBasket.y);
      if (dRope < dCap) body = vec3(0.3, 0.2, 0.2);
    }
    c = mix(c, body, cover);
  }
  // The burner, roaring under the cloth.
  float fire = uRope * (1.0 - uWorld);
  if (fire > 0.01) {
    vec2 f = s - vec2(0.0, -uNeck.z - 0.28);
    f.x += sin(f.y * 14.0 + uClimb * 50.0) * 0.018;
    float body = length(f * vec2(1.0 + max(f.y, 0.0) * 5.0, 0.42)) ;
    c += (vec3(1.0, 0.9, 0.6) * smoothstep(0.1, 0.02, body) + WARM * exp(-length(f) * 7.0) * 0.55) * fire;
  }
  if (uRing > 0.01 && ringAt < best && cover > 0.5) over(c, ring);
  { vec4 k = clouds(at, true); c = c * (1.0 - k.a) + k.rgb * k.a; }
  color = vec4(clamp(c, 0.0, 1.0) + (hash(gl_FragCoord.xy) - 0.5) / 170.0, 1.0);
}`;

const scene =
  (story: StoryState): SceneSetup =>
  (canvas) => {
    const made = createProgram(canvas, fullScreenVertex, fragment);
    if (!made) return null;
    const { gl, set, dispose } = made;
    const changed = changes();
    return {
      dispose,
      draw(f) {
        if (!changed(f, story)) return;
        const p = story.current;
        const space = room(f, story);
        const look = lean(f);
        // Bulb to balloon, then balloon to planet.
        const cloth = ease(p, 0.24, 0.42);
        const world = ease(p, 0.66, 0.82);
        const gather = ease(p, 0.6, 0.76);
        const wide = lerp(lerp(0.47, 0.97, cloth), 0.6, gather);
        const thin = lerp(lerp(0.4, 0.2, cloth), 0.5, gather);
        const long = Math.max(lerp(lerp(1.24, 1.5, cloth), 0.12, gather), (wide - thin) * 1.02 + 0.001);

        // The whole of it has to fit: lamp and cap, balloon and basket, planet and ring.
        const tall = lerp(lerp(3.35, 4.1, cloth), 3, world);
        const across = lerp(2.6, 4.7, world);
        const scale = Math.min((space.height * 0.86) / tall, (space.width * 0.94) / across);
        const middle = lerp(lerp(0.45, 0.82, cloth), 0, world);
        const bob = ease(p, 0.36, 0.5) * (1 - world) * Math.sin(p * 26) * 0.05;

        const orbit = 2.2 + p * 3.4;
        const moon = [Math.cos(orbit) * 1.7, 1.5, Math.sin(orbit) * 1.2];
        const drop = [0, lerp(-1.46, -2.2, cloth), 0];
        const hung = ease(p, 0.62, 0.82);

        gl.viewport(0, 0, canvas.width, canvas.height);
        set("uSize", [f.width, f.height]);
        set("uDpr", canvas.width / f.width);
        set("uAt", [space.x + look.x * 8, f.height - space.y + (middle + bob) * scale]);
        set("uScale", scale);
        set("uLit", ease(p, 0.05, 0.15) * (1 - ease(p, 0.34, 0.46)));
        set("uCloth", cloth);
        set("uWorld", world);
        set("uNight", ease(p, 0.58, 0.8));
        set("uClimb", clamp((p - 0.24) / 0.5) * 1.35);
        set("uRing", ease(p, 0.76, 0.93));
        set("uSpin", p * 5);
        set("uRope", ease(p, 0.36, 0.44) * (1 - ease(p, 0.6, 0.66)));
        set("uNeck", [wide, thin, long, lerp(lerp(0.75, 0.06, cloth), 0.3, gather)]);
        set("uBase", [...drop.map((v, i) => lerp(v, moon[i], hung)), 0.15]);
        set("uBasket", [cloth, ease(p, 0.6, 0.7), 0]);
        set("uLean", [look.x, look.y]);
        set("uAccent", f.colors.accent.rgb);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  };

export function BulbToPlanet({ chapters, as, screens = 6, className }: BulbToPlanetProps) {
  return (
    <Story
      chapters={chapters}
      as={as}
      marks={[0, 0.3, 0.72]}
      screens={screens}
      rest={0.98}
      scene={scene}
      night="#0b0a10"
      label="A light bulb switches on, becomes a hot-air balloon, climbs above the clouds and turns into a planet with a ring"
      className={className}
    />
  );
}
