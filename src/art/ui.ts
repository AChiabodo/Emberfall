// ============================================================
// Interface skin helpers: carved walnut panels, brass trim and
// corner studs, shared by the in-game HUD and the menus so the
// whole game speaks one visual language. System fonts only.
// ============================================================
import * as Phaser from 'phaser';
import { PAL, DISPLAY_FONT, BODY_FONT } from './palette';

export { DISPLAY_FONT, BODY_FONT };

type Scene = Phaser.Scene;

/** full-width wooden bar with plank seams and a brass bottom edge */
export function woodBar(scene: Scene, x: number, y: number, w: number, h: number,
  depth: number, edge: 'top' | 'bottom'): Phaser.GameObjects.GameObject[] {
  const objs: Phaser.GameObjects.GameObject[] = [];
  objs.push(scene.add.rectangle(x, y, w, h, PAL.uiPanel).setScrollFactor(0).setDepth(depth));
  // plank seams so the bar reads as carved wood, not flat paint
  for (let px = x - w / 2 + 160; px < x + w / 2; px += 160) {
    objs.push(scene.add.rectangle(px, y, 1, h - 10, PAL.uiPanelDeep)
      .setScrollFactor(0).setDepth(depth));
  }
  const ey = edge === 'top' ? y - h / 2 + 1 : y + h / 2 - 1;
  objs.push(scene.add.rectangle(x, ey, w, 2, PAL.uiGoldDim).setScrollFactor(0).setDepth(depth));
  objs.push(scene.add.rectangle(x, edge === 'top' ? y + h / 2 - 1 : y - h / 2 + 1, w, 2,
    PAL.uiPanelDeep).setScrollFactor(0).setDepth(depth));
  return objs;
}

/** framed panel: walnut field, brass inset trim, corner studs */
export function framePanel(scene: Scene, cx: number, cy: number, w: number, h: number,
  depth: number, dim = false): Phaser.GameObjects.GameObject[] {
  const objs: Phaser.GameObjects.GameObject[] = [];
  const trim = dim ? PAL.uiGoldDim : PAL.uiGold;
  objs.push(scene.add.rectangle(cx, cy, w, h, PAL.uiPanel).setScrollFactor(0).setDepth(depth));
  objs.push(scene.add.rectangle(cx, cy, w - 6, h - 6, PAL.uiLeather).setScrollFactor(0).setDepth(depth));
  objs.push(scene.add.rectangle(cx, cy, w - 10, h - 10, PAL.uiPanel).setScrollFactor(0).setDepth(depth));
  const stroke = scene.add.rectangle(cx, cy, w - 10, h - 10, 0, 0)
    .setStrokeStyle(1, trim).setScrollFactor(0).setDepth(depth);
  objs.push(stroke);
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    objs.push(scene.add.rectangle(cx + sx * (w / 2 - 8), cy + sy * (h / 2 - 8), 5, 5, trim)
      .setScrollFactor(0).setDepth(depth));
  }
  return objs;
}

/** interactive wood button rectangle with hover/pressed states */
export function woodButton(scene: Scene, cx: number, cy: number, w: number, h: number,
  depth: number): Phaser.GameObjects.Rectangle {
  const rect = scene.add.rectangle(cx, cy, w, h, PAL.uiPanel)
    .setStrokeStyle(1, PAL.uiGoldDim).setScrollFactor(0).setDepth(depth).setInteractive();
  rect.on('pointerover', () => {
    rect.setFillStyle(PAL.uiPanelLight);
    rect.setStrokeStyle(1, PAL.uiGold);
  });
  rect.on('pointerout', () => {
    rect.setFillStyle(PAL.uiPanel);
    rect.setStrokeStyle(1, PAL.uiGoldDim);
  });
  rect.on('pointerdown', () => rect.setFillStyle(PAL.uiPanelDeep));
  return rect;
}