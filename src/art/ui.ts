// ============================================================
// Interface skin: baked chrome textures (walnut, leather, brass,
// parchment) plus the three helpers every menu and the HUD use.
// Geometry of the HUD lives in GameScene's HUD_LAYOUT; this file
// only owns looks. System fonts only, no external assets.
// ============================================================
import * as Phaser from 'phaser';
import { PAL, DISPLAY_FONT, BODY_FONT } from './palette';
import { Px } from './pixel';

export { DISPLAY_FONT, BODY_FONT };

type Scene = Phaser.Scene;

/** 9-slice inset in baked texture pixels for the 32px chrome textures. */
const INSET = 10;

/**
 * Bake every UI chrome texture once at boot. One carving style:
 * walnut field, leather inset, 1px brass bevel, brass corner
 * studs; parchment for ink notes.
 */
export function drawUiTextures(scene: Scene): void {
  // framed walnut panel: brass ring, deep bevel, walnut band,
  // leather inset, flat walnut field in the stretchable centre
  {
    const px = new Px(16, 16);
    px.rect(0, 0, 16, 16, PAL.uiGold);
    px.rect(0, 0, 16, 1, PAL.gold.light);
    px.rect(1, 1, 14, 14, PAL.uiPanelDeep);
    px.rect(2, 2, 12, 12, PAL.uiPanel);
    px.rect(3, 3, 10, 10, PAL.uiLeather);
    px.rect(4, 4, 8, 8, PAL.uiPanel);
    for (const [sx, sy] of [[0, 0], [14, 0], [0, 14], [14, 14]] as const) {
      px.rect(sx, sy, 2, 2, PAL.gold.base);
      px.px(sx, sy, PAL.gold.light);
    }
    px.bake(scene, 'ui_panel', 2);
  }
  // tooltip: dark field behind a thin brass rim
  {
    const px = new Px(16, 16);
    px.rect(0, 0, 16, 16, PAL.uiGoldDim);
    px.rect(1, 1, 14, 14, PAL.uiPanelDeep);
    px.rect(2, 2, 12, 1, PAL.uiPanelLight);
    px.rect(2, 13, 12, 1, PAL.uiPanelDeep);
    px.bake(scene, 'ui_tooltip', 2);
  }
  // button states: same carving, three field/rim tones
  const button = (key: string, field: number, rim: number, bevel: number, hi: boolean): void => {
    const px = new Px(16, 16);
    px.rect(0, 0, 16, 16, rim);
    if (hi) px.rect(0, 0, 16, 1, PAL.gold.light);
    px.rect(1, 1, 14, 14, bevel);
    px.rect(2, 2, 12, 12, field);
    px.rect(2, 2, 12, 1, PAL.uiPanelLight);
    for (const [sx, sy] of [[1, 1], [14, 1], [1, 14], [14, 14]] as const) {
      px.px(sx, sy, PAL.gold.light);
    }
    px.bake(scene, key, 2);
  };
  button('ui_button', PAL.uiPanel, PAL.uiGoldDim, PAL.uiPanelDeep, false);
  button('ui_button_hover', PAL.uiPanelLight, PAL.uiGold, PAL.uiPanelDeep, true);
  button('ui_button_press', PAL.uiPanelDeep, PAL.uiGoldDim, PAL.uiPanel, false);
  // command-cell slots: 28x31 art -> 56x62 px with corner nails
  const slot = (key: string, field: number, rim: number, nail: number): void => {
    const px = new Px(28, 31);
    px.rect(0, 0, 28, 31, rim);
    px.rect(1, 1, 26, 29, PAL.uiPanelDeep);
    px.rect(2, 2, 24, 27, field);
    px.rect(2, 2, 24, 1, PAL.uiPanelLight);
    for (const [sx, sy] of [[1, 1], [25, 1], [1, 28], [25, 28]] as const) {
      px.rect(sx, sy, 2, 2, nail);
    }
    px.bake(scene, key, 2);
  };
  slot('ui_slot', PAL.uiPanel, PAL.uiGoldDim, PAL.gold.base);
  slot('ui_slot_hover', PAL.uiPanelLight, PAL.uiGold, PAL.gold.light);
  slot('ui_slot_dim', PAL.uiPanelDeep, PAL.uiGoldDim, PAL.uiGoldDim);
  // parchment strip for ink notes
  {
    const px = new Px(16, 16);
    px.rect(0, 0, 16, 16, PAL.uiParchmentDim);
    px.rect(1, 1, 14, 14, PAL.uiParchment);
    // plain field: any texture inside the centre tiles when stretched
    px.bake(scene, 'ui_parchment', 2);
  }
  // portrait recess: brass bevel, rivets, deep leather well
  {
    const px = new Px(36, 36);
    px.rect(0, 0, 36, 36, PAL.uiGold);
    px.rect(0, 0, 36, 1, PAL.gold.light);
    px.rect(1, 1, 34, 34, PAL.uiPanelDeep);
    px.rect(2, 2, 32, 32, PAL.uiGoldDim);
    px.rect(3, 3, 30, 30, PAL.uiLeather);
    px.rect(4, 4, 28, 28, PAL.uiPanelDeep);
    px.rect(4, 4, 28, 1, PAL.uiPanel);
    for (const [sx, sy] of [[1, 1], [33, 1], [1, 33], [33, 33]] as const) {
      px.rect(sx, sy, 2, 2, PAL.gold.base);
      px.px(sx, sy, PAL.gold.light);
    }
    px.bake(scene, 'ui_portrait', 2);
  }
  // minimap frame: carved rings only; centre stays transparent
  {
    const px = new Px(32, 32);
    px.rect(0, 0, 32, 32, PAL.uiGold);
    px.rect(0, 0, 32, 1, PAL.gold.light);
    px.rect(1, 1, 30, 30, PAL.uiPanelDeep);
    px.rect(2, 2, 28, 28, PAL.uiPanel);
    px.rect(3, 3, 26, 26, PAL.uiPanelDeep);
    // clear the well so the map canvas shows through
    px.ctx.clearRect(4, 4, 24, 24);
    px.bake(scene, 'ui_minimap_frame', 2);
  }
}

