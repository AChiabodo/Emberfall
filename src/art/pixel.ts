// ============================================================
// Tiny pixel-art drawing kit. Everything is authored on a small
// offscreen canvas at ART resolution (one unit = one art pixel)
// and baked into a Phaser texture scaled up with nearest
// neighbour, so sprites stay chunky and crisp in-engine.
// Art code must stay deterministic: vary with hash2, never Math.random.
// ============================================================
import * as Phaser from 'phaser';
import { css, PAL, type Ramp } from './palette';

export class Px {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;

  constructor(readonly w: number, readonly h: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d')!;
  }

  /** one art pixel */
  px(x: number, y: number, color: number): void {
    this.ctx.fillStyle = css(color);
    this.ctx.fillRect(x, y, 1, 1);
  }

  rect(x: number, y: number, w: number, h: number, color: number): void {
    this.ctx.fillStyle = css(color);
    this.ctx.fillRect(x, y, w, h);
  }

  /** rect shaded with the ramp: light top row, base body, shadow bottom row */
  rampRect(x: number, y: number, w: number, h: number, r: Ramp): void {
    this.rect(x, y, w, h, r.base);
    this.rect(x, y, w, 1, r.light);
    this.rect(x, y + h - 1, w, 1, r.shadow);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: number): void {
    this.ctx.fillStyle = css(color);
    this.ctx.beginPath();
    this.ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    this.ctx.fill();
  }

  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, color: number): void {
    this.ctx.fillStyle = css(color);
    this.ctx.beginPath();
    this.ctx.moveTo(x0, y0);
    this.ctx.lineTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.closePath();
    this.ctx.fill();
  }

  /** 1px Bresenham line */
  line(x0: number, y0: number, x1: number, y1: number, color: number): void {
    let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.px(x0, y0, color);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  /** 1px alpha-blended pixel (ignored by outline when a < 0.9) */
  pxa(x: number, y: number, color: number, a: number): void {
    this.ctx.fillStyle = rgba(color, a);
    this.ctx.fillRect(x, y, 1, 1);
  }

  /** polygon filled with a solid colour */
  poly(pts: Array<[number, number]>, color: number): void {
    if (pts.length < 3) return;
    this.ctx.fillStyle = css(color);
    this.ctx.beginPath();
    this.ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) this.ctx.lineTo(pts[i][0], pts[i][1]);
    this.ctx.closePath();
    this.ctx.fill();
  }

  /** rect with 4-edge bevel: light top/left, shadow bottom/right, base interior */
  bevelRect(x: number, y: number, w: number, h: number, r: Ramp): void {
    this.rect(x, y, w, h, r.base);
    this.rect(x, y, w, 1, r.light);
    this.rect(x, y, 1, h, r.light);
    this.rect(x, y + h - 1, w, 1, r.shadow);
    this.rect(x + w - 1, y, 1, h, r.shadow);
  }

  /** soft radial glow halo (semi-transparent, ignored by outline) */
  glow(cx: number, cy: number, radius: number, color: number, alpha = 0.35): void {
    const grad = this.ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    grad.addColorStop(0, rgba(color, alpha));
    grad.addColorStop(1, rgba(color, 0));
    this.ctx.fillStyle = grad;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    this.ctx.fill();
  }

  /** checkerboard texture fill (sparingly: dither tone breaks) */
  dither(x: number, y: number, w: number, h: number, color: number): void {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        if ((i + j) % 2 === 0) this.px(i, j, color);
      }
    }
  }

  /** soft elliptical contact shadow (semi-transparent: ignored by outline) */
  contact(cx: number, cy: number, rx: number, ry: number): void {
    this.ctx.fillStyle = rgba(PAL.contact, 0.32);
    this.ctx.beginPath();
    this.ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    this.ctx.fill();
  }

  /** True transparent crescent moon (no opaque cutout blob behind it) */
  crescent(cx: number, cy: number, rOuter: number, rInner: number, dx: number, dy: number, color: number, hi?: number): void {
    const x0 = Math.floor(cx - rOuter), x1 = Math.ceil(cx + rOuter);
    const y0 = Math.floor(cy - rOuter), y1 = Math.ceil(cy + rOuter);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dOut = Math.hypot(x - cx, y - cy);
        const dIn = Math.hypot(x - (cx + dx), y - (cy + dy));
        if (dOut <= rOuter && dIn > rInner) {
          const lit = hi !== undefined && (x < cx && y < cy + 1);
          this.px(x, y, lit ? hi : color);
        }
      }
    }
  }

  /** horizontal alpha shadow strip under roofs/eaves (ignored by outline) */
  shadeRect(x: number, y: number, w: number, h: number, alpha = 0.28): void {
    this.ctx.fillStyle = rgba(PAL.contact, alpha);
    this.ctx.fillRect(x, y, w, h);
  }

  /**
   * Warm dark outline on the outer silhouette. Semi-transparent pixels
   * (contact shadows, glows) do not count as silhouette, so shadows and
   * auras never get outlined.
   */
  outline(color: number = PAL.outline): void {
    const img = this.ctx.getImageData(0, 0, this.w, this.h);
    const d = img.data;
    // Snapshot the silhouette first: writing outline pixels in place would
    // make each new pixel a "solid" neighbour and flood-fill whole regions.
    const mask = new Uint8Array(this.w * this.h);
    for (let p = 0; p < this.w * this.h; p++) mask[p] = d[p * 4 + 3] >= 230 ? 1 : 0;
    const solid = (x: number, y: number): boolean =>
      x >= 0 && y >= 0 && x < this.w && y < this.h && mask[y * this.w + x] === 1;
    const r = (color >> 16) & 0xff, g = (color >> 8) & 0xff, b = color & 0xff;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const i = (y * this.w + x) * 4;
        if (d[i + 3] !== 0) continue;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
          d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
        }
      }
    }
    this.ctx.putImageData(img, 0, 0);
  }

  /** bake into a Phaser texture, scaled with nearest neighbour */
  bake(scene: Phaser.Scene, key: string, scale: number): void {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const tex = scene.textures.createCanvas(key, this.w * scale, this.h * scale)!;
    tex.context.imageSmoothingEnabled = false;
    tex.context.drawImage(this.canvas, 0, 0, this.w * scale, this.h * scale);
    tex.refresh();
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}

function rgba(c: number, a: number): string {
  const r = (c >> 16) & 0xff, g = (c >> 8) & 0xff, b = c & 0xff;
  return `rgba(${r},${g},${b},${a})`;
}