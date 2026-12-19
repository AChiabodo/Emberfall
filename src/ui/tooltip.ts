// ============================================================
// One hover-tooltip surface for the whole game: command cards,
// resource chips and order buttons all feed it the same spec.
// Children carry explicit scrollFactor/depth because containers
// do not propagate them for hit-testing or draw order.
// ============================================================
import * as Phaser from 'phaser';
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

export class Tooltip {
  private objs: Phaser.GameObjects.GameObject[] = [];
  private open = false;
  private title = '';
  private lines: string[] = [];

  constructor(private scene: Phaser.Scene) {}

  /** float the panel above the hovered rect's top-centre */
  show(spec: TooltipSpec, anchor: { x: number; y: number }): void {
    this.hide();
    const objs: Phaser.GameObjects.GameObject[] = [];
    const line = (text: string, font: string, size: number, color: string,
      x = PAD): Phaser.GameObjects.Text => {
      const t = this.scene.add.text(x, 0, text, {
        fontFamily: font, fontSize: `${size}px`, color, wordWrap: { width: WIDTH - PAD * 2 }
      }).setScrollFactor(0).setDepth(20011);
      objs.push(t);
      return t;
    };

    let y = 0;
    line(spec.title, DISPLAY_FONT, 15, UI_COLOR.gold).y = y;
    y += 24;
    if (spec.subtitle) {
      line(spec.subtitle, BODY_FONT, 11, UI_COLOR.dim).y = y;
      y += 16;
    }
    if (spec.body) {
      const b = line(spec.body, BODY_FONT, 12, UI_COLOR.text);
      b.y = y;
      y += b.height + 6;
    }
    for (const [label, value] of spec.facts ?? []) {
      line(`${label}`, BODY_FONT, 12, UI_COLOR.dim).y = y;
      line(value, BODY_FONT, 12, UI_COLOR.text, VALUE_X).y = y;
      y += 16;
    }
    if (spec.footer) {
      line(spec.footer, BODY_FONT, 12, UI_COLOR.gold).y = y;
      y += 16;
    }
    if (spec.warning) {
      line(spec.warning, BODY_FONT, 12, UI_COLOR.warn).y = y;
      y += 16;
    }

    const height = y + PAD;
    const x0 = Math.min(Math.max(anchor.x - WIDTH / 2, 8), 1272 - WIDTH);
    const y0 = Math.min(anchor.y - 8, 552) - height;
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