// ============================================================
// Shared pixel-art palette. One warm, earthy ramp per material
// (highlight → light → base → shadow → deep) so every drawer
// shades with the same key light (top-left) and the same tones.
// No pure saturated web colours; outlines are warm plum-brown.
// ============================================================

export interface Ramp {
  hi: number; light: number; base: number; shadow: number; deep: number;
}

const ramp = (hi: number, light: number, base: number, shadow: number, deep: number): Ramp =>
  ({ hi, light, base, shadow, deep });

export const PAL = {
  /** warm dark outline for outer silhouettes (never pure black) */
  outline: 0x2b1a22,
  /** semi-transparent contact shadow under sprites */
  contact: 0x1a1410,

  grass: ramp(0xc2cc7a, 0x8fae52, 0x6f9440, 0x4f7030, 0x35501f),
  dirt: ramp(0xc9a876, 0xa98a5c, 0x8a6f47, 0x6b5433, 0x4a3a22),
  rock: ramp(0xb8b4ac, 0x94908a, 0x6f6b66, 0x4c4945, 0x302e2b),
  stone: ramp(0xd8d2c4, 0xb0a89a, 0x8a8274, 0x5f584d, 0x3a352e),
  water: ramp(0x8fd0c8, 0x5aa8a8, 0x3c7f8c, 0x2a5f70, 0x1c4450),
  foam: 0xdfeee4,
  timber: ramp(0xa8825a, 0x8a6b45, 0x6b5136, 0x4a3826, 0x2e2216),
  roof: ramp(0x7fa8d8, 0x537fb8, 0x3a5f94, 0x27406b, 0x182a47),
  gold: ramp(0xffe9a8, 0xf0c25a, 0xd8a93c, 0xa87e22, 0x6b4e12),
  moon: ramp(0xf0ffff, 0xb8f0f0, 0x7fd0d8, 0x4a9aa8, 0x2a6472),
  skin: ramp(0xf2d4ae, 0xe0b48c, 0xc49a6c, 0x9a744e, 0x6b4e33),
  bone: 0xe8e0cc,
  steel: ramp(0xdfe3e8, 0xb8bcc4, 0x8d929c, 0x62676f, 0x3c4046),

  /** Ash Pact (player): steel blue cloth + bone trim */
  team0: ramp(0x9fc4e8, 0x6e9fd0, 0x3f6fa8, 0x27476f, 0x16293f),
  team0Trim: 0xe8e0cc,
  /** Night Coven (enemy): ember red cloth + charcoal trim */
  team1: ramp(0xd06a52, 0xb04a36, 0x8a2f20, 0x5f2014, 0x36110b),
  team1Trim: 0x4a4038,
  /** allied moss house (team 2): green cloth + pale trim */
  team2: ramp(0xa8d8a0, 0x7cb872, 0x4f8a48, 0x356030, 0x1e3a1c),
  team2Trim: 0xd8e0c0,
  /** allied amber house (team 3): amber cloth + dusky violet trim */
  team3: ramp(0xe8c88a, 0xc9a25a, 0x9a7434, 0x6b4e22, 0x402e12),
  team3Trim: 0x5a4a68,

  // --- interface: carved walnut, leather, brass, parchment ---
  uiPanel: 0x2b2016,
  uiPanelLight: 0x3a2c1c,
  uiPanelDeep: 0x191108,
  uiLeather: 0x241a10,
  uiGold: 0xc9a227,
  uiGoldDim: 0x8a6b1f,
  uiParchment: 0xe6d8b8,
  uiParchmentDim: 0xc9b98f,
  uiInk: 0x3a2c1e,
  uiText: 0xf0e6d2,
  uiTextDim: 0xbfae8f,

  // --- status / FX tones: named so scene code never inlines hex ---
  good: 0x9acd5a,
  warn: 0xc4453a,
  amber: 0xe8b23c,
  boxSel: 0x7cfc00,
  boxOk: 0x66ff88,
  boxBad: 0xff5555,
  ghostBad: 0xff7777,
  mapBg: 0x0d1024,
  night: 0x14234a,
  shade: 0x0d0a08
};

/** Phaser text colours: the only string colours scenes may use. */
export const UI_COLOR = {
  text: '#f0e6d2',
  dim: '#bfae8f',
  gold: '#f0c25a',
  moon: '#b8f0f0',
  warn: '#d06a52',
  good: '#9acd5a',
  ink: '#3a2c1e',
  body: '#e8dcc0',
  muted: '#8a7a5c'
} as const;

export const DISPLAY_FONT = 'Georgia, "Palatino Linotype", "Book Antiqua", serif';
export const BODY_FONT = '"Segoe UI", "Trebuchet MS", Verdana, sans-serif';

/** css() for canvas 2D: '#rrggbb' from a packed colour. */
export function css(c: number): string {
  return '#' + c.toString(16).padStart(6, '0');
}

export function teamRamp(team: number): Ramp {
  return [PAL.team0, PAL.team1, PAL.team2, PAL.team3][team % 4];
}

export function teamTrim(team: number): number {
  return [PAL.team0Trim, PAL.team1Trim, PAL.team2Trim, PAL.team3Trim][team % 4];
}

/** projectile / hit-spark tint per team; teams 0/1 keep the original tones */
export function teamShot(team: number): number {
  return [0x9fd4ff, 0xffb0a4, 0x9fe8a8, 0xf0c98a][team % 4];
}