/**
 * Turns a logo or a word into numbers a shader can light: how far each point is from the edge, and
 * how far it would puff out if you blew air into it. Used with lib/scene.tsx and lib/shader.tsx.
 */
export type Outline = {
  /** The `d` of an SVG path. Join several into one string. */
  path?: string;
  /** The path's viewBox. */
  viewBox?: string;
  fillRule?: CanvasFillRule;
  /** Letters to draw instead of a path. */
  text?: string;
};

/** Draws an outline in white, as large as fits in the middle `fill` share of the canvas. */
export function drawOutline(ctx: CanvasRenderingContext2D, { path, viewBox = "0 0 24 24", fillRule = "nonzero", text }: Outline, fontFamily: string, fill = 1, weight = 800) {
  const { width, height } = ctx.canvas;
  ctx.save();
  ctx.fillStyle = "#fff";
  if (path) {
    const [x, y, w, h] = viewBox.split(/[\s,]+/).map(Number);
    const scale = Math.min((width * fill) / w, (height * fill) / h);
    ctx.translate(width / 2 - (x + w / 2) * scale, height / 2 - (y + h / 2) * scale);
    ctx.scale(scale, scale);
    ctx.fill(new Path2D(path), fillRule);
  } else if (text) {
    ctx.font = `${weight} 100px ${fontFamily}`;
    // Measured by the ink, not the line box, so capitals and digits sit in the true middle.
    const ink = ctx.measureText(text);
    const w = ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight;
    const h = ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent;
    const scale = Math.min((width * fill) / (w || 1), (height * fill) / (h || 1));
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
    ctx.fillText(text, (ink.actualBoundingBoxLeft - ink.actualBoundingBoxRight) / 2, (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2);
  }
  ctx.restore();
}

/** A canvas to draw shapes on and read back. */
export function sketch(width: number, height: number) {
  return Object.assign(document.createElement("canvas"), { width, height }).getContext("2d", { willReadFrequently: true })!;
}

/** Squared distance to the nearest zero along one line of `n` cells (Felzenszwalb and Huttenlocher). */
function sweep(grid: Float64Array, at: number, step: number, n: number, f: Float64Array, v: Int32Array, z: Float64Array) {
  for (let i = 0; i < n; i++) f[i] = grid[at + i * step];
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let i = 1; i < n; i++) {
    let s = 0;
    do {
      const r = v[k];
      s = (f[i] - f[r] + i * i - r * r) / (i - r) / 2;
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = i;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  for (let i = 0, j = 0; i < n; i++) {
    while (z[j + 1] < i) j++;
    grid[at + i * step] = f[v[j]] + (i - v[j]) ** 2;
  }
}

/** Distance from each cell to the edge of what is drawn, in cells: negative inside, positive outside. */
export function distanceField(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas;
  const { data } = ctx.getImageData(0, 0, width, height);
  const size = width * height;
  const outside = new Float64Array(size);
  const inside = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    const a = data[i * 4 + 3] / 255;
    // Half-covered cells hold the edge, which keeps it smooth between cells.
    outside[i] = a === 1 ? 0 : a === 0 ? 1e20 : Math.max(0, 0.5 - a) ** 2;
    inside[i] = a === 0 ? 0 : a === 1 ? 1e20 : Math.max(0, a - 0.5) ** 2;
  }
  const n = Math.max(width, height);
  const [f, v, z] = [new Float64Array(n), new Int32Array(n), new Float64Array(n + 1)];
  for (const grid of [outside, inside]) {
    for (let x = 0; x < width; x++) sweep(grid, x, width, height, f, v, z);
    for (let y = 0; y < height; y++) sweep(grid, y * width, 1, width, f, v, z);
  }
  const field = new Float32Array(size);
  for (let i = 0; i < size; i++) field[i] = Math.min(4e3, Math.sqrt(outside[i])) - Math.min(4e3, Math.sqrt(inside[i]));
  return field;
}

/** Averages each cell with its neighbours, `rounds` times over, which takes the creases out of a field. */
export function soften(field: Float32Array, width: number, height: number, rounds = 2) {
  const line = new Float32Array(Math.max(width, height));
  for (let r = 0; r < rounds; r++)
    for (const [step, next, n, lines] of [[1, width, width, height], [width, 1, height, width]])
      for (let k = 0; k < lines; k++) {
        for (let i = 0; i < n; i++) line[i] = field[k * next + i * step];
        for (let i = 0; i < n; i++)
          field[k * next + i * step] = (line[Math.max(0, i - 2)] + line[Math.max(0, i - 1)] + line[i] + line[Math.min(n - 1, i + 1)] + line[Math.min(n - 1, i + 2)]) / 5;
      }
  return field;
}

/**
 * How high a sheet glued along the edge rises when air is blown under it, in cells. `grow` fattens the
 * shape first, which rounds its corners.
 */
export function inflate(field: Float32Array, width: number, height: number, grow = 0, rounds = 110) {
  const u = new Float32Array(field.length);
  const cells: number[] = [];
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) if (field[y * width + x] < grow) cells.push(y * width + x);
  // Start from a good guess, then even out the tension until it balances.
  for (const i of cells) u[i] = ((grow - field[i]) ** 2) * 0.7;
  for (let r = 0; r < rounds; r++) for (const i of cells) u[i] += 1.9 * ((u[i - 1] + u[i + 1] + u[i - width] + u[i + width] + 1) / 4 - u[i]);
  for (const i of cells) u[i] = Math.sqrt(Math.max(0, u[i] * 2));
  return u;
}

/** Puts one to four fields of the same size into a texture that blends between cells. */
export function fieldTexture(gl: WebGL2RenderingContext, fields: Float32Array[], width: number, height: number) {
  const texture = gl.createTexture();
  const data = new Float32Array(width * height * 4);
  fields.forEach((field, c) => {
    for (let i = 0; i < field.length; i++) data[i * 4 + c] = field[i];
  });
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.FLOAT, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}
