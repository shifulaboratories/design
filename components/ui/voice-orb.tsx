"use client";
/**
 * VoiceOrb: a glass orb full of moving light that swells, ripples and rings with a voice. It can listen to a real microphone.
 *
 * Use when: a voice assistant, call or dictation screen needs to show that it is listening, thinking or speaking.
 *
 * Usage:
 * ```tsx
 * const mic = useMicrophone();
 * <VoiceOrb state={mic.stream ? "listening" : "idle"} stream={mic.stream} />
 * <button onClick={mic.stream ? mic.stop : mic.start}>{mic.stream ? "Stop" : "Talk"}</button>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp } from "@/lib/motion";
import { Scene, createProgram, fullScreenVertex, type SceneSetup } from "@/lib/scene";
import { isDark } from "@/lib/solids";

export type VoiceState = "idle" | "listening" | "thinking" | "speaking";

export type VoiceOrbProps = {
  state?: VoiceState;
  /** Sound to react to, from useMicrophone() or a call. Without one, listening and speaking are acted out. */
  stream?: MediaStream | null;
  /** Shown under the orb and read out. Defaults to the state's own words. */
  caption?: string;
  className?: string;
};

const captions: Record<VoiceState, string> = { idle: "Ready when you are", listening: "Listening", thinking: "Thinking", speaking: "Speaking" };

const fragment = `
uniform vec2 uSize; uniform float uTime, uDark, uThink, uAwake; uniform vec4 uSound; uniform vec3 uColor; uniform vec2 uLean;
out vec4 color;
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec3 shift(vec3 c, float a) {
  // Walk around the colour wheel, keeping brightness.
  const vec3 k = vec3(0.57735);
  return clamp(c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - cos(a)), 0.0, 1.0);
}
float studio(vec3 r) {
  float window = smoothstep(0.46, 0.26, abs(r.x + 0.4)) * smoothstep(0.3, 0.14, abs(r.y - 0.56)) * smoothstep(0.0, 0.25, r.z);
  return window + smoothstep(0.14, 0.02, abs(r.x - 0.78)) * smoothstep(-0.7, 0.3, r.y) * 0.55;
}
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - uSize) / min(uSize.x, uSize.y);
  float pixel = 2.0 / min(uSize.x, uSize.y), a = atan(p.y, p.x), far = length(p);
  float low = uSound.x, mid = uSound.y, high = uSound.z, loud = uSound.w;
  // The skin wobbles with the low notes.
  float wave = sin(a * 3.0 + uTime * 1.7) * low * 0.022 + sin(a * 5.0 - uTime * 2.3) * mid * 0.014 + sin(a * 2.0 + uTime * 0.7) * 0.006;
  float radius = 0.56 + loud * 0.06 + wave;
  float r = far / radius;
  vec3 partner = shift(uColor, -0.95), other = shift(uColor, 0.35), light = mix(uColor, vec3(1.0), 0.6);
  vec4 sum = vec4(0.0);

  // Ring of ticks: the voice drawn around the orb.
  float cell = 6.2831853 / 120.0, id = floor(a / cell), at = (fract(a / cell) - 0.5) * cell * far;
  float seat = abs(id / 60.0);
  float note = mix(mix(low, mid, smoothstep(0.0, 0.5, seat)), high, smoothstep(0.5, 1.0, seat));
  float hop = 0.5 + 0.5 * sin(id * 1.7 + uTime * 6.0) * sin(id * 0.6 - uTime * 3.1);
  float comet = pow(fract(-a / 6.2831853 - uTime * 0.55), 5.0) * uThink;
  float tall = 0.012 + note * hop * 0.17 + comet * 0.05, from = 0.7;
  float tick = smoothstep(pixel, 0.0, abs(at) - 0.0055) * smoothstep(pixel, 0.0, abs(far - from - tall) - tall);
  float ink = tick * clamp(0.28 + note * hop * 1.3 + comet, 0.0, 1.0) * mix(0.5, 1.0, uAwake);
  sum = vec4(mix(uColor, partner, seat), 1.0) * ink;

  // Light spilling out behind it.
  float halo = exp(-max(far - radius, 0.0) * 6.5) * (0.2 + loud * 0.4) * mix(0.55, 1.0, uDark) * smoothstep(1.0, 0.75, far);
  sum += vec4(uColor, 1.0) * halo * (1.0 - sum.a);

  float inside = smoothstep(pixel * 2.0, -pixel, far - radius);
  if (inside > 0.0) {
    float z = sqrt(max(0.0, 1.0 - r * r));
    vec3 n = vec3(p / radius, z);
    // Glass pulls the picture inside towards the rim.
    vec2 q = n.xy * (0.62 + 0.38 * (1.0 - z)) + uLean * 0.18 * z;
    q *= turn(uThink * uTime * 1.4 * (1.0 - 0.45 * r));
    vec3 glass = mix(partner * 0.16, uColor * 0.55, smoothstep(0.8, -0.8, n.y + n.x * 0.35));
    vec3 glow = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      float k = float(i), side = mod(k, 2.0) * 2.0 - 1.0;
      vec2 w = turn(k * 0.52 + uTime * 0.11 * side) * q;
      float strength = 0.1 + uAwake * 0.06 + (k < 2.0 ? low : k < 4.0 ? mid : high) * 0.42;
      float y = sin(w.x * (2.1 + k * 0.45) + uTime * (0.75 + k * 0.13) * side + k * 1.9) * strength * cos(w.x * 1.35);
      float d = abs(w.y - y);
      float thin = 0.010 + 0.012 * sin(w.x * 3.0 + k + uTime);
      vec3 hue = k < 2.0 ? uColor : k < 4.0 ? partner : other;
      // A bright thread with a sheet of silk hanging from it.
      float sheet = smoothstep(0.42, 0.0, (w.y - y) * side) * step(0.0, (w.y - y) * side);
      glow += hue * (abs(thin) / (d + 0.006) * 0.34 + sheet * 0.26);
      glow += light * exp(-d * 90.0) * 0.35;
    }
    glow *= smoothstep(1.02, 0.55, r);
    float heart = exp(-dot(q, q) * 5.5);
    vec3 c = glass + glow * (0.6 + loud * 0.75) + light * heart * (0.16 + loud * 0.5 + uThink * 0.16);
    c = 1.0 - exp(-c * 1.35);
    float rim = pow(1.0 - z, 3.2);
    c += mix(uColor, light, 0.5) * rim * 0.75;
    c += partner * pow(max(-n.y, 0.0), 2.5) * rim * 0.8;
    c += studio(reflect(vec3(0.0, 0.0, -1.0), n)) * (0.26 + rim * 0.4);
    sum = mix(sum, vec4(clamp(c, 0.0, 1.0), 1.0), inside);
  }
  color = clamp(sum, 0.0, 1.0);
}`;