/** full-width carved bar with a brass accent edge */
export function woodBar(scene: Scene, x: number, y: number, w: number, h: number,
  depth: number, edge: 'top' | 'bottom'): Phaser.GameObjects.GameObject[] {
  const objs: Phaser.GameObjects.GameObject[] = [];
  const bar = scene.add.nineslice(x, y, 'ui_panel', undefined, w, h,
    INSET, INSET, INSET, INSET).setScrollFactor(0).setDepth(depth);
  objs.push(bar);
  const ey = edge === 'top' ? y - h / 2 + 1 : y + h / 2 - 1;
  objs.push(scene.add.rectangle(x, ey, w - 4, 2, PAL.uiGold).setScrollFactor(0).setDepth(depth));
  return objs;
}

/** framed panel: one baked chrome slab, dimmed by tint when asked */
export function framePanel(scene: Scene, cx: number, cy: number, w: number, h: number,
  depth: number, dim = false): Phaser.GameObjects.GameObject[] {
  const panel = scene.add.nineslice(cx, cy, 'ui_panel', undefined, w, h,
    INSET, INSET, INSET, INSET).setScrollFactor(0).setDepth(depth);
  if (dim) panel.setTint(0xa8a8a8);
  return [panel];
}

/** interactive button: baked states swap on hover / press */
export function woodButton(scene: Scene, cx: number, cy: number, w: number, h: number,
  depth: number): Phaser.GameObjects.NineSlice {
  const btn = scene.add.nineslice(cx, cy, 'ui_button', undefined, w, h,
    INSET, INSET, INSET, INSET).setScrollFactor(0).setDepth(depth).setInteractive();
  btn.on('pointerover', () => btn.setTexture('ui_button_hover'));
  btn.on('pointerout', () => btn.setTexture('ui_button'));
  btn.on('pointerdown', () => btn.setTexture('ui_button_press'));
  btn.on('pointerup', () => btn.setTexture('ui_button_hover'));
  return btn;
}