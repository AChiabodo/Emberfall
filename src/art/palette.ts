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

  grass: ramp(0xc8d97e, 0x90b550, 0x678d3b, 0x466828, 0x2b451a),
  meadow: ramp(0xd4df88, 0xa2c15c, 0x769942, 0x52732d, 0x344e1e),
  foliage: ramp(0x98c25a, 0x63943c, 0x416e2c, 0x284c20, 0x162f15),
  pine: ramp(0x6ea062, 0x457548, 0x2c5636, 0x1c3a25, 0x102418),
  sand: ramp(0xf0deb0, 0xd8bf86, 0xbc9e64, 0x947846, 0x6a5330),
  dirt: ramp(0xd2b07e, 0xb28f5e, 0x8e6f45, 0x6a5030, 0x46341f),
  rock: ramp(0xbeb8ae, 0x989188, 0x716a62, 0x4e4842, 0x2f2b27),
  obsidian: ramp(0x7c748c, 0x585068, 0x3b3548, 0x262130, 0x16131e),
  covenRoof: ramp(0x6b567e, 0x4e3c5e, 0x362844, 0x24192f, 0x150e1e),
  stone: ramp(0xe2dbd0, 0xbcb3a4, 0x948a7a, 0x665e52, 0x3f3931),
  water: ramp(0x98dce0, 0x56adb2, 0x337c8f, 0x22586c, 0x143848),
  foam: 0xe6f4f0,
  timber: ramp(0xb88c5e, 0x946c42, 0x705030, 0x4e3620, 0x302013),
  wood: ramp(0xd6a86e, 0xb08048, 0x885c30, 0x5e3c1e, 0x3a2412),
  copper: ramp(0xf4c488, 0xd89656, 0xb46d34, 0x824a20, 0x4e2a12),
  ember: ramp(0xfff0b0, 0xffbe50, 0xe8782c, 0xb2441c, 0x6e2212),
  roof: ramp(0x88b0de, 0x5882b8, 0x3c5f92, 0x274068, 0x172844),
  gold: ramp(0xfff0b2, 0xf2c858, 0xd8a634, 0xa4761c, 0x66460e),
  moon: ramp(0xf4ffff, 0xbcffff, 0x7cd8e0, 0x469eae, 0x246272),
  skin: ramp(0xf6d8b4, 0xe2b68c, 0xc49468, 0x966b46, 0x64452b),
  bone: 0xeee6d4,
  steel: ramp(0xeaf0f6, 0xc0c8d2, 0x8f98a6, 0x5e6672, 0x363b44),
  cloth: ramp(0xf4eee0, 0xd8ceb8, 0xb4a88e, 0x847a66, 0x524b3e),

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
  wood: '#d6a86e',
  moon: '#b8f0f0',
  warn: '#d06a52',
  good: '#9acd5a',
  ink: '#3a2c1e',
  body: '#e8dcc0',
  muted: '#8a7a5c'
} as const;

export const DISPLAY_FONT = 'Georgia, "Palatino Linotype", "Book Antiqua", serif';
export const BODY_FONT = '"Segoe UI", "Trebuchet MS", Verdana, sans-serif';

const CSS_CACHE = new Map<number, string>();

/** css() for canvas 2D: cached '#rrggbb' from a packed colour (avoids ~1M allocs during terrain bake). */
export function css(c: number): string {
  let s = CSS_CACHE.get(c);
  if (s === undefined) {
    s = '#' + c.toString(16).padStart(6, '0');
    CSS_CACHE.set(c, s);
  }
  return s;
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