/** Low, middle and high notes, and the overall loudness, each 0 to 1. */
type Sound = [number, number, number, number];

/** Made-up speech: words with gaps between them. */
function pretend(time: number, strength: number): Sound {
  const word = clamp(Math.sin(time * 2.1) * 0.7 + Math.sin(time * 3.7 + 1) * 0.5 + 0.25);
  const buzz = (speed: number, off: number) => 0.55 + 0.45 * Math.sin(time * speed + off) * Math.sin(time * speed * 0.37 + off);
  return [word * buzz(9, 0), word * buzz(13, 2) * 0.9, word * buzz(19, 4) * 0.7, word * 0.75].map((v) => v * strength) as Sound;
}

function createOrb() {
  let state: VoiceState = "idle";
  let ear: { analyser: AnalyserNode; data: Uint8Array<ArrayBuffer> } | null = null;
  let redraw = () => {};

  const hear = (): Sound => {
    const { analyser, data } = ear!;
    analyser.getByteFrequencyData(data);
    const band = (from: number, to: number) => {
      // Hertz to slots in the list.
      const slot = (hz: number) => Math.min(data.length - 1, Math.round((hz / (analyser.context.sampleRate / 2)) * data.length));
      const part = data.subarray(slot(from), slot(to) + 1);
      return clamp((part.reduce((sum, v) => sum + v, 0) / part.length / 255 - 0.12) * 1.6);
    };
    const [low, mid, high] = [band(80, 350), band(350, 1600), band(1600, 6000)];
    return [low, mid, high, clamp(low * 0.5 + mid * 0.6 + high * 0.3)];
  };

  const setup: SceneSetup = (canvas, _, again) => {
    const p = createProgram(canvas, fullScreenVertex, fragment);
    if (!p) return null;
    redraw = again;
    const now: Sound = [0, 0, 0, 0];
    let think = 0;
    let awake = 0;
    let clock = 0;
    return {
      draw(f) {
        const goal: Sound = f.still
          ? state === "idle" ? [0.12, 0.1, 0.1, 0.1] : [0.7, 0.55, 0.4, 0.5]
          : ear && state === "listening" ? hear()
          : state === "speaking" ? pretend(f.time, 1)
          : state === "listening" ? pretend(f.time * 0.8, 0.45)
          : [0.05, 0.05, 0.05, 0.06 + Math.sin(f.time * 1.4) * 0.05];
        // Up fast and down slowly, the way a meter falls.
        goal.forEach((v, i) => (now[i] = f.still ? v : damp(now[i], v, v > now[i] ? 22 : 7, f.dt)));
        const to = (from: number, on: boolean) => (f.still ? Number(on) : damp(from, Number(on), 4, f.dt));
        think = to(think, state === "thinking");
        awake = to(awake, state !== "idle");
        clock += f.dt * (0.7 + now[3] * 2.2 + think * 0.8);
        p.gl.viewport(0, 0, canvas.width, canvas.height);
        p.set("uSize", [canvas.width, canvas.height]);
        p.set("uTime", f.still ? 5.2 : clock + 3);
        p.set("uThink", f.still ? 0 : think);
        p.set("uAwake", awake);
        p.set("uSound", now);
        p.set("uColor", f.colors.accent.rgb);
        p.set("uDark", isDark(f) ? 1 : 0);
        p.set("uLean", [(f.pointer.x / f.width - 0.5) * f.pointer.over, (0.5 - f.pointer.y / f.height) * f.pointer.over]);
        p.gl.drawArrays(p.gl.TRIANGLES, 0, 3);
      },
      dispose: p.dispose,
    };
  };

  return {
    setup,
    setState(next: VoiceState) {
      state = next;
      redraw();
    },
    /** Starts reading a stream. Returns a function that stops. */
    listen(stream: MediaStream) {
      const context = new AudioContext();
      const analyser = new AnalyserNode(context, { fftSize: 1024, smoothingTimeConstant: 0.6 });
      const source = context.createMediaStreamSource(stream);
      source.connect(analyser);
      void context.resume();
      ear = { analyser, data: new Uint8Array(analyser.frequencyBinCount) };
      return () => {
        ear = null;
        source.disconnect();
        void context.close();
      };
    },
  };
}

