/**
 * Pictures as WebGL textures, for the galleries and image effects. Works with lib/scene.tsx.
 *
 * Images from another domain need an `Access-Control-Allow-Origin` header, because browsers don't
 * let WebGL read them otherwise. When one can't be loaded the component keeps its plain <img>.
 * Row 0 is the top of the picture, so texture coordinates run down the page like CSS.
 */

/** Loads and decodes a picture. Matches <img crossOrigin="anonymous">, so the two share one download. */
export async function loadImage(src: string) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src;
  await image.decode();
  return image;
}

function finish(gl: WebGL2RenderingContext, target: number) {
  gl.generateMipmap(target);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  // Keeps pictures sharp when they are seen at a steep angle.
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharp) gl.texParameterf(target, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
}

/** Puts a loaded picture into a new texture on `unit`. */
export function imageTexture(gl: WebGL2RenderingContext, image: TexImageSource, unit = 0) {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  finish(gl, gl.TEXTURE_2D);
  return texture;
}

export type LoadedTexture = { texture: WebGLTexture; /** Width divided by height. */ aspect: number };

/** Loads pictures one texture each, at their own shape. The list fills in as they arrive, and `onLoad` runs after each. */
export function loadTextures(gl: WebGL2RenderingContext, sources: string[], onLoad: (index: number) => void) {
  const loaded: (LoadedTexture | undefined)[] = sources.map(() => undefined);
  sources.forEach((src, i) => {
    loadImage(src).then((image) => {
      if (gl.isContextLost()) return;
      loaded[i] = { texture: imageTexture(gl, image), aspect: image.naturalWidth / image.naturalHeight };
      onLoad(i);
    }, () => {});
  });
  return loaded;
}

/** Draws a picture so it fills a box, cropping what doesn't fit, like `object-fit: cover`. */
export function drawCover(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const w = width / scale;
  const h = height / scale;
  ctx.drawImage(image, (image.naturalWidth - w) / 2, (image.naturalHeight - h) / 2, w, h, x, y, width, height);
}

/**
 * Loads pictures into the layers of one array texture on unit 0, all cropped to the same size, so
 * many can be drawn without switching textures. `onLoad` runs once, when all have loaded or failed.
 */
export function loadLayers(
  gl: WebGL2RenderingContext,
  sources: string[],
  { width, height, paint = (ctx, image) => image && drawCover(ctx, image, 0, 0, width, height) }: {
    width: number;
    height: number;
    /** Draws one layer. The picture is null when it failed to load. */
    paint?: (ctx: CanvasRenderingContext2D, image: HTMLImageElement | null, index: number) => void;
  },
  onLoad: () => void,
) {
  Promise.all(sources.map((src) => loadImage(src).catch(() => null))).then((images) => {
    if (gl.isContextLost() || !images.some(Boolean)) return;
    const ctx = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d", { willReadFrequently: true })!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(Math.max(width, height))) + 1, gl.RGBA8, width, height, images.length);
    images.forEach((image, i) => {
      ctx.clearRect(0, 0, width, height);
      paint(ctx, image, i);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, width, height, 1, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas);
    });
    finish(gl, gl.TEXTURE_2D_ARRAY);
    onLoad();
  });
}

/** GLSL: crops a picture to fill a box, like `object-fit: cover`. Both shapes are width divided by height. */
export const coverGlsl = `vec2 cover(vec2 uv, float box, float picture) {
  vec2 k = box > picture ? vec2(1.0, picture / box) : vec2(box / picture, 1.0);
  return (uv - 0.5) * k + 0.5;
}`;
