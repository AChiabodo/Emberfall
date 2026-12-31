// ============================================================
// One hover-tooltip surface for the whole game: command cards,
// resource chips and order buttons all feed it the same spec.
// Children carry explicit scrollFactor/depth because containers
// do not propagate them for hit-testing or draw order.
// ============================================================
import * as Phaser from 'phaser';
import { VIEW_W, VIEW_H } from '../config';
import { UI_COLOR } from '../art/palette';
import { DISPLAY_FONT, BODY_FONT } from '../art/ui';

export interface TooltipSpec {
  title: string;
  subtitle?: string;
  body?: string;
  facts?: Array<[string, string]>;
  footer?: string;
  warning?: string;
}

const WIDTH = 268;
const PAD = 12;
const VALUE_X = 112;
const MARGIN = 8;

export class Tooltip {
  private objs: Phaser.GameObjects.GameObject[] = [];
  private open = false;
  private title = '';
  private lines: string[] = [];

  constructor(
    private scene: Phaser.Scene,
    private onShow?: (objs: Phaser.GameObjects.GameObject[]) => void
  ) {}

  /**
   * Float the panel beside the anchor: above when there is room, below
   * otherwise, then clamped inside the view so it never leaves the screen.
   * Row heights are measured, so wrapped text always stays in the frame.
   */
  show(spec: TooltipSpec, anchor: { x: number; y: number }): void {
    this.hide();
    const objs: Phaser.GameObjects.GameObject[] = [];
    const line = (text: string, font: string, size: number, color: string,
      x = PAD, wrap = WIDTH - PAD * 2): Phaser.GameObjects.Text => {
      const t = this.scene.add.text(x, 0, text, {
        fontFamily: font, fontSize: `${size}px`, color, wordWrap: { width: wrap }
      }).setScrollFactor(0).setDepth(20011);
      objs.push(t);
      return t;
    };

    // measure-then-stack: each row advances y by its real wrapped height
    let y = 0;
    const titleT = line(spec.title, DISPLAY_FONT, 15, UI_COLOR.gold);
    titleT.y = y;
    y += titleT.height + 6;
    if (spec.subtitle) {
      const s = line(spec.subtitle, BODY_FONT, 11, UI_COLOR.dim);
      s.y = y;
      y += s.height + 4;
    }
    if (spec.body) {
      const b = line(spec.body, BODY_FONT, 12, UI_COLOR.text);
      b.y = y;
      y += b.height + 6;
    }
    for (const [label, value] of spec.facts ?? []) {
      const l = line(label, BODY_FONT, 12, UI_COLOR.dim, PAD, VALUE_X - PAD - 4);
      const v = line(value, BODY_FONT, 12, UI_COLOR.text, VALUE_X, WIDTH - VALUE_X - PAD);
      l.y = y;
      v.y = y;
      y += Math.max(l.height, v.height) + 4;
    }
    if (spec.footer) {
      const f = line(spec.footer, BODY_FONT, 12, UI_COLOR.gold);
      f.y = y;
      y += f.height + 4;
    }
    if (spec.warning) {
      const w = line(spec.warning, BODY_FONT, 12, UI_COLOR.warn);
      w.y = y;
      y += w.height + 4;
    }

    const height = y + PAD;
    const preferAbove = anchor.y - 8 - height;
    const y0 = Phaser.Math.Clamp(
      preferAbove >= MARGIN ? preferAbove : anchor.y + 8,
      MARGIN, VIEW_H - height - MARGIN);
    const x0 = Phaser.Math.Clamp(
      anchor.x - WIDTH / 2, MARGIN, VIEW_W - WIDTH - MARGIN);
    objs.unshift(this.scene.add.nineslice(x0 + WIDTH / 2, y0 + height / 2,
      'ui_tooltip', undefined, WIDTH, height, 10, 10, 10, 10)
      .setScrollFactor(0).setDepth(20010));
    for (const o of objs) {
      if (o instanceof Phaser.GameObjects.Text) {
        o.x += x0;
        o.y += y0;
      }
    }
    this.objs = objs;
    // Route synchronously onto the HUD camera so the tooltip never flashes on the world camera
    this.onShow?.(objs);
    this.open = true;
    this.title = spec.title;
    this.lines = objs.filter((o): o is Phaser.GameObjects.Text =>
      o instanceof Phaser.GameObjects.Text).map(o => o.text);
  }

  hide(): void {
    for (const o of this.objs) o.destroy();
    this.objs = [];
    this.open = false;
    this.title = '';
    this.lines = [];
  }

  destroy(): void {
    this.hide();
  }

  state(): { visible: boolean; title: string; lines: string[] } {
    return { visible: this.open, title: this.title, lines: this.lines };
  }
}