/** Asks for the microphone on `start`. Call it from a click, and `stop` to turn the microphone off again. */
export function useMicrophone() {
  const [stream, setStream] = React.useState<MediaStream | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  React.useEffect(() => () => stream?.getTracks().forEach((track) => track.stop()), [stream]);
  const start = async () => {
    setError(null);
    try {
      setStream(await navigator.mediaDevices.getUserMedia({ audio: true }));
    } catch {
      setError("The microphone is off or blocked. Allow it in your browser and try again.");
    }
  };
  return { stream, error, start, stop: () => setStream(null) };
}

export function VoiceOrb({ state = "idle", stream = null, caption, className }: VoiceOrbProps) {
  const [orb] = React.useState(createOrb);
  React.useEffect(() => orb.setState(state), [orb, state]);
  React.useEffect(() => (stream ? orb.listen(stream) : undefined), [orb, stream]);
  return (
    <div className={cn("flex w-full max-w-md flex-col items-center text-foreground", className)}>
      <Scene
        setup={orb.setup}
        maxDpr={1.5}
        fallback={<div className="absolute inset-[22%] rounded-full bg-accent" />}
        className="aspect-square w-full"
      />
      <p role="status" className="text-lg font-medium tracking-tight">{caption ?? captions[state]}</p>
    </div>
  );
}
