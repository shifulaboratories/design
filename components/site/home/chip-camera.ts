/** The camera on the home page's chip. ExplodedChip and the liquid that turns into it both look through it. */
import { clamp, lerp } from "@/lib/motion";
import type { SceneFrame } from "@/lib/scene";
import { view, type Vec3 } from "@/lib/solids";

const smooth = (t: number) => t * t * (3 - 2 * t);
export const CHIP_LENS = 26;

/** `open` runs from 0, closed, to 1, apart. Closed, it holds still, so the liquid lines up with it. */
export function chipCamera(f: SceneFrame, open: number) {
  const apart = smooth(clamp(open / 0.7));
  const target: Vec3 = [0, 0.1, 0];
  const yaw = -0.78 + apart * (0.5 + f.yaw + (f.pointer.x / f.width - 0.5) * 0.25 * f.pointer.over);
  const pitch = clamp(lerp(0.95, 0.42, apart) + f.pitch * apart, 0.1, 1.3);
  const camera = view(f, {
    target,
    width: f.width > 640 ? lerp(5.6, 10.5, apart) : lerp(5.2, 6.4, apart),
    fit: [-2.05, 2.05].flatMap((x) => [-2.05, 2.05].flatMap((z): Vec3[] => [[x, lerp(0.7, 2.85, apart), z], [x, lerp(-0.4, -2.5, apart), z]])),
    lens: CHIP_LENS,
    yaw,
    pitch,
  });
  return { camera, target, yaw, pitch };
}
