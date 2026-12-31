import * as Phaser from 'phaser';
import { World, WorldHost } from '../world/World';
import { AIController } from '../systems/AIController';
import { Entity } from '../entities/Entity';
import { Unit } from '../entities/Unit';
import { Building } from '../entities/Building';
import {
  TILE, MAP_W, MAP_H, WORLD_W, WORLD_H, VIEW_W, VIEW_H,
  HUD_TOP, HUD_BOTTOM, MINIMAP_SIZE,
  Team, Tile, MINIMAP_COLORS, SAVE_KEY, START_WOOD, HARVEST_TIME, WOOD_HARVEST_TIME, QUEUE_LIMIT
} from '../config';
import {
  unitDef, buildingDef, abilityDef, upgradeDef, buildingIds,
  unitCard, buildingCard, upgradeCard, abilityCard, costLine, cellLabel, cellName,
  unitFacts, buildingFacts, asDifficulty, asBehaviour,
  DEFAULT_DIFFICULTY, DEFAULT_BEHAVIOUR, matchSetup, DEFAULT_MATCH_SETUP,
  type Fact, type AIDifficulty, type AIBehaviour, type MatchSetup
} from '../data';
import { readAIPrefs } from '../systems/aiPrefs';
import { Tooltip, type TooltipSpec } from '../ui/tooltip';
import { readSave, encodeBytes, decodeBytes, type SaveGame } from '../save';
import { MissionRunner, type MissionHost } from '../campaign/runner';
import { missionById, nextMissionId } from '../campaign';
import { markComplete } from '../campaign/state';
import type { MissionDef } from '../campaign/types';
import { sfx } from '../utils/audio';
import { DISPLAY_FONT, BODY_FONT, woodBar, framePanel, woodButton } from '../art/ui';
import { PAL, UI_COLOR, css, teamRamp } from '../art/palette';

/**
 * Single source of HUD geometry in game pixels. Every HUD element
 * reads from here; `gs.hudLayout` mirrors the table for audits.
 */
const HUD_LAYOUT = Object.freeze({
  topBar: { x0: 0, y0: 0, x1: VIEW_W, y1: HUD_TOP },
  goldIcon: { x0: 4, y0: 8, x1: 36, y1: 40 },
  goldText: { x0: 44, y0: 12, x1: 118, y1: 36 },
  woodIcon: { x0: 122, y0: 8, x1: 154, y1: 40 },
  woodText: { x0: 162, y0: 12, x1: 236, y1: 36 },
  moonIcon: { x0: 240, y0: 8, x1: 272, y1: 40 },
  moonText: { x0: 280, y0: 12, x1: 356, y1: 36 },
  phaseIcon: { x0: 956, y0: 8, x1: 988, y1: 40 },
  phaseText: { x0: 992, y0: 12, x1: 1084, y1: 36 },
  phaseTrack: { x0: 1096, y0: 19, x1: 1216, y1: 29 },
  helpBtn: { x0: 1234, y0: 9, x1: 1266, y1: 39 },
  selPanel: { x0: 12, y0: 560, x1: 568, y1: 712 },
  cmdGrid: { x0: 588, y0: 560, x1: 1078, y1: 684 },
  pageCtl: { x0: 1030, y0: 686, x1: 1078, y1: 710 },
  minimap: { x0: 1108, y0: 556, x1: 1268, y1: 716 },
  minimapFrame: { x0: 1104, y0: 552, x1: 1272, y1: 720 },
  objPanel: { x0: 16, y0: 58, x1: 316, y1: 250 },
  toast: { x0: 400, y0: 64, x1: 880, y1: 100 }
}) as Record<string, { x0: number; y0: number; x1: number; y1: number }>;

const CELL_W = 56;
const CELL_H = 62;
const PITCH_X = 62;
const PITCH_Y = 62;
const cellX = (i: number): number => HUD_LAYOUT.cmdGrid.x0 + CELL_W / 2 + i * PITCH_X;
const cellY = (row: number): number => HUD_LAYOUT.cmdGrid.y0 + CELL_H / 2 + row * PITCH_Y;

export class GameScene extends Phaser.Scene implements WorldHost {
  private world!: World;
  private ai!: AIController;
  /** every AI commander in the match (ai is the first, for eval compat) */
  private ais: AIController[] = [];
  private cam!: Phaser.Cameras.Scene2D.Camera;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;

  private selected: Entity[] = [];
  private dragging = false;
  private camPan = false;
  private panStart = { x: 0, y: 0 };
  private panScroll = { x: 0, y: 0 };
  private dragStart = { x: 0, y: 0 };
  private dragStartWorld = { x: 0, y: 0 };

  private placing: string | null = null;
  private ghost: Phaser.GameObjects.Image | null = null;
  private ghostBox: Phaser.GameObjects.Graphics | null = null;
  private targetingAbility: string | null = null;
  private targetingAttackMove = false;

  private fogTex!: Phaser.Textures.CanvasTexture;
  private barsG!: Phaser.GameObjects.Graphics;
  private boxG!: Phaser.GameObjects.Graphics;
  private targetG!: Phaser.GameObjects.Graphics;
  private markerG!: Phaser.GameObjects.Graphics;
  private orderMarkers: Array<{
    x: number; y: number; kind: 'move' | 'attack' | 'gold' | 'wood' | 'rally';
    age: number; life: number;
  }> = [];
  private nightOverlay!: Phaser.GameObjects.Rectangle;
  private hudCam!: Phaser.Cameras.Scene2D.Camera;
  private zoomLevel = 1;
  private targetZoom = 1;
  private zoomText!: Phaser.GameObjects.Text;
  private routedObjs = new WeakSet<Phaser.GameObjects.GameObject>();
  private ambientTimer = 0;

  // HUD elements
  private goldText!: Phaser.GameObjects.Text;
  private woodText!: Phaser.GameObjects.Text;
  private moonText!: Phaser.GameObjects.Text;
  private phaseIcon!: Phaser.GameObjects.Image;
  private phaseText!: Phaser.GameObjects.Text;
  private phaseBar!: Phaser.GameObjects.Rectangle;
  private selPortrait!: Phaser.GameObjects.Image;
  private selName!: Phaser.GameObjects.Text;
  private selSub!: Phaser.GameObjects.Text;
  private selHpBg!: Phaser.GameObjects.Rectangle;
  private selHpFill!: Phaser.GameObjects.Rectangle;
  private selHpText!: Phaser.GameObjects.Text;
  private selStatus!: Phaser.GameObjects.Text;
  private selFactL: Phaser.GameObjects.Text[] = [];
  private selFactV: Phaser.GameObjects.Text[] = [];
  private selNote!: Phaser.GameObjects.Text;
  private selTail!: Phaser.GameObjects.Text;
  private selPips: Phaser.GameObjects.Image[] = [];
  private selQueuePips: Phaser.GameObjects.Rectangle[] = [];
  private selQueueBar!: Phaser.GameObjects.Rectangle;
  private selPanelSig = '';
  private cmdButtons: Phaser.GameObjects.GameObject[] = [];
  private cmdSig = '';
  private lastCmdSelKey = '';
  private cmdPage = 0;
  private hoveredCmdIdx: number | null = null;
  private minimapTex!: Phaser.Textures.CanvasTexture;
  private minimapImg!: Phaser.GameObjects.Image;
  private minimapTimer = 0;
  private toast?: Phaser.GameObjects.Container;
  private toastTimer?: Phaser.Time.TimerEvent;
  private helpOpen = false;
  private helpOpenedAt = 0;
  private briefingOpen = false;
  private hintText?: Phaser.GameObjects.Text;
  private helpPanel?: Phaser.GameObjects.GameObject[];
  private gameOverShown = false;
  private attackAlertTimer = 0;
  private paused = false;
  private pausePanel?: Phaser.GameObjects.GameObject[];
  private pausedTag?: Phaser.GameObjects.Text;
  private targetingRally = false;
  private worldSeed = 0;
  private mission?: MissionDef;
  /** resolved AI difficulty/behaviour for this match (mission > save > prefs) */
  private aiConfig: { difficulty: AIDifficulty; behaviour: AIBehaviour } = {
    difficulty: DEFAULT_DIFFICULTY, behaviour: DEFAULT_BEHAVIOUR
  };
  private runner?: MissionRunner;
  private missionOver = false;
  private objBg?: Phaser.GameObjects.NineSlice;
  private objText?: Phaser.GameObjects.Text;
  private objSig = '';
  private tooltip?: Tooltip;
  private selSig = '';

  /** plain copy of the geometry table for eval-based audits */
  get hudLayout(): Record<string, { x0: number; y0: number; x1: number; y1: number }> {
    const out: Record<string, { x0: number; y0: number; x1: number; y1: number }> = {};
    for (const [k, v] of Object.entries(HUD_LAYOUT)) out[k] = { ...v };
    return out;
  }

  /** tooltip visibility for eval-based audits */
  tooltipState(): { visible: boolean; title: string; lines: string[] } {
    return this.tooltip?.state() ?? { visible: false, title: '', lines: [] };
  }

  constructor() { super('Game'); }

  // ==========================================================
  // Lifecycle
  // ==========================================================
  create(data?: { save?: SaveGame; mission?: string; seed?: number; setup?: string }): void {
    // scene.restart() reuses this instance, so field initializers do not
    // re-run — clear all per-game runtime state or the second match inherits
    // stale selection, a frozen AI (gameOverShown) and broken overlays
    this.selected = [];
    this.dragging = false;
    this.camPan = false;
    this.panStart = { x: 0, y: 0 };
    this.panScroll = { x: 0, y: 0 };
    this.dragStart = { x: 0, y: 0 };
    this.dragStartWorld = { x: 0, y: 0 };
    this.placing = null;
    this.ghost = null;
    this.ghostBox = null;
    this.targetingAbility = null;
    this.targetingAttackMove = false;
    this.cmdPage = 0;
    this.cmdSig = '';
    this.lastCmdSelKey = '';
    this.cmdPage = 0;
    this.cmdButtons = [];
    this.minimapTimer = 0;
    this.hoveredCmdIdx = null;
    this.toast = undefined;
    this.toastTimer = undefined;
    this.helpOpen = false;
    this.helpPanel = undefined;
    this.helpOpenedAt = 0;
    this.briefingOpen = false;
    this.gameOverShown = false;
    this.attackAlertTimer = 0;
    this.paused = false;
    this.pausePanel = undefined;
    this.pausedTag = undefined;
    this.targetingRally = false;
    this.zoomLevel = 1;
    this.targetZoom = 1;
    this.routedObjs = new WeakSet();
    this.orderMarkers = [];
    this.ambientTimer = 0;
    this.runner?.dispose();
    this.runner = undefined;
    this.missionOver = false;
    this.objBg?.destroy();
    this.objBg = undefined;
    this.objText?.destroy();
    this.objText = undefined;
    this.objSig = '';
    this.tooltip?.destroy();
    this.tooltip = undefined;
    this.selSig = '';
    this.selPanelSig = '';
    // buildHUD() pushes into these; without the reset the restart inherits
    // destroyed Text/Image refs from the previous run and clearSelectionPanel
    // throws on a dead texture, freezing the scene loop
    this.selFactL = [];
    this.selFactV = [];
    this.selPips = [];
    this.selQueuePips = [];
    this.aiConfig = { difficulty: DEFAULT_DIFFICULTY, behaviour: DEFAULT_BEHAVIOUR };
    this.ais = [];

    this.mission = missionById(data?.mission ?? data?.save?.mission ?? '') ?? undefined;
    const setup = this.resolveSetup(data);
    this.worldSeed = data?.save ? data.save.seed
      : this.mission ? this.mission.map.seed
      : (typeof data?.seed === 'number' ? data.seed : (Math.random() * 1e9) | 0);
    this.world = new World(this, this, this.worldSeed, setup, !!data?.save || !!this.mission);
    // one commander per AI slot; options resolve mission > save > slot > prefs
    const prefs = readAIPrefs();
    this.ais = [];
    for (const slot of setup.slots) {
      if (slot.controller !== 'ai') continue;
      const controller = new AIController(this.world, slot.team, {
        difficulty: asDifficulty(slot.difficulty ?? this.mission?.rules.ai.difficulty ?? data?.save?.ai?.difficulty ?? prefs.difficulty),
        behaviour: asBehaviour(slot.behaviour ?? this.mission?.rules.ai.behaviour ?? data?.save?.ai?.behaviour ?? prefs.behaviour)
      });
      this.ais.push(controller);
      // the difficulty's income edge is applied to the commander's team only
      this.world.setIncomeMul(slot.team, controller.difficulty.incomeMul);
    }
    this.ai = this.ais[0];
    if (this.ai) this.aiConfig = { difficulty: this.ai.difficulty.id, behaviour: this.ai.behaviour.id };

    this.cam = this.cameras.main;
    // Do NOT call cam.setBounds() — Phaser's built-in bounds clamp scrollX/scrollY
    // at zoom=1 space and violently snaps the view when zooming near map edges.
    // clampCameraCenter() handles exact zoom-aware bounds instead.
    this.cam.setZoom(1);
    // Dedicated HUD camera fixed at zoom=1 so zooming the world never scales HUD/tooltips
    this.hudCam = this.cameras.add(0, 0, VIEW_W, VIEW_H);
    this.hudCam.setScroll(0, 0);
    this.hudCam.setZoom(1);
    if (this.mission) this.setupMission(this.mission, !!data?.save);
    if (data?.save) this.applySave(data.save);
    const keep = this.world.playerKeep;
    if (keep && !data?.save) {
      const clamped = this.clampCameraCenter(keep.x, keep.y, this.zoomLevel);
      this.cam.scrollX = clamped.cx - VIEW_W / 2;
      this.cam.scrollY = clamped.cy - VIEW_H / 2;
    }

    // soft fog: low-res canvas upscaled with linear filtering => smooth edges
    if (this.textures.exists('fog')) this.textures.remove('fog');
    this.fogTex = this.textures.createCanvas('fog', MAP_W, MAP_H)!;
    this.fogTex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.add.image(0, 0, 'fog').setOrigin(0, 0).setScale(TILE).setDepth(10000);
    this.barsG = this.add.graphics().setDepth(10001);
    this.boxG = this.add.graphics().setDepth(10002);
    this.targetG = this.add.graphics().setDepth(10002);
    this.markerG = this.add.graphics().setDepth(9998);

    this.nightOverlay = this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, PAL.night, 1)
      .setScrollFactor(0).setDepth(19999).setAlpha(0);

    this.buildHUD();
    this.tooltip = new Tooltip(this, objs => this.routeHud(objs));
    if (this.mission) {
      this.buildObjectivePanel();
      this.runner = new MissionRunner(this.world, this.mission, this.missionHost());
      this.runner.start();
      if (data?.save?.runner) this.runner.restoreState(data.save.runner);
      this.refreshObjectivePanel();
      // a loaded mission save starts unpaused: the briefing is for new starts
      if (!data?.save) this.showBriefing(this.mission);
    }

    this.keys = this.input.keyboard!.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      esc: Phaser.Input.Keyboard.KeyCodes.ESC,
      h: Phaser.Input.Keyboard.KeyCodes.H,
      pause: Phaser.Input.Keyboard.KeyCodes.P,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      plus: Phaser.Input.Keyboard.KeyCodes.PLUS,
      minus: Phaser.Input.Keyboard.KeyCodes.MINUS,
      zero: Phaser.Input.Keyboard.KeyCodes.ZERO
    }) as Record<string, Phaser.Input.Keyboard.Key>;

    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('wheel', this.onWheel, this);
    this.syncCameras();

    if (!this.mission) {
      this.showToast('Gather gold & wood by day. When night falls, moonstone flows — scroll wheel zooms.');
    }
  }

  /** Immediately route a batch of newly created HUD objects so they never flash on the world cam. */
  private routeHud(objs: Phaser.GameObjects.GameObject[]): void {
    for (const obj of objs) {
      this.cam.ignore(obj);
      this.routedObjs.add(obj);
    }
  }

  /** Route every unrouted scene object strictly to either main cam (world) or hudCam (zoom=1). */
  private syncCameras(): void {
    for (const obj of this.children.list) {
      if (this.routedObjs.has(obj)) continue;
      this.routedObjs.add(obj);
      const go = obj as Phaser.GameObjects.GameObject & { scrollFactorX?: number; depth?: number };
      const isHud = go.scrollFactorX === 0 && (go.depth ?? 0) >= 19000;
      if (isHud) this.cam.ignore(obj);
      else this.hudCam.ignore(obj);
    }
  }

  /**
   * Exact analytical screen→world transform (never reads Phaser's cached
   * cam.matrix, which is only refreshed during preRender and goes stale
   * right after zoom/scroll mutations).
   */
  private toWorld(p: { x: number; y: number }): { x: number; y: number } {
    const z = this.zoomLevel;
    const cx = this.cam.scrollX + VIEW_W / 2;
    const cy = this.cam.scrollY + VIEW_H / 2;
    return {
      x: cx + (p.x - VIEW_W / 2) / z,
      y: cy + (p.y - VIEW_H / 2) / z
    };
  }

  /** Keep the world coordinates safely clamped inside map bounds at the current zoom. */
  private clampCameraCenter(cx: number, cy: number, z: number): { cx: number; cy: number } {
    const halfW = VIEW_W / (2 * z);
    const halfH = VIEW_H / (2 * z);
    const minCx = Math.min(WORLD_W / 2, halfW);
    const maxCx = Math.max(WORLD_W / 2, WORLD_W - halfW);
    const minCy = Math.min(WORLD_H / 2, halfH);
    const maxCy = Math.max(WORLD_H / 2, WORLD_H - halfH);
    return {
      cx: Phaser.Math.Clamp(cx, minCx, maxCx),
      cy: Phaser.Math.Clamp(cy, minCy, maxCy)
    };
  }

  private setZoomTarget(next: number, focusScreenX = VIEW_W / 2, focusScreenY = VIEW_H / 2): void {
    const minZoom = Math.max(0.65, VIEW_W / WORLD_W, VIEW_H / WORLD_H);
    const oldZ = this.zoomLevel;
    const newZ = Phaser.Math.Clamp(next, minZoom, 2.0);
    if (Math.abs(newZ - oldZ) < 0.0001) return;

    // Anchor zoom analytically around the world point directly under (focusScreenX, focusScreenY)
    const oldCx = this.cam.scrollX + VIEW_W / 2;
    const oldCy = this.cam.scrollY + VIEW_H / 2;
    const anchorX = oldCx + (focusScreenX - VIEW_W / 2) / oldZ;
    const anchorY = oldCy + (focusScreenY - VIEW_H / 2) / oldZ;

    const rawCx = anchorX - (focusScreenX - VIEW_W / 2) / newZ;
    const rawCy = anchorY - (focusScreenY - VIEW_H / 2) / newZ;
    const clamped = this.clampCameraCenter(rawCx, rawCy, newZ);

    this.zoomLevel = newZ;
    this.targetZoom = newZ;
    this.cam.setZoom(newZ);
    this.cam.scrollX = clamped.cx - VIEW_W / 2;
    this.cam.scrollY = clamped.cy - VIEW_H / 2;
    this.zoomText?.setText(`${Math.round(newZ * 100)}%`);
  }

  private onWheel(
    pointer: Phaser.Input.Pointer,
    _gameObjects: Phaser.GameObjects.GameObject[],
    _dx: number, dy: number
  ): void {
    if (this.briefingOpen || this.helpOpen || this.paused) return;
    const factor = dy > 0 ? 0.9 : 1.11;
    this.setZoomTarget(this.targetZoom * factor, pointer.x, pointer.y);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    // P/SPACE are inert while a modal (briefing, field manual, game over) is up
    if (!this.briefingOpen && !this.helpOpen && !this.gameOverShown &&
      (Phaser.Input.Keyboard.JustDown(this.keys.pause) ||
       Phaser.Input.Keyboard.JustDown(this.keys.space))) {
      this.togglePause();
    }
    // keys stay live while paused so ESC/H can open or close menus
    this.handleKeys();
    if (this.paused || this.helpOpen || this.gameOverShown) return;
    this.world.update(dt);
    for (const a of this.ais) a.update(dt);

    if (this.runner) {
      this.runner.update();
      this.refreshObjectivePanel();
    }
    this.handleCamera(dt);
    this.cleanSelection();
    this.updateGhost();
    this.renderVisibility();
    this.drawFog();
    this.drawBars();
    this.drawTargeting();
    this.updateHUD(dt);
    this.updateOrderMarkers(dt);
    this.updateNight();
    this.updateAmbientFx(dt);
    this.syncCameras();
    this.checkGameOver();
    if (this.hintText) this.hintText.setVisible(this.selected.length === 0);
    if (this.attackAlertTimer > 0) this.attackAlertTimer -= dt;
  }

  // ==========================================================
  // Camera & keyboard
  // ==========================================================
  private handleCamera(dt: number): void {
    let vx = 0, vy = 0;
    const k = this.keys;
    if (k.left.isDown || k.a.isDown) vx -= 1;
    if (k.right.isDown || k.d.isDown) vx += 1;
    if (k.up.isDown || k.w.isDown) vy -= 1;
    if (k.down.isDown || k.s.isDown) vy += 1;

    const p = this.input.activePointer;
    if (!this.isOverHUD(p)) {
      if (p.x < 18) vx -= 1;
      else if (p.x > VIEW_W - 18) vx += 1;
      // top band starts immediately below the top HUD bar (y < HUD_TOP is HUD)
      if (p.y < HUD_TOP + 18) vy -= 1;
      // bottom band = the playfield strip immediately above the HUD
      else if (p.y > VIEW_H - HUD_BOTTOM - 18) vy += 1;
    }

    if (vx !== 0 || vy !== 0) {
      const sp = (640 / this.zoomLevel) * dt;
      const clamped = this.clampCameraCenter(
        this.cam.scrollX + VIEW_W / 2 + vx * sp,
        this.cam.scrollY + VIEW_H / 2 + vy * sp,
        this.zoomLevel
      );
      this.cam.scrollX = clamped.cx - VIEW_W / 2;
      this.cam.scrollY = clamped.cy - VIEW_H / 2;
    }
  }

  private handleKeys(): void {
    // the briefing is a true modal: no pause menu, mode cancels or manual
    if (this.briefingOpen || this.gameOverShown) return;
    if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
      if (this.helpOpen) this.toggleHelp(false);
      else if (this.placing !== null || this.targetingAbility !== null || this.targetingAttackMove || this.targetingRally) this.cancelModes();
      else if (this.pausePanel) this.togglePause(false);
      else this.openPauseMenu();
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.h) && !this.pausePanel) this.toggleHelp();
    if (Phaser.Input.Keyboard.JustDown(this.keys.plus)) this.setZoomTarget(this.targetZoom * 1.15);
    if (Phaser.Input.Keyboard.JustDown(this.keys.minus)) this.setZoomTarget(this.targetZoom * 0.87);
    if (Phaser.Input.Keyboard.JustDown(this.keys.zero)) this.setZoomTarget(1);
  }

  private isOverHUD(p: Phaser.Input.Pointer): boolean {
    if (p.y < HUD_TOP || p.y > VIEW_H - HUD_BOTTOM) return true;
    if (this.objBg && this.objBg.visible) {
      const top = this.objBg.y - this.objBg.height / 2;
      const bot = this.objBg.y + this.objBg.height / 2;
      const op = HUD_LAYOUT.objPanel;
      if (p.x >= op.x0 && p.x <= op.x1 && p.y >= top && p.y <= bot) return true;
    }
    return false;
  }

  // ==========================================================
  // Mouse input
  // ==========================================================
  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    sfx.resume();
    this.tooltip?.hide();
    if (this.gameOverShown) return;
    if (this.paused) return;
    if (pointer.button === 1) {
      // middle-mouse drag pans the camera (grab-the-world, like SC2/WC3:R)
      this.camPan = true;
      this.panStart = { x: pointer.x, y: pointer.y };
      this.panScroll = { x: this.cam.scrollX, y: this.cam.scrollY };
      return;
    }
    if (this.helpOpen) {
      // ignore the very click that opened the panel, else it closes instantly
      if (this.time.now - this.helpOpenedAt > 300) this.toggleHelp(false);
      return;
    }
    if (this.isOverHUD(pointer)) return;

    const { x: wx, y: wy } = this.toWorld(pointer);

    if (pointer.button === 2) {
      if (this.placing !== null || this.targetingAbility !== null || this.targetingAttackMove || this.targetingRally) {
        this.cancelModes();
        return;
      }
      this.onRightClick(wx, wy);
      return;
    }

    if (pointer.button === 0) {
      if (this.placing !== null) { this.tryPlace(wx, wy); return; }
      if (this.targetingAbility !== null) { this.tryAbility(wx, wy); return; }
      if (this.targetingAttackMove) { this.confirmAttackMove(wx, wy); return; }
      if (this.targetingRally) { this.confirmRally(wx, wy); return; }
      this.dragging = true;
      this.dragStart = { x: pointer.x, y: pointer.y };
      this.dragStartWorld = { x: wx, y: wy };
    }
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.camPan) {
      const clamped = this.clampCameraCenter(
        this.panScroll.x + VIEW_W / 2 - (pointer.x - this.panStart.x) / this.zoomLevel,
        this.panScroll.y + VIEW_H / 2 - (pointer.y - this.panStart.y) / this.zoomLevel,
        this.zoomLevel
      );
      this.cam.scrollX = clamped.cx - VIEW_W / 2;
      this.cam.scrollY = clamped.cy - VIEW_H / 2;
      return;
    }
    if (!this.dragging) return;
    const { x: wx, y: wy } = this.toWorld(pointer);
    this.boxG.clear();
    this.boxG.lineStyle(1, PAL.boxSel, 0.9);
    this.boxG.strokeRect(
      Math.min(this.dragStartWorld.x, wx), Math.min(this.dragStartWorld.y, wy),
      Math.abs(wx - this.dragStartWorld.x), Math.abs(wy - this.dragStartWorld.y)
    );
  }

  private onPointerUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.button === 1) { this.camPan = false; return; }
    if (!this.dragging) return;
    this.dragging = false;
    this.boxG.clear();
    const { x: wx, y: wy } = this.toWorld(pointer);
    const moved = Math.hypot(pointer.x - this.dragStart.x, pointer.y - this.dragStart.y);
    if (moved < 6) {
      this.clickSelect(wx, wy);
    } else {
      this.boxSelect(
        Math.min(this.dragStartWorld.x, wx), Math.min(this.dragStartWorld.y, wy),
        Math.abs(wx - this.dragStartWorld.x), Math.abs(wy - this.dragStartWorld.y)
      );
    }
  }

  private clickSelect(wx: number, wy: number): void {
    let best: Unit | null = null;
    let bd = 24;
    for (const u of this.world.units) {
      if (!u.alive || u.team !== Team.Player) continue;
      const d = Phaser.Math.Distance.Between(wx, wy, u.x, u.y);
      if (d < bd) { bd = d; best = u; }
    }
    if (best) { this.setSelection([best]); return; }
    for (const b of this.world.buildings) {
      if (!b.alive || b.team !== Team.Player) continue;
      if (wx >= b.tx * TILE - 4 && wx < (b.tx + b.def.size) * TILE + 4 &&
        wy >= b.ty * TILE - 4 && wy < (b.ty + b.def.size) * TILE + 4) {
        this.setSelection([b]);
        return;
      }
    }
    this.setSelection([]);
  }

  private boxSelect(x: number, y: number, w: number, h: number): void {
    const picked: Entity[] = [];
    for (const u of this.world.units) {
      if (!u.alive || u.team !== Team.Player) continue;
      if (u.x >= x && u.x <= x + w && u.y >= y && u.y <= y + h) picked.push(u);
      if (picked.length >= 12) break;
    }
    if (picked.length === 0) {
      this.clickSelect(x + w / 2, y + h / 2);
    } else {
      this.setSelection(picked);
    }
  }

  private setSelection(list: Entity[]): void {
    for (const e of this.selected) e.selected = false;
    this.selected = list;
    for (const e of list) e.selected = true;
    this.world.emit('select', { count: list.length });
  }

  private cleanSelection(): void {
    this.selected = this.selected.filter(e => e.alive && e.team === Team.Player);
  }

  private selectedUnits(): Unit[] {
    return this.selected.filter((e): e is Unit => e instanceof Unit);
  }

  /** first selected unit whose def lists this ability id — card, cast and reticle share it */
  private selectedUnitForAbility(abilityId: string): Unit | undefined {
    return this.selectedUnits().find(u => u.alive && u.def.abilities.includes(abilityId));
  }

  private onRightClick(wx: number, wy: number): void {
    const sel = this.selected.filter(e => e.alive && e.team === Team.Player);
    if (!sel.length) return;

    const enemies = this.world.visibleEnemiesAt(wx, wy);
    if (enemies.length) {
      this.world.commandAttack(this.selectedUnits(), enemies[0]);
      this.spawnOrderMarker(enemies[0].x, enemies[0].y, 'attack');
      sfx.click();
      return;
    }

    const units = this.selectedUnits();
    const workers = units.filter(u => u.isWorker);
    if (workers.length) {
      const t = this.world.map.tileAtPixel(wx, wy);
      const tile = this.world.map.at(t.x, t.y);
      if (tile === Tile.Gold || tile === Tile.Tree) {
        this.world.commandHarvest(workers, t.x, t.y);
        this.spawnOrderMarker((t.x + 0.5) * TILE, (t.y + 0.5) * TILE, tile === Tile.Tree ? 'wood' : 'gold');
        sfx.click();
        return;
      }
    }

    this.world.commandMove(units, wx, wy);
    this.spawnOrderMarker(wx, wy, 'move');
    sfx.click();
  }

  // ==========================================================
  // Building placement & targeted abilities
  // ==========================================================
  private startPlacement(typeId: string): void {
    if (!this.selected.some(e => e instanceof Unit && e.isWorker)) {
      this.showToast('Select a Worker first');
      return;
    }
    const miss = this.world.missingResource(Team.Player, buildingDef(typeId).cost);
    if (miss) {
      this.showToast(miss);
      return;
    }
    this.cancelModes();
    this.placing = typeId;
    this.ghost = this.add.image(0, 0, `bld_${typeId}_0`).setAlpha(0.6).setDepth(10001);
    this.ghostBox = this.add.graphics().setDepth(10001);
    sfx.click();
    this.showToast(`Choose a location for the ${buildingDef(typeId).name} — workers must stand close to raise it (right-click cancels)`);
  }

  private updateGhost(): void {
    if (this.placing === null || !this.ghost || !this.ghostBox) return;
    const { x: wx, y: wy } = this.toWorld(this.input.activePointer);
    const size = buildingDef(this.placing).size;
    const tx = Phaser.Math.Clamp(Math.floor(wx / TILE) - Math.floor((size - 1) / 2), 0, MAP_W - size);
    const ty = Phaser.Math.Clamp(Math.floor(wy / TILE) - Math.floor((size - 1) / 2), 0, MAP_H - size);
    this.ghost.setPosition((tx + size / 2) * TILE, (ty + size / 2) * TILE);
    const ok = this.world.canPlace(this.placing, tx, ty);
    this.ghost.setTint(ok ? 0xffffff : PAL.ghostBad);
    this.ghostBox.clear();
    this.ghostBox.lineStyle(2, ok ? PAL.boxOk : PAL.boxBad, 0.9);
    this.ghostBox.strokeRect(tx * TILE, ty * TILE, size * TILE, size * TILE);
  }

  private tryPlace(wx: number, wy: number): void {
    if (this.placing === null) return;
    const size = buildingDef(this.placing).size;
    const tx = Phaser.Math.Clamp(Math.floor(wx / TILE) - Math.floor((size - 1) / 2), 0, MAP_W - size);
    const ty = Phaser.Math.Clamp(Math.floor(wy / TILE) - Math.floor((size - 1) / 2), 0, MAP_H - size);
    const typeId = this.placing;
    const res = this.world.placeBuilding(typeId, tx, ty, Team.Player);
    if (typeof res === 'string') {
      this.showToast(res);
    } else {
      // march the selected workers to the fresh site so construction starts
      const builders = this.selected.filter(
        e => e instanceof Unit && e.isWorker) as Unit[];
      const name = buildingDef(typeId).name;
      this.cancelModes();
      if (builders.length) this.world.commandMove(builders, res.x, res.y);
      this.showToast(builders.length
        ? `${name} site marked — workers dispatched to build.`
        : `${name} site marked.`);
    }
  }

  private startAbility(abilityId: string): void {
    const unit = this.selectedUnitForAbility(abilityId);
    if (!unit) return;
    const def = abilityDef(abilityId);
    const cd = unit.abilityCooldowns[abilityId] ?? 0;
    if (cd > 0) {
      this.showToast(`${def.name} is still recharging`);
      return;
    }
    if (def.mode === 'self') {
      const err = this.world.castAbility(unit, abilityId, unit.x, unit.y);
      if (err) this.showToast(err);
      return;
    }
    this.cancelModes();
    this.targetingAbility = abilityId;
    this.showToast(def.mode === 'point'
      ? `Click to unleash ${def.name} — right-click to cancel`
      : `Click a friendly unit to ${def.name} — right-click to cancel`);
  }

  private tryAbility(wx: number, wy: number): void {
    const abilityId = this.targetingAbility;
    this.targetingAbility = null;
    if (!abilityId) return;
    const unit = this.selectedUnitForAbility(abilityId);
    if (!unit) return;
    const err = this.world.castAbility(unit, abilityId, wx, wy);
    if (err) this.showToast(err);
  }

  private startAttackMove(): void {
    const units = this.selectedUnits();
    if (!units.length) return;
    this.cancelModes();
    this.targetingAttackMove = true;
    this.showToast('Click a destination — units will engage enemies along the way');
  }

  private confirmAttackMove(wx: number, wy: number): void {
    this.world.commandAttackMove(this.selectedUnits(), wx, wy);
    this.spawnOrderMarker(wx, wy, 'attack');
    this.targetingAttackMove = false;
    sfx.click();
  }

  private cancelModes(): void {
    this.placing = null;
    if (this.ghost) { this.ghost.destroy(); this.ghost = null; }
    if (this.ghostBox) { this.ghostBox.destroy(); this.ghostBox = null; }
    this.targetingAbility = null;
    this.targetingAttackMove = false;
    this.targetingRally = false;
  }

  private startRally(): void {
    this.targetingRally = true;
    this.showToast('Choose a rally point — right-click to cancel.');
  }

  private confirmRally(wx: number, wy: number): void {
    const b = this.selected.find(e => e.kind === 'building') as Building | undefined;
    this.targetingRally = false;
    if (!b) return;
    b.rally = { x: wx, y: wy };
    this.spawnOrderMarker(wx, wy, 'rally');
    this.showToast('Rally point set — new units will march there.');
  }

  private spawnOrderMarker(x: number, y: number, kind: 'move' | 'attack' | 'gold' | 'wood' | 'rally'): void {
    this.orderMarkers.push({ x, y, kind, age: 0, life: 0.58 });
  }

  /** Classic WC2 / C&C animated converging cross & ring where an order landed. */
  private updateOrderMarkers(dt: number): void {
    const g = this.markerG;
    g.clear();
    if (this.orderMarkers.length === 0) return;
    const alive: typeof this.orderMarkers = [];
    for (const m of this.orderMarkers) {
      m.age += dt;
      if (m.age >= m.life) continue;
      alive.push(m);
      const t = m.age / m.life;
      const alpha = 1 - t * t;
      const color = m.kind === 'attack' ? PAL.boxBad
        : m.kind === 'gold' ? PAL.gold.hi
        : m.kind === 'wood' ? PAL.wood.light
        : m.kind === 'rally' ? PAL.moon.hi
        : PAL.boxSel;
      const r = Phaser.Math.Linear(20, 4, t);
      const arm = Phaser.Math.Linear(9, 4, t);
      // Outer contracting ring
      g.lineStyle(2, PAL.outline, alpha * 0.7);
      g.strokeCircle(m.x, m.y, r + 1);
      g.lineStyle(2, color, alpha);
      g.strokeCircle(m.x, m.y, r);
      // Four inward-pointing crosshairs (WC2 chevron feel)
      const diag = r * 0.65;
      g.lineBetween(m.x - diag - arm, m.y - diag - arm, m.x - diag, m.y - diag);
      g.lineBetween(m.x + diag + arm, m.y - diag - arm, m.x + diag, m.y - diag);
      g.lineBetween(m.x - diag - arm, m.y + diag + arm, m.x - diag, m.y + diag);
      g.lineBetween(m.x + diag + arm, m.y + diag + arm, m.x + diag, m.y + diag);
      // Crisp pulsing center dot
      g.fillStyle(color, alpha);
      g.fillCircle(m.x, m.y, 2.5);
    }
    this.orderMarkers = alive;
  }

  // ==========================================================
  // Pause, save & load
  // ==========================================================
  private togglePause(force?: boolean): void {
    if (this.gameOverShown) return;
    this.paused = force ?? !this.paused;
    if (this.paused) this.tooltip?.hide();
    this.destroyPausePanel();
    if (this.pausedTag) { this.pausedTag.destroy(); this.pausedTag = undefined; }
    if (!this.paused) return;
    this.cancelModes();
    this.pausedTag = this.add.text(VIEW_W / 2, 84, 'PAUSED', {
      fontFamily: DISPLAY_FONT, fontSize: '20px', fontStyle: 'bold', color: UI_COLOR.gold
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30000);
    // Route synchronously because update() early-returns while paused
    this.routeHud([this.pausedTag]);
  }

  private destroyPausePanel(): void {
    if (!this.pausePanel) return;
    for (const o of this.pausePanel) o.destroy();
    this.pausePanel = undefined;
  }

  /** ESC opens the full pause menu (and pauses the game). */
  private openPauseMenu(): void {
    if (this.gameOverShown) return;
    this.cancelModes();
    this.tooltip?.hide();
    this.paused = true;
    if (this.pausedTag) { this.pausedTag.destroy(); this.pausedTag = undefined; }
    this.destroyPausePanel();
    const objs: Phaser.GameObjects.GameObject[] = [];
    objs.push(this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, PAL.shade, 0.7)
      .setScrollFactor(0).setDepth(30000));
    objs.push(...framePanel(this, VIEW_W / 2, VIEW_H / 2, 460, 360, 30001));
    objs.push(this.add.text(VIEW_W / 2, VIEW_H / 2 - 140, 'PAUSED', {
      fontFamily: DISPLAY_FONT, fontSize: '26px', fontStyle: 'bold', color: UI_COLOR.gold
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30002));
    objs.push(this.add.text(VIEW_W / 2, VIEW_H / 2 - 104,
      `AI: ${this.aiSummary()}`, {
      fontFamily: BODY_FONT, fontSize: '13px', color: UI_COLOR.moon
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30002));
    const actions: Array<[string, () => void]> = [
      ['Resume', () => this.togglePause(false)],
      ['Save Game', () => {
        const ok = this.saveGame();
        this.showToast(ok ? 'Progress saved.' : 'Could not save game (storage full or unavailable).');
      }],
      ['Load Game', () => this.loadSaved()],
      [this.mission ? 'Restart Mission' : 'Restart Skirmish', () => {
        // keep the roster (alliance 2v2 must not silently drop to duel)
        this.scene.restart(this.mission ? { mission: this.mission.id } : { setup: this.world.setup.id });
      }],
      ['Quit to Menu', () => this.scene.start('Menu')]
    ];
    if (this.mission) actions.splice(4, 0, ['Mission Select', () => this.scene.start('MissionSelect')]);
    actions.forEach(([label, cb], i) => {
      const y = VIEW_H / 2 - 80 + i * 46;
      const rect = woodButton(this, VIEW_W / 2, y, 260, 40, 30002);
      const txt = this.add.text(VIEW_W / 2, y, label, {
        fontFamily: BODY_FONT, fontSize: '14px', color: UI_COLOR.text
      }).setOrigin(0.5).setScrollFactor(0).setDepth(30003);
      rect.on('pointerdown', () => { sfx.click(); cb(); });
      objs.push(rect, txt);
    });
    this.pausePanel = objs;
    this.routeHud(objs);
  }

  /** Load Game: rebuild the match from the stored save. */
  private loadSaved(): void {
    const save = readSave();
    if (!save) { this.showToast('No valid saved game found.'); return; }
    this.scene.restart({ save });
  }

  private saveGame(): boolean {
    const w = this.world;
    const isDuel = w.setup.id === 'duel';
    const save: SaveGame = {
      v: 4,
      mission: this.mission?.id,
      ...(isDuel ? { ai: { difficulty: this.aiConfig.difficulty, behaviour: this.aiConfig.behaviour } } : {}),
      ...(isDuel ? {} : { setup: w.setup }),
      seed: this.worldSeed,
      time: w.time,
      day: w.dayNight.t,
      wasNight: w.dayNight.isNight,
      gold: w.activeTeams().map(t => w.gold[t]),
      wood: w.activeTeams().map(t => w.wood[t]),
      moon: w.activeTeams().map(t => w.moon[t]),
      cam: [this.cam.scrollX, this.cam.scrollY],
      zoom: this.zoomLevel,
      explored: encodeBytes(w.fog.explored),
      upgrades: w.activeTeams().map(t => [...w.upgrades[t]]),
      runner: this.runner ? this.runner.exportState() : undefined,
      units: w.units.filter(u => u.alive).map(u => ({
        id: u.typeId, m: u.team, x: u.x, y: u.y, hp: u.hp, xp: u.xp,
        ck: u.carryKind,
        st: u.state,
        hph: u.harvestPhase,
        mt: u.mineTile ? [u.mineTile.x, u.mineTile.y] : null,
        cr: u.carry,
        ht: u.harvestTimer,
        mv: u.moveTarget ? [u.moveTarget.x, u.moveTarget.y] : null,
        cd: Object.keys(u.abilityCooldowns).length > 0 ? { ...u.abilityCooldowns } : undefined,
        buff: u.buff ? { ...u.buff } : null
      })),
      buildings: w.buildings.filter(b => b.alive).map(b => ({
        id: b.typeId, m: b.team, tx: b.tx, ty: b.ty, hp: b.hp,
        uc: b.underConstruction, cp: b.constructProgress,
        q: b.queue.slice(), tp: b.trainProgress, r: b.rally, res: b.research,
        rt: b.refineTimer, ac: b.attackCooldown, mt: b.moonTimer
      }))
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
      return true;
    } catch {
      return false;
    }
  }

  private applySave(s: SaveGame): void {
    const w = this.world;
    w.time = s.time;
    w.dayNight.t = s.day;
    w.syncDayPhase();
    const teams = w.activeTeams();
    teams.forEach((t, i) => {
      w.gold[t] = s.gold[i];
      w.wood[t] = s.wood[i];
      w.moon[t] = s.moon[i];
      w.upgrades[t] = new Set(s.upgrades[i]);
    });
    if (s.explored) {
      const dec = decodeBytes(s.explored, w.fog.explored.length);
      if (dec) {
        w.fog.explored.set(dec);
        w.fogDirty = true;
      }
    }
    for (const us of s.units) {
      const u = w.createUnit(us.id, us.m as Team, us.x, us.y);
      u.hp = us.hp;
      u.xp = us.xp;
      u.carryKind = us.ck ?? 'gold';
      if (us.cd) u.abilityCooldowns = { ...us.cd };
      if (us.buff) u.buff = { ...us.buff };
      // Resume worker gathering loops & active move orders after loading a save
      if (us.st === 'harvest' && us.mt) {
        u.mineTile = { x: us.mt[0], y: us.mt[1] };
        u.carry = us.cr ?? 0;
        u.harvestTimer = us.ht ?? 0;
        u.state = 'harvest';
        if (u.carry > 0 || us.hph === 'toDrop') {
          u.harvestPhase = 'toDrop';
          const drop = w.nearestDropoff(u);
          if (drop) u.setPathTo(w, drop.x, drop.y);
        } else if (us.hph === 'mining') {
          u.harvestPhase = 'mining';
        } else {
          u.harvestPhase = 'toMine';
          u.setPathTo(w, (us.mt[0] + 0.5) * TILE, (us.mt[1] + 0.5) * TILE);
        }
      } else if (us.st === 'harvest' && us.cr && us.cr > 0) {
        u.carry = us.cr;
        u.state = 'idle';
      } else if ((us.st === 'move' || us.st === 'attackmove') && us.mv) {
        if (us.st === 'attackmove') u.orderAttackMove(us.mv[0], us.mv[1]);
        else u.orderMove(us.mv[0], us.mv[1]);
      } else if (us.mt && u.isWorker) {
        u.mineTile = { x: us.mt[0], y: us.mt[1] };
        u.carry = us.cr ?? 0;
      }
    }
    for (const bs of s.buildings) {
      const b = new Building(w, bs.id, bs.m as Team, bs.tx, bs.ty, !bs.uc);
      b.hp = bs.hp;
      b.constructProgress = bs.cp;
      b.queue = bs.q;
      b.trainProgress = bs.tp;
      b.rally = bs.r;
      b.research = bs.res ?? null;
      b.refineTimer = bs.rt ?? 0;
      b.attackCooldown = bs.ac ?? 0;
      b.moonTimer = bs.mt ?? 0;
    }
    for (const t of teams) {
      w.keeps[t] = w.buildings.find(b => b.alive && b.team === t &&
        b.def.isKeep && !b.underConstruction) ?? null;
    }
    w.syncKeeps();
    const z = s.zoom !== undefined ? Phaser.Math.Clamp(s.zoom, 0.65, 2) : 1;
    this.zoomLevel = z;
    this.targetZoom = z;
    this.cam.setZoom(z);
    const clamped = this.clampCameraCenter(s.cam[0] + VIEW_W / 2, s.cam[1] + VIEW_H / 2, z);
    this.cam.scrollX = clamped.cx - VIEW_W / 2;
    this.cam.scrollY = clamped.cy - VIEW_H / 2;
    this.zoomText?.setText(`${Math.round(z * 100)}%`);
  }

  /** pause-panel readout: opposing commanders (duel = the one enemy, alliance = both foes) */
  private aiSummary(): string {
    const foes = this.ais.filter(a => this.world.areEnemies(Team.Player, a.team));
    const list = foes.length ? foes : this.ais;
    return list.map(a => `${a.difficulty.name} · ${a.behaviour.name}`).join(' + ');
  }

  private tryTrain(b: Building, typeId: string): void {
    const err = this.world.queueUnit(b, typeId);
    if (err) this.showToast(err);
    else sfx.click();
  }

  private tryResearch(b: Building, id: string): void {
    const err = this.world.startResearch(b, id);
    if (err) this.showToast(err);
    else sfx.click();
  }

  // ==========================================================
  // World rendering
  // ==========================================================
  private renderVisibility(): void {
    const fog = this.world.fog;
    // only hostile teams are fog-gated; own and allied teams stay visible
    const hostile = (team: number): boolean => this.world.areEnemies(Team.Player, team);
    for (const u of this.world.units) {
      if (hostile(u.team)) u.sprite.setVisible(fog.isVisiblePixel(u.x, u.y));
    }
    for (const b of this.world.buildings) {
      if (hostile(b.team)) b.sprite.setVisible(fog.isExplored(b.tileX, b.tileY));
    }
    for (const p of this.world.projectiles) {
      if (hostile(p.team)) {
        const vis = p.source ? p.source.alive && fog.isVisiblePixel(p.source.x, p.source.y) : false;
        p.sprite.setVisible(vis);
      }
    }
  }

  private drawFog(): void {
    if (!this.world.fogDirty) return;
    this.world.fogDirty = false;
    const ctx = this.fogTex.context;
    const fog = this.world.fog;
    ctx.clearRect(0, 0, MAP_W, MAP_H);
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        if (!fog.isExplored(x, y)) {
          ctx.fillStyle = css(PAL.mapBg);
          ctx.fillRect(x, y, 1, 1);
        } else if (!fog.isVisible(x, y)) {
          ctx.fillStyle = 'rgba(64,74,96,0.5)';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    this.fogTex.refresh();
  }

  private drawBars(): void {
    const g = this.barsG;
    g.clear();
    const drawBar = (x: number, y: number, w: number, pct: number, color: number): void => {
      g.fillStyle(PAL.contact, 0.75);
      g.fillRect(x - w / 2, y, w, 5);
      g.fillStyle(color, 1);
      g.fillRect(x - w / 2 + 1, y + 1, Math.max(0, (w - 2) * pct), 3);
    };

    const selPulse = 0.65 + 0.3 * Math.sin(this.time.now * 0.006);
    const drawEntity = (e: Entity): void => {
      if (!e.alive) return;
      const isBuilding = e instanceof Building;
      // Never leak hostile HP bars, production pips, stalled flags or carry icons through fog
      if (this.world.areEnemies(Team.Player, e.team) && !this.world.fog.isVisiblePixel(e.x, e.y)) return;

      if (e.selected) {
        g.lineStyle(2, PAL.gold.light, selPulse);
        if (isBuilding) {
          const b = e;
          g.strokeRect(b.tx * TILE + 2, b.ty * TILE + 2, b.def.size * TILE - 4, b.def.size * TILE - 4);
        } else {
          g.strokeEllipse(e.x, e.y + e.radius * 0.7, e.radius * 2.2, e.radius * 1.1);
        }
      }

      if (e.hp < e.maxHp || e.selected) {
        const pct = e.hp / e.maxHp;
        const color = pct > 0.5 ? PAL.good : pct > 0.25 ? PAL.amber : PAL.warn;
        const w = isBuilding ? 44 : 26;
        const yOff = isBuilding
          ? -((e as Building).def.size * TILE) / 2 - 8
          : -e.radius - 10;
        drawBar(e.x, e.y + yOff, w, pct, color);
      }

      if (e instanceof Unit && e.carry > 0 && e.team === Team.Player) {
        // Show carried resource bundle right beside the worker (gold nugget vs timber log)
        const dir = e.sprite.flipX ? -1 : 1;
        const cx = e.x + dir * 9;
        const cy = e.y - 2;
        g.fillStyle(PAL.outline, 0.95);
        g.fillRect(cx - 4, cy - 3, 8, 6);
        g.fillStyle(e.carryKind === 'wood' ? PAL.wood.base : PAL.gold.base, 1);
        g.fillRect(cx - 3, cy - 2, 6, 4);
        g.fillStyle(e.carryKind === 'wood' ? PAL.wood.hi : PAL.gold.hi, 1);
        g.fillRect(cx - 3, cy - 2, 4, 2);
      }

      if (isBuilding) {
        const b = e;
        // Subtle glowing damage embers/cracks when heavily battered (<40% HP)
        if (!b.underConstruction && b.hp / b.maxHp < 0.4) {
          const half = (b.def.size * TILE) * 0.28;
          g.fillStyle(PAL.ember.hi, 0.75 + 0.25 * Math.sin(this.time.now * 0.012 + b.id));
          g.fillRect(b.x - half, b.y - 4, 4, 4);
          g.fillStyle(PAL.ember.base, 0.85);
          g.fillRect(b.x + half - 4, b.y - half * 0.6, 5, 3);
        }
        if (b.underConstruction) {
          const by = e.y - (b.def.size * TILE) / 2 - 16;
          drawBar(e.x, by, 44, b.constructProgress,
            b.buildersHere > 0 ? PAL.gold.base : PAL.rock.shadow);
          if (b.buildersHere === 0) {
            // stalled: no worker on site — mark it clearly
            g.fillStyle(PAL.gold.base, 1);
            g.fillRect(e.x - 1.5, by - 13, 3, 8);
            g.fillCircle(e.x, by - 3, 2);
          }
        } else if (b.queue.length > 0) {
          drawBar(e.x, e.y - (b.def.size * TILE) / 2 - 16, 44,
            this.trainFraction(b), PAL.moon.light);
          // queue pips: one marker per queued unit, current one highlighted
          const n = b.queue.length;
          const py = e.y - (b.def.size * TILE) / 2 - 28;
          for (let i = 0; i < n; i++) {
            const px = e.x - (n - 1) * 6 + i * 12;
            g.fillStyle(PAL.contact, 0.75);
            g.fillRect(px - 4, py - 4, 9, 9);
            g.fillStyle(i === 0 ? PAL.moon.light : PAL.bone, 1);
            g.fillRect(px - 3, py - 3, 7, 7);
          }
        }
        if (b.research) {
          // research runs beside training: brass bar above the queue pips
          const ry = e.y - (b.def.size * TILE) / 2 - (b.queue.length > 0 ? 40 : 16);
          drawBar(e.x, ry, 44,
            Math.min(1, b.research.progress / b.research.time), PAL.uiGold);
        }
        if (b.rally) {
          g.lineStyle(2, PAL.bone, 0.9);
          g.lineBetween(b.rally.x, b.rally.y, b.rally.x, b.rally.y - 20);
          g.fillStyle(teamRamp(b.team).light, 0.95);
          g.fillTriangle(b.rally.x, b.rally.y - 20, b.rally.x + 12, b.rally.y - 16,
            b.rally.x, b.rally.y - 12);
          g.fillStyle(teamRamp(b.team).hi, 1);
          g.fillRect(b.rally.x, b.rally.y - 20, 3, 3);
        }
      } else {
        const u = e as Unit;
        const rank = u.rank();
        if (rank) {
          // veterancy pips: one chevron square per rank above the health bar
          const n = rank.rank;
          const py = e.y - e.radius - 17;
          for (let i = 0; i < n; i++) {
            const cx = e.x - (n - 1) * 3 + i * 6 - 2;
            g.fillStyle(PAL.contact, 0.8);
            g.fillRect(cx - 1, py - 1, 5, 5);
            g.fillStyle(i === n - 1 ? PAL.gold.base : PAL.bone, 1);
            g.fillRect(cx, py, 3, 3);
          }
        }
        if (u.buff && u.buff.until > this.world.time) {
          g.lineStyle(2, PAL.moon.hi, 0.55 + 0.35 * Math.sin(this.time.now * 0.009));
          g.strokeEllipse(e.x, e.y + e.radius * 0.65, e.radius * 2.5, e.radius * 1.3);
        }
        if (u.state === 'harvest' && u.harvestPhase === 'mining') {
          const need = u.carryKind === 'wood' ? WOOD_HARVEST_TIME : HARVEST_TIME;
          drawBar(e.x, e.y - e.radius - 9, 18,
            Math.min(1, u.harvestTimer / need),
            u.carryKind === 'wood' ? PAL.wood.light : PAL.gold.base);
        }
      }
    };
    for (const u of this.world.units) drawEntity(u);
    for (const b of this.world.buildings) drawEntity(b);
  }

  /** clamped 0..1 fraction of the current queue head's train time */
  private trainFraction(b: Building): number {
    const head = b.queue[0];
    if (!head) return 0;
    return Phaser.Math.Clamp(b.trainProgress / unitDef(head).trainTime, 0, 1);
  }

  private drawTargeting(): void {
    this.targetG.clear();
    const { x: wx, y: wy } = this.toWorld(this.input.activePointer);
    if (this.targetingAbility) {
      const ab = abilityDef(this.targetingAbility);
      const caster = this.selectedUnitForAbility(this.targetingAbility);
      const out = caster !== undefined &&
        Phaser.Math.Distance.Between(caster.x, caster.y, wx, wy) > (ab.castRange ?? 0);
      if (caster) {
        this.targetG.lineStyle(2, out ? PAL.boxBad : PAL.moon.light, 0.9);
        this.targetG.strokeCircle(caster.x, caster.y, ab.castRange ?? 0);
      }
      this.targetG.lineStyle(2, out ? PAL.boxBad : PAL.moon.light, 0.9);
      this.targetG.strokeCircle(wx, wy, ab.radius ?? 0);
    } else if (this.targetingAttackMove) {
      this.targetG.lineStyle(2, PAL.gold.base, 0.9);
      this.targetG.strokeCircle(wx, wy, 14);
      this.targetG.lineBetween(wx - 20, wy, wx + 20, wy);
      this.targetG.lineBetween(wx, wy - 20, wx, wy + 20);
    } else if (this.targetingRally) {
      this.targetG.lineStyle(2, PAL.bone, 0.9);
      this.targetG.strokeCircle(wx, wy, 14);
      this.targetG.lineBetween(wx, wy - 18, wx, wy + 18);
    }
  }

  private updateNight(): void {
    this.nightOverlay.setAlpha(0.42 * this.world.dayNight.nightFactor);
  }

  // ==========================================================
  // HUD
  // ==========================================================
  private buildHUD(): void {
    // --- top resource bar: carved wood, brass edge ---
    woodBar(this, VIEW_W / 2, HUD_TOP / 2, VIEW_W, HUD_TOP, 20001, 'bottom');

    this.add.image(20, 24, 'icon_gold').setScrollFactor(0).setDepth(20002);
    this.goldText = this.add.text(44, 24, '0', {
      fontFamily: BODY_FONT, fontSize: '16px', color: UI_COLOR.gold
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(20002);

    this.add.image(138, 24, 'icon_wood').setScrollFactor(0).setDepth(20002);
    this.woodText = this.add.text(162, 24, '0', {
      fontFamily: BODY_FONT, fontSize: '16px', color: UI_COLOR.wood
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(20002);

    this.add.image(256, 24, 'icon_moon').setScrollFactor(0).setDepth(20002);
    this.moonText = this.add.text(280, 24, '0', {
      fontFamily: BODY_FONT, fontSize: '16px', color: UI_COLOR.moon
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(20002);

    this.zoomText = this.add.text(928, 24, '100%', {
      fontFamily: BODY_FONT, fontSize: '12px', color: UI_COLOR.dim
    }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(20002);

    this.phaseIcon = this.add.image(972, 24, 'icon_sun')
      .setScrollFactor(0).setDepth(20002);
    this.phaseText = this.add.text(1084, 24, 'DAY', {
      fontFamily: BODY_FONT, fontSize: '14px', color: UI_COLOR.gold
    }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(20002);

    this.add.rectangle(1156, 24, 120, 10, PAL.uiPanelDeep)
      .setScrollFactor(0).setDepth(20002).setStrokeStyle(1, PAL.uiGoldDim);
    this.phaseBar = this.add.rectangle(1096, 24, 120, 10, PAL.gold.base)
      .setOrigin(0, 0.5).setScrollFactor(0).setDepth(20003);

    const helpBtn = woodButton(this, 1250, 24, 32, 30, 20002);
    this.add.text(1250, 24, '?', {
      fontFamily: DISPLAY_FONT, fontSize: '16px', color: UI_COLOR.text
    }).setOrigin(0.5).setScrollFactor(0).setDepth(20003);
    helpBtn.on('pointerdown', () => this.toggleHelp());
    this.chipTooltip({ x0: 4, y0: 8, x1: 118, y1: 40 },
      { title: 'Gold', body: 'Mined from gold shafts and returned to your Keep. Pays for most buildings, units and upgrades.' });
    this.chipTooltip({ x0: 122, y0: 8, x1: 236, y1: 40 },
      { title: 'Wood', body: 'Chopped from trees and returned to your Keep. Used heavily by Ash Pact halls, Archers and Catapults.' });
    this.chipTooltip({ x0: 240, y0: 8, x1: 356, y1: 40 },
      { title: 'Moonstone', body: 'Generated only at night by Keeps (twice as fast for Coven) and Moon Distilleries. Pays for Warden Oath, Coven night units and rituals.' });
    this.chipTooltip({ x0: 956, y0: 8, x1: 1084, y1: 40 },
      { title: 'Day / Night', body: 'Night cuts vision by 45% for most units. NightShades keep full sight and hit harder after dusk.' });
    helpBtn.on('pointerover', () => this.tooltip?.show({
      title: 'Field manual (H)', body: 'Controls, night rules and veterancy at a glance.'
    }, { x: 1250, y: 9 }));
    helpBtn.on('pointerout', () => this.tooltip?.hide());

    // --- bottom panel: one carved slab holds selection + command grid ---
    woodBar(this, VIEW_W / 2, VIEW_H - HUD_BOTTOM / 2, VIEW_W, HUD_BOTTOM, 20001, 'top');
    framePanel(this, 290, 636, 556, 152, 20002);
    this.hintText = this.add.text(24, 568, 'Select a unit or building to give orders', {
      fontFamily: BODY_FONT, fontSize: '12px', color: UI_COLOR.dim, wordWrap: { width: 528 }
    }).setOrigin(0, 0).setScrollFactor(0).setDepth(20002);

    // --- selection panel: portrait, rank pips, structured info column ---
    this.add.image(56, 636, 'ui_portrait').setScrollFactor(0).setDepth(20002);
    this.selPortrait = this.add.image(56, 636, 'icon_gold')
      .setScrollFactor(0).setDepth(20003).setVisible(false);
    for (let i = 0; i < 3; i++) {
      this.selPips.push(this.add.image(44 + i * 12, 684, 'icon_rank')
        .setScrollFactor(0).setDepth(20004).setVisible(false));
    }
    this.selName = this.add.text(100, 572, '', {
      fontFamily: BODY_FONT, fontSize: '15px', fontStyle: 'bold', color: UI_COLOR.text
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(20003);
    this.selSub = this.add.text(100, 588, '', {
      fontFamily: BODY_FONT, fontSize: '11px', color: UI_COLOR.dim
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(20003);
    this.selHpBg = this.add.rectangle(328, 600, 456, 8, PAL.uiPanelDeep)
      .setScrollFactor(0).setDepth(20003).setStrokeStyle(1, PAL.uiGoldDim);
    this.selHpFill = this.add.rectangle(100, 600, 456, 8, PAL.good)
      .setOrigin(0, 0.5).setScrollFactor(0).setDepth(20004);
    this.selHpText = this.add.text(556, 614, '', {
      fontFamily: BODY_FONT, fontSize: '11px', color: UI_COLOR.body
    }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(20003);
    this.selStatus = this.add.text(100, 614, '', {
      fontFamily: BODY_FONT, fontSize: '11px', color: UI_COLOR.dim
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(20003);
    // fact grid: two columns of label/value pairs on a 16px rhythm
    const factPos = [[100, 168], [328, 396]] as const;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        const [lx, vx] = factPos[col];
        this.selFactL.push(this.add.text(lx, 630 + row * 14, '', {
          fontFamily: BODY_FONT, fontSize: '11px', color: UI_COLOR.dim
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(20003));
        this.selFactV.push(this.add.text(vx, 630 + row * 14, '', {
          fontFamily: BODY_FONT, fontSize: '11px', color: UI_COLOR.text
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(20003));
      }
    }
    this.selNote = this.add.text(100, 670, '', {
      fontFamily: BODY_FONT, fontSize: '11px', color: UI_COLOR.body,
      wordWrap: { width: 456 }, maxLines: 2
    }).setOrigin(0, 0).setScrollFactor(0).setDepth(20003);
    for (let i = 0; i < 5; i++) {
      this.selQueuePips.push(this.add.rectangle(104 + i * 12, 699, 8, 8, PAL.uiGoldDim)
        .setScrollFactor(0).setDepth(20004).setVisible(false));
    }
    this.selQueueBar = this.add.rectangle(170, 699, 120, 6, PAL.moon.light)
      .setOrigin(0, 0.5).setScrollFactor(0).setDepth(20004).setVisible(false);
    this.selTail = this.add.text(300, 699, '', {
      fontFamily: BODY_FONT, fontSize: '11px', color: UI_COLOR.gold
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(20003);

    // --- minimap in its carved frame ---
    if (this.textures.exists('minimap')) this.textures.remove('minimap');
    this.minimapTex = this.textures.createCanvas('minimap', MINIMAP_SIZE, MINIMAP_SIZE)!;
    this.minimapImg = this.add.image(1108, 556, 'minimap')
      .setOrigin(0, 0).setScrollFactor(0).setDepth(20003).setInteractive();
    this.add.nineslice(1188, 636, 'ui_minimap_frame', undefined, 168, 168, 8, 8, 8, 8)
      .setScrollFactor(0).setDepth(20004);
    for (const [sx, sy] of [[1112, 560], [1264, 560], [1112, 712], [1264, 712]] as const) {
      this.add.rectangle(sx, sy, 6, 6, PAL.uiGold).setScrollFactor(0).setDepth(20005);
      this.add.rectangle(sx - 1, sy - 1, 2, 2, PAL.gold.light).setScrollFactor(0).setDepth(20005);
    }
    this.minimapImg.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.minimapJump(pointer));
    this.minimapImg.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown) this.minimapJump(pointer);
    });
  }

  /** invisible hover zone over a top-bar chip rect */
  private chipTooltip(rect: { x0: number; y0: number; x1: number; y1: number },
    spec: TooltipSpec): void {
    const zone = this.add.rectangle((rect.x0 + rect.x1) / 2, (rect.y0 + rect.y1) / 2,
      rect.x1 - rect.x0, rect.y1 - rect.y0, 0, 0)
      .setScrollFactor(0).setDepth(20006).setInteractive();
    zone.on('pointerover', () => this.tooltip?.show(spec, {
      x: (rect.x0 + rect.x1) / 2, y: rect.y0
    }));
    zone.on('pointerout', () => this.tooltip?.hide());
  }

  private minimapJump(pointer: Phaser.Input.Pointer): void {
    const mm = HUD_LAYOUT.minimap;
    const lx = pointer.x - mm.x0;
    const ly = pointer.y - mm.y0;
    if (lx < 0 || ly < 0 || lx > MINIMAP_SIZE || ly > MINIMAP_SIZE) return;
    const clamped = this.clampCameraCenter(
      (lx / MINIMAP_SIZE) * WORLD_W,
      (ly / MINIMAP_SIZE) * WORLD_H,
      this.zoomLevel
    );
    this.cam.scrollX = clamped.cx - VIEW_W / 2;
    this.cam.scrollY = clamped.cy - VIEW_H / 2;
  }

  private updateHUD(dt: number): void {
    this.goldText.setText(`${Math.floor(this.world.gold[Team.Player])}`);
    this.woodText.setText(`${Math.floor(this.world.wood[Team.Player])}`);
    this.moonText.setText(`${Math.floor(this.world.moon[Team.Player])}`);

    const dn = this.world.dayNight;
    this.phaseIcon.setTexture(dn.isNight ? 'icon_moon' : 'icon_sun');
    this.phaseText.setText(dn.isNight ? `NIGHT ${Math.ceil(dn.timeLeft)}s` : `DAY ${Math.ceil(dn.timeLeft)}s`);
    this.phaseText.setColor(dn.isNight ? UI_COLOR.moon : UI_COLOR.gold);
    this.phaseBar.setScale(Math.max(0.001, dn.phaseProgress), 1);

    this.refreshSelectionInfo();
    this.refreshCommandCard();

    this.minimapTimer -= dt;
    if (this.minimapTimer <= 0) {
      this.minimapTimer = 0.4;
      this.drawMinimap();
    }
  }

  /** strings currently shown in the selection block, for eval audits */
  selectionLines(): string[] {
    const out: string[] = [];
    const push = (t?: Phaser.GameObjects.Text): void => {
      if (t && t.visible && t.text) out.push(t.text);
    };
    push(this.selName); push(this.selSub); push(this.selHpText); push(this.selStatus);
    for (let i = 0; i < this.selFactL.length; i++) {
      if (this.selFactL[i].visible && this.selFactL[i].text) {
        out.push(`${this.selFactL[i].text} ${this.selFactV[i].text}`);
      }
    }
    push(this.selNote); push(this.selTail);
    return out;
  }

  private refreshSelectionInfo(): void {
    const sel = this.selected;
    const idSig = sel.map(e => e.id).join(',');
    if (idSig !== this.selSig) {
      this.selSig = idSig;
      this.tooltip?.hide();
    }
    if (!sel.length) {
      this.clearSelectionPanel();
      return;
    }
    const sig = this.panelSig(sel);
    if (sig === this.selPanelSig) return;
    this.selPanelSig = sig;

    const e = sel[0];
    this.selPortrait.setVisible(true);
    // Always display the base idle frame in the portrait (never a frozen walk frame)
    const baseKey = e.kind === 'building'
      ? `bld_${(e as Building).typeId}_${e.team}`
      : `unit_${(e as Unit).typeId}_${e.team}`;
    this.selPortrait.setTexture(baseKey);
    const texSize = Math.max(this.selPortrait.width, this.selPortrait.height);
    // Exact integer/half scale (1 for 32/64px, 0.5 for 96px keeps) prevents portrait mixels
    this.selPortrait.setScale(texSize > 64 ? 0.5 : 1);
    if (e.kind === 'building') this.fillBuildingPanel(e as Building, sel.length);
    else this.fillUnitPanel(e as Unit, sel.length);
  }

  private clearSelectionPanel(): void {
    this.selPanelSig = '';
    this.selPortrait.setVisible(false);
    for (const p of this.selPips) p.setVisible(false);
    for (const p of this.selQueuePips) p.setVisible(false);
    this.selQueueBar.setVisible(false);
    for (const o of [this.selName, this.selSub, this.selHpText, this.selStatus,
      this.selNote, this.selTail, ...this.selFactL, ...this.selFactV]) o.setText('');
    this.selHpFill.setVisible(false);
    this.selHpBg.setVisible(false);
  }

  private panelSig(sel: Entity[]): string {
    const e = sel[0];
    const parts: string[] = [
      String(sel.length), String(e.id), String(Math.ceil(e.hp)), e.kind,
      this.world.activeTeams().map(t => String(this.world.upgrades[t].size)).join(',')
    ];
    if (e.kind === 'building') {
      const b = e as Building;
      parts.push(b.underConstruction ? 'c' : 'f', String(b.buildersHere),
        b.research ? `${b.research.id}${Math.ceil(b.research.progress)}` : '',
        b.queue.join(','), `${b.queue[0] ?? ''}${Math.floor(this.trainFraction(b) * 48)}`,
        b.rally ? '1' : '0');
    } else {
      const u = e as Unit;
      parts.push(String(u.xp), u.harvestPhase, String(u.carry),
        u.buff && u.buff.until > this.world.time ? String(Math.ceil(u.buff.until)) : '',
        u.def.abilities.map(a => String(Math.ceil(u.abilityCooldowns[a] ?? 0))).join(','));
    }
    return parts.join('|');
  }

  private setFacts(facts: Fact[]): void {
    for (let i = 0; i < 6; i++) {
      const f = facts[i];
      const l = this.selFactL[i];
      const v = this.selFactV[i];
      l.setText(f ? f.label : '');
      v.setText(f ? f.value : '');
      l.setVisible(!!f);
      v.setVisible(!!f);
    }
  }

  private setHp(hp: number, max: number): void {
    this.selHpBg.setVisible(true);
    this.selHpFill.setVisible(true);
    const pct = Math.max(0, Math.min(1, hp / max));
    this.selHpFill.setScale(Math.max(0.001, pct), 1);
    this.selHpFill.setFillStyle(pct > 0.5 ? PAL.good : pct > 0.25 ? PAL.amber : PAL.warn);
    this.selHpText.setText(`HP ${Math.ceil(hp)}/${Math.round(max)}`);
  }

  private fillUnitPanel(u: Unit, count: number): void {
    const live = u.statsNow();
    const rank = u.rank();
    this.selName.setText(count > 1 ? `${count} ${u.def.name}s` : u.def.name);
    this.selSub.setText(`${u.def.role} · ${costLine(u.def.cost)} · ${u.def.trainTime}s`);
    this.setHp(u.hp, u.maxHp);
    const status: string[] = [];
    if (u.isWorker) {
      const resLabel = u.carryKind === 'wood' ? 'wood' : 'gold';
      status.push(u.harvestPhase === 'mining' ? (u.carryKind === 'wood' ? 'Chopping wood' : 'Mining gold')
        : u.harvestPhase === 'toDrop' ? 'Hauling to Keep'
        : u.harvestPhase === 'toMine' ? `Heading to ${resLabel}` : 'Idle');
      if (u.carry) status.push(u.carryKind === 'wood' ? `Carrying ${u.carry} wood` : `Carrying ${u.carry}g`);
    }
    if (u.buff && u.buff.until > this.world.time) {
      const buffAb = u.def.abilities.map(a => abilityDef(a)).find(a => a.buff);
      status.push(`${buffAb ? buffAb.name : 'Buff'} active`);
    }
    this.selStatus.setText(status.join(' · '));
    this.setFacts(unitFacts(u.def, live));
    this.selNote.setText(`${u.def.blurb} ${u.def.notes}`);
    const tail: string[] = [];
    if (rank) tail.push(`${rank.name} — ${u.xp} xp`);
    for (const a of u.def.abilities) {
      const cd = u.abilityCooldowns[a] ?? 0;
      const ab = abilityDef(a);
      const when = cd > 0 ? `${Math.ceil(cd)}s` : 'ready';
      tail.push(ab.auto ? `${ab.name}: auto · ${when}` : `${ab.name}: ${when}`);
    }
    this.selTail.setX(100);
    this.selTail.setText(tail.join(' · '));
    this.fitText(this.selTail, HUD_LAYOUT.selPanel.x1 - 12 - this.selTail.x);
    for (let i = 0; i < 3; i++) this.selPips[i].setVisible(rank !== null && i < rank.rank);
    for (const p of this.selQueuePips) p.setVisible(false);
    this.selQueueBar.setVisible(false);
  }

  private fillBuildingPanel(b: Building, _count: number): void {
    void _count;
    this.selName.setText(b.def.name + (b.underConstruction ? ' (rising…)' : ''));
    this.selSub.setText(`${b.def.role} · ${b.def.size}×${b.def.size} · sight ${b.def.sight}`);
    this.setHp(b.hp, b.maxHp);
    if (b.underConstruction) {
      this.selStatus.setText(b.buildersHere > 0
        ? `Workers on site: ${b.buildersHere}` : 'Needs workers on site!');
    } else if (b.queue.length > 0) {
      const head = unitDef(b.queue[0]);
      const extra = b.queue.length > 1 ? ` · +${b.queue.length - 1} queued` : '';
      this.selStatus.setText(
        `Training ${head.name} — ${Math.floor(b.trainProgress)}/${head.trainTime}s${extra}`);
    } else if (b.research) {
      const name = b.research.id === '__tier' ? 'tier upgrade' : upgradeDef(b.research.id).name;
      this.selStatus.setText(`Researching ${name} ${Math.ceil(b.research.progress)}/${b.research.time}s`);
    } else {
      this.selStatus.setText('');
    }
    this.setFacts(buildingFacts(b.def));
    // one source for the note: the same footer the tooltip card prints
    this.selNote.setText(buildingCard(b.def).footer ?? b.def.notes);
    // queue pips + training progress bar
    for (let i = 0; i < 5; i++) {
      this.selQueuePips[i].setVisible(i < b.queue.length);
      this.selQueuePips[i].setFillStyle(i < b.queue.length ? PAL.uiGold : PAL.uiGoldDim);
    }
    this.selQueueBar.setVisible(b.queue.length > 0);
    if (b.queue.length) {
      this.selQueueBar.setScale(Math.max(0.001, this.trainFraction(b)), 1);
    }
    const tail: string[] = [];
    if (b.rally) tail.push('Rally set');
    const techs = this.world.upgradesFor(b.team)
      .filter(up => b.def.researches.includes(up.id)).map(up => up.name);
    if (techs.length) tail.push(`Techs: ${techs.join(', ')}`);
    if (b.research) tail.push(`${Math.ceil(b.research.progress)}/${b.research.time}s`);
    this.selTail.setX(300);
    this.selTail.setText(tail.join(' · '));
    this.fitText(this.selTail, HUD_LAYOUT.selPanel.x1 - 12 - this.selTail.x);
    for (const p of this.selPips) p.setVisible(false);
  }

  private refreshCommandCard(): void {
    const sel = this.selected;
    const building = sel.find(e => e.kind === 'building') as Building | undefined;
    const parts: string[] = sel.map(e => `${e.kind}${e.id}`);
    if (building) {
      parts.push(`b${building.typeId}`, `q${building.queue.length}`,
        building.underConstruction ? 'c' : 'f',
        building.research ? `r${building.research.id}${Math.ceil(building.research.progress)}` : '');
    }
    for (const u of this.selectedUnits()) {
      for (const a of u.def.abilities) {
        parts.push(`a${u.id}${a}${Math.ceil(Math.max(0, u.abilityCooldowns[a] ?? 0))}`);
      }
    }
    parts.push(this.world.dayNight.isNight ? 'N' : 'D');
    // affordability, requirements and hero ownership: the card must rebuild
    // the moment any of these change, not only when the selection does
    parts.push(String(Math.floor(this.world.gold[Team.Player])),
      String(Math.floor(this.world.wood[Team.Player])),
      String(Math.floor(this.world.moon[Team.Player])),
      this.world.buildingsOf(Team.Player)
        .map(b => `${b.typeId}${b.underConstruction ? '*' : ''}`).sort().join(','),
      this.world.activeTeams().map(t => [...this.world.upgrades[t]].sort().join(',')).join('/'),
      String(this.world.countTag(Team.Player, 'hero')));
    const sig = parts.join('|');
    if (sig === this.cmdSig) return;
    this.cmdSig = sig;
    const selKey = sel.map(e => `${e.kind}${e.id}`).join(',');
    if (selKey !== this.lastCmdSelKey) {
      this.lastCmdSelKey = selKey;
      this.cmdPage = 0;
      this.hoveredCmdIdx = null;
      this.tooltip?.hide();
    }

    for (const o of this.cmdButtons) o.destroy();
    this.cmdButtons = [];

    interface Cell {
      icon: string; label: string; cost: string; dim: boolean;
      run: () => void; spec: TooltipSpec;
    }
    const cells: Cell[] = [];
    const gold = this.world.gold[Team.Player];
    const wood = this.world.wood[Team.Player];
    const moon = this.world.moon[Team.Player];

    if (building) {
      for (const t of building.def.trains) {
        const def = unitDef(t);
        const nightLocked = def.nightOnly && !this.world.dayNight.isNight;
        const missing = def.requires?.find(r => !this.world.requirementMet(building.team, r));
        const affordable = this.world.canAfford(Team.Player, def.cost);
        const cost = nightLocked ? 'Night only' : missing
          ? `Needs ${cellName(missing)}` : costLine(def.cost);
        const heroOwned = def.tags.includes('hero') &&
          this.world.countTag(Team.Player, 'hero') > 0;
        const card = unitCard(def);
        cells.push({
          icon: `unit_${t}_0`, label: cellLabel(def), cost,
          dim: nightLocked || !!missing || !affordable || building.underConstruction || heroOwned,
          run: () => this.tryTrain(building, t),
          spec: {
            title: card.title, subtitle: card.subtitle, body: card.body,
            facts: card.facts.map(f => [f.label, f.value] as [string, string]),
            footer: card.footer,
            warning: nightLocked ? 'Night only — appears after dusk'
              : missing ? `Needs ${this.world.requirementName(missing)}`
              : building.queue.length >= QUEUE_LIMIT ? 'Queue full'
              : building.underConstruction ? 'Still rising'
              : heroOwned ? 'Hero already recruited'
              : moon < def.cost.moon ? 'Not enough moonstone'
              : wood < def.cost.wood ? 'Not enough wood'
              : gold < def.cost.gold ? 'Not enough gold' : undefined
          }
        });
      }
      for (const r of building.def.researches) {
        if (this.world.hasUpgrade(building.team, r)) continue;
        const def = upgradeDef(r);
        const missing = def.requires.find(q => !this.world.requirementMet(building.team, q));
        const affordable = this.world.canAfford(Team.Player, def.cost);
        const ucard = upgradeCard(def);
        cells.push({
          icon: `icon_${r}`, label: cellLabel(def),
          cost: missing ? `Needs ${cellName(missing)}`
            : building.research ? 'Researching'
            : costLine(def.cost),
          dim: !!missing || !affordable || !!building.research || building.underConstruction,
          run: () => this.tryResearch(building, r),
          spec: {
            title: ucard.title, subtitle: ucard.subtitle, body: ucard.body,
            facts: ucard.facts.map(f => [f.label, f.value] as [string, string]),
            footer: ucard.footer,
            warning: missing ? `Needs ${this.world.requirementName(missing)}`
              : building.research ? 'Researching'
              : building.underConstruction ? 'Still rising'
              : moon < def.cost.moon ? 'Not enough moonstone'
              : wood < def.cost.wood ? 'Not enough wood'
              : gold < def.cost.gold ? 'Not enough gold' : undefined
          }
        });
      }
      const tier = building.def.upgradesTo;
      if (tier) {
        const affordable = this.world.canAfford(Team.Player, tier.cost);
        const tcard = buildingCard(buildingDef(tier.to));
        cells.push({
          icon: `cmd_${tier.to}`, label: 'Upgrade',
          cost: costLine(tier.cost),
          dim: !affordable || !!building.research || building.underConstruction,
          run: () => this.tryResearch(building, '__tier'),
          spec: {
            title: tcard.title, subtitle: tcard.subtitle, body: tcard.body,
            facts: tcard.facts.map(f => [f.label, f.value] as [string, string]),
            footer: `${costLine(tier.cost)} · ${tier.time}s`,
            warning: building.research ? 'Researching'
              : building.underConstruction ? 'Still rising'
              : (this.world.missingResource(Team.Player, tier.cost) ?? undefined)
          }
        });
      }
      cells.push({
        icon: 'cmd_rally', label: 'Rally', cost: '', dim: false, run: () => this.startRally(),
        spec: { title: 'Rally', body: 'Click ground beside the hall: new units march there.' }
      });
    } else if (sel.length) {
      // one cell per ability id, not per selected owner
      const abilityIds = new Set<string>();
      for (const u of this.selectedUnits()) {
        for (const a of u.def.abilities) abilityIds.add(a);
      }
      for (const a of abilityIds) {
        const caster = this.selectedUnitForAbility(a);
        const def = abilityDef(a);
        const cd = caster?.abilityCooldowns[a] ?? 0;
        const acard = abilityCard(def);
        cells.push({
          icon: `icon_${a}`, label: def.name,
          cost: cd > 0 ? `${Math.ceil(cd)}s` : 'ready',
          dim: cd > 0, run: () => this.startAbility(a),
          spec: {
            title: acard.title, body: acard.body,
            facts: acard.facts.map(f => [f.label, f.value] as [string, string]),
            warning: cd > 0 ? `Recharging: ${Math.ceil(cd)}s` : undefined
          }
        });
      }
      const units = this.selectedUnits();
      if (units.some(u => u.isWorker)) {
        for (const bid of buildingIds()) {
          const bd = buildingDef(bid);
          if (bd.faction !== 'both' && bd.faction !== this.world.factionOf(0)) continue;
          if (!bd.raisedBy.includes('worker')) continue;
          if (this.world.rules.buildings && !this.world.rules.buildings.includes(bid)) continue;
          const affordable = this.world.canAfford(Team.Player, bd.cost);
          const bcard = buildingCard(bd);
          cells.push({
            icon: `cmd_${bid}`, label: cellLabel(bd), cost: costLine(bd.cost),
            dim: !affordable, run: () => this.startPlacement(bid),
            spec: {
              title: bcard.title, subtitle: bcard.subtitle, body: bcard.body,
              facts: bcard.facts.map(f => [f.label, f.value] as [string, string]),
              footer: bcard.footer,
              warning: this.world.missingResource(Team.Player, bd.cost) ?? undefined
            }
          });
        }
      }
      if (units.some(u => !u.isWorker)) {
        cells.push({
          icon: 'icon_attackmove', label: 'Atk-Move', cost: '', dim: false,
          run: () => this.startAttackMove(),
          spec: { title: 'Attack-Move', body: 'Click a destination; units engage enemies along the way.' }
        });
      }
      cells.push({
        icon: 'icon_stop', label: 'Stop', cost: '', dim: false,
        run: () => this.world.commandStop(units),
        spec: { title: 'Stop', body: 'Halt every order on the selected units.' }
      });
    }

    // paginate when the roster outgrows the 8x2 grid; the indicator cycles pages
    const PER_PAGE = 16;
    const pages = Math.max(1, Math.ceil(cells.length / PER_PAGE));
    if (this.cmdPage >= pages) this.cmdPage = 0;
    const slice = cells.slice(this.cmdPage * PER_PAGE, (this.cmdPage + 1) * PER_PAGE);
    slice.forEach((cell, i) => {
      const col = i % 8;
      const row = Math.floor(i / 8);
      this.makeButton(cellX(col), cellY(row), cell.icon, cell.label, cell.cost, cell.run, cell.dim, cell.spec, i);
    });
    if (this.hoveredCmdIdx !== null) {
      const hovered = slice[this.hoveredCmdIdx];
      if (hovered?.spec && this.tooltip?.state().visible) {
        const col = this.hoveredCmdIdx % 8;
        const row = Math.floor(this.hoveredCmdIdx / 8);
        this.tooltip.show(hovered.spec, { x: cellX(col), y: cellY(row) - CELL_H / 2 });
      } else {
        this.hoveredCmdIdx = null;
        this.tooltip?.hide();
      }
    }
    if (pages > 1) {
      const pc = HUD_LAYOUT.pageCtl;
      const rect = woodButton(this, (pc.x0 + pc.x1) / 2, (pc.y0 + pc.y1) / 2,
        pc.x1 - pc.x0, pc.y1 - pc.y0, 20002);
      const txt = this.add.text((pc.x0 + pc.x1) / 2, (pc.y0 + pc.y1) / 2,
        `${this.cmdPage + 1}/${pages}`, {
        fontFamily: BODY_FONT, fontSize: '11px', color: UI_COLOR.text
      }).setOrigin(0.5).setScrollFactor(0).setDepth(20003);
      rect.on('pointerdown', () => {
        this.cmdPage = (this.cmdPage + 1) % pages;
        this.cmdSig = '';
      });
      this.cmdButtons.push(rect, txt);
      this.routeHud([rect, txt]);
    }
  }

  private makeButton(
    cx: number, cy: number, iconKey: string, label: string, cost: string,
    cb: () => void, dim = false, spec?: TooltipSpec, idx?: number
  ): void {
    const slot = this.add.image(cx, cy, dim ? 'ui_slot_dim' : 'ui_slot')
      .setScrollFactor(0).setDepth(20002).setInteractive();
    slot.on('pointerover', () => {
      if (!dim) slot.setTexture('ui_slot_hover');
      this.hoveredCmdIdx = idx ?? null;
      if (spec) this.tooltip?.show(spec, { x: cx, y: cy - CELL_H / 2 });
    });
    slot.on('pointerout', () => {
      slot.setTexture(dim ? 'ui_slot_dim' : 'ui_slot');
      if (this.hoveredCmdIdx === idx) this.hoveredCmdIdx = null;
      this.tooltip?.hide();
    });
    const icon = this.add.image(cx, cy - 15, iconKey).setScrollFactor(0).setDepth(20003);
    if (dim) icon.setAlpha(0.45);
    const texSize = Math.max(icon.width, icon.height);
    icon.setScale(Math.min(1, 24 / texSize));
    // +4/+18 (not +3/+17): measured 10px label is 12px tall, so cy+3 leaves a
    // 0px gap under the 24px icon; the acceptance needs >=1px between rows
    const labelT = this.add.text(cx, cy + 4, label, {
      fontFamily: BODY_FONT, fontSize: '10px', color: UI_COLOR.text
    }).setOrigin(0.5).setScrollFactor(0).setDepth(20003);
    // 9px: the widest cost strings ("Needs Forge", "Researching") only fit
    // the 52px slot field at this size
    const costT = this.add.text(cx, cy + 18, cost, {
      fontFamily: BODY_FONT, fontSize: '9px', color: dim ? UI_COLOR.muted : UI_COLOR.gold
    }).setOrigin(0.5).setScrollFactor(0).setDepth(20003);
    this.fitText(labelT, CELL_W - 4);
    this.fitText(costT, CELL_W - 4);
    slot.on('pointerdown', () => { this.tooltip?.hide(); sfx.resume(); cb(); });
    this.cmdButtons.push(slot, icon, labelT, costT);
    // Synchronously route new command-card items onto hudCam so swapping cards never flickers
    this.routeHud([slot, icon, labelT, costT]);
  }

  /** elide with an ellipsis so cell text can never overflow its slot */
  private fitText(t: Phaser.GameObjects.Text, max: number): void {
    let s = t.text;
    while (t.width > max && s.length > 2) {
      s = s.slice(0, -1);
      t.setText(s + '…');
    }
  }

  private drawMinimap(): void {
    const ctx = this.minimapTex.context;
    const s = MINIMAP_SIZE / MAP_W;
    const fog = this.world.fog;
    ctx.fillStyle = css(PAL.mapBg);
    ctx.fillRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        if (!fog.isExplored(x, y)) continue;
        ctx.fillStyle = MINIMAP_COLORS[this.world.map.at(x, y)];
        ctx.fillRect(x * s, y * s, s + 0.5, s + 0.5);
      }
    }
    for (const b of this.world.buildings) {
      if (!b.alive || !fog.isExplored(b.tileX, b.tileY)) continue;
      ctx.fillStyle = css(teamRamp(b.team).light);
      const bx = (b.tileX + b.def.size / 2) * s;
      const by = (b.tileY + b.def.size / 2) * s;
      const bw = Math.max(3, b.def.size * s);
      ctx.fillRect(bx - bw / 2, by - bw / 2, bw, bw);
    }
    for (const u of this.world.units) {
      if (!u.alive) continue;
      if (this.world.areEnemies(Team.Player, u.team) && !fog.isVisiblePixel(u.x, u.y)) continue;
      ctx.fillStyle = css(teamRamp(u.team).hi);
      ctx.fillRect((u.x / TILE) * s - 1, (u.y / TILE) * s - 1, 2.5, 2.5);
    }
    // Live camera viewport frame (scales with zoom!)
    const wv = this.cam.worldView;
    ctx.strokeStyle = 'rgba(240, 230, 210, 0.85)';
    ctx.lineWidth = 1;
    ctx.strokeRect((wv.x / WORLD_W) * MINIMAP_SIZE, (wv.y / WORLD_H) * MINIMAP_SIZE,
      (wv.width / WORLD_W) * MINIMAP_SIZE, (wv.height / WORLD_H) * MINIMAP_SIZE);
    this.minimapTex.refresh();
  }

  /** Lightweight living embers, forge smoke and moonstone motes over completed buildings. */
  private updateAmbientFx(dt: number): void {
    this.ambientTimer -= dt;
    if (this.ambientTimer > 0) return;
    this.ambientTimer = 0.28;
    const fog = this.world.fog;
    for (const b of this.world.buildings) {
      if (!b.alive || b.underConstruction) continue;
      if (this.world.areEnemies(Team.Player, b.team) && !fog.isVisiblePixel(b.x, b.y)) continue;
      let col: number | null = null;
      let ox = 0, oy = -b.def.size * 10;
      let rise = 18;
      if (b.typeId === 'forge') { col = PAL.ember.light; ox = 16; oy = -26; rise = 26; }
      else if (b.typeId === 'sanctum') { col = PAL.ember.hi; ox = 0; oy = -22; rise = 20; }
      else if (b.typeId === 'distillery') { col = PAL.moon.light; ox = -18; oy = -24; rise = 24; }
      else if (b.typeId === 'moonshrine' || b.typeId === 'moonwell') { col = PAL.moon.hi; oy = -10; rise = 18; }
      else if (b.typeId === 'covenkeep' && this.world.dayNight.isNight) { col = PAL.moon.base; oy = -34; rise = 20; }
      else if (b.typeId === 'keep') { col = PAL.ember.base; ox = (Math.random() < 0.5 ? -16 : 16); oy = 18; rise = 14; }
      if (col === null) continue;
      const mote = this.add.rectangle(
        b.x + ox + (Math.random() - 0.5) * 10,
        b.y + oy,
        3, 3, col, 0.85
      ).setDepth(b.y + 40);
      this.hudCam.ignore(mote);
      this.tweens.add({
        targets: mote,
        y: mote.y - rise,
        x: mote.x + (Math.random() - 0.5) * 8,
        alpha: 0,
        duration: 900,
        onComplete: () => mote.destroy()
      });
    }
  }

  // ==========================================================
  // Messages, help, game over
  // ==========================================================
  showToast(msg: string): void {
    if (this.toast) { this.toast.destroy(); this.toast = undefined; }
    if (this.toastTimer) { this.toastTimer.remove(); this.toastTimer = undefined; }
    // parchment note: ink text on a parchment strip with brass edge
    const baseDepth = this.paused ? 30005 : 20005;
    const t = this.add.text(0, 0, msg, {
      fontFamily: BODY_FONT, fontSize: '14px', color: UI_COLOR.ink
    }).setOrigin(0.5).setScrollFactor(0).setDepth(baseDepth + 1);
    const bg = this.add.rectangle(0, 0, t.width + 28, t.height + 14, PAL.uiParchment)
      .setStrokeStyle(1, PAL.uiGoldDim).setScrollFactor(0).setDepth(baseDepth);
    const c = this.add.container(VIEW_W / 2, HUD_TOP + 34, [bg, t])
      .setScrollFactor(0).setDepth(baseDepth).setAlpha(0);
    this.toast = c;
    this.routeHud([c]);
    this.tweens.add({ targets: c, alpha: 1, duration: 180 });
    this.toastTimer = this.time.delayedCall(3400, () => {
      this.tweens.add({
        targets: c, alpha: 0, duration: 400,
        onComplete: () => { c.destroy(); if (this.toast === c) this.toast = undefined; }
      });
    });
  }

  private toggleHelp(force?: boolean): void {
    this.helpOpen = force ?? !this.helpOpen;
    if (this.helpOpen) { this.helpOpenedAt = this.time.now; this.tooltip?.hide(); }
    if (this.helpPanel) {
      for (const o of this.helpPanel) o.destroy();
      this.helpPanel = undefined;
    }
    if (!this.helpOpen) return;
    const objs: Phaser.GameObjects.GameObject[] = [];
    objs.push(...framePanel(this, VIEW_W / 2, VIEW_H / 2, 820, 660, 20006));
    objs.push(this.add.nineslice(VIEW_W / 2, VIEW_H / 2, 'ui_parchment', undefined,
      780, 600, 10, 10, 10, 10).setScrollFactor(0).setDepth(20007));
    const title = this.add.text(VIEW_W / 2, VIEW_H / 2 - 264, 'FIELD MANUAL', {
      fontFamily: DISPLAY_FONT, fontSize: '26px', fontStyle: 'bold', color: UI_COLOR.ink
    }).setOrigin(0.5).setScrollFactor(0).setDepth(20008);
    const rule = this.add.rectangle(VIEW_W / 2, VIEW_H / 2 - 236, 420, 2, PAL.uiGoldDim)
      .setScrollFactor(0).setDepth(20008);
    const body = this.add.text(VIEW_W / 2, VIEW_H / 2 - 224, [
      'LEFT-DRAG  select units        LEFT-CLICK  select one',
      'RIGHT-CLICK  move / attack / mine gold / chop wood',
      'WASD / arrows / edges / middle-drag  scroll camera',
      'Scroll wheel / + / - / 0  zoom        Minimap  jump camera',
      'P / SPACE  quick pause      ESC  pause menu / cancel      H  close',
      '',
      'BUILD:  select a Worker, then pick a building card.',
      '        Workers must stand beside the site to raise it.',
      'TRAIN:  select a production building to train units or set Rally.',
      '',
      'CASTERS:  Priests and Moonmenders auto-heal nearby wounded allies.',
      '        Use ability cards (Nova, Ember Lash, Night Shroud) in battle.',
      '',
      'NIGHT & MOONSTONE:  completed Keeps produce moonstone at night',
      '(2x faster for Coven). Moon Distilleries turn gold into moonstone.',
      'Moon Wells heal nearby Coven units at night.',
      'Night shrinks vision for most units — keep Watchtowers near workers.',
      '',
      'VETERANCY:  combat units earn XP from kills and gain bonus stats.',
      'WIN:  destroy all opposing buildings and units.'
    ].join('\n'), {
      fontFamily: BODY_FONT, fontSize: '14px', color: UI_COLOR.ink, lineSpacing: 7, align: 'center'
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(20008);
    objs.push(title, rule, body);
    this.helpPanel = objs;
    this.routeHud(objs);
  }

  // ==========================================================
  // Campaign mission support
  // ==========================================================
  /** roster for this match: explicit setup > saved setup > mission duel > default */
  private resolveSetup(data?: { save?: SaveGame; mission?: string; seed?: number; setup?: string }): MatchSetup {
    if (data?.setup) return matchSetup(data.setup);
    if (data?.save?.setup) return data.save.setup;
    if (this.mission) {
      const m = this.mission;
      const slots: MatchSetup['slots'] = [
        { team: 0, faction: m.rules.playerFaction ?? m.faction, controller: 'human' },
        {
          team: 1, faction: m.rules.ai.faction, controller: 'ai',
          difficulty: m.rules.ai.difficulty, behaviour: m.rules.ai.behaviour
        }
      ];
      for (const extra of m.rules.extraFactions ?? []) {
        slots.push({
          team: extra.team, faction: extra.faction, controller: 'ai',
          difficulty: extra.difficulty, behaviour: extra.behaviour
        });
      }
      return {
        id: slots.length > 2 ? `mission-${m.id}` : 'duel',
        name: m.title,
        slots,
        alliances: m.rules.alliances ?? []
      };
    }
    return matchSetup(DEFAULT_MATCH_SETUP);
  }

  /** Apply mission rules and, when not loading a save, its start state. */
  private setupMission(def: MissionDef, withSave: boolean): void {
    const w = this.world;
    w.rules = { buildings: def.rules.allowedBuildings ?? null, units: def.rules.allowedUnits ?? null };
    w.aiPassiveUntil = def.rules.ai.passiveUntil ?? 0;
    w.dayNight.t = def.rules.dayT ?? 0;
    if (withSave) return;
    for (const t of w.activeTeams()) {
      w.gold[t] = def.map.startGold;
      w.wood[t] = def.map.startWood ?? START_WOOD;
      w.moon[t] = def.map.startMoon;
    }
    for (const b of def.map.buildings) {
      new Building(w, b.id, b.team as Team, b.x, b.y, b.completed !== false);
    }
    for (const u of def.map.units) {
      w.createUnit(u.id, u.team as Team, (u.x + 0.5) * TILE, (u.y + 0.5) * TILE);
    }
    for (const t of w.activeTeams()) {
      w.keeps[t] = w.buildings.find(b => b.alive && b.team === t && b.def.isKeep) ?? null;
    }
    w.syncKeeps();
  }

  private missionHost(): MissionHost {
    return {
      onObjectiveDone: id => {
        const o = this.mission?.objectives.find(x => x.id === id);
        if (o && !o.optional) this.showToast(`Objective complete: ${o.text}`);
        this.refreshObjectivePanel();
      },
      onObjectiveRevealed: () => this.refreshObjectivePanel(),
      onNarrative: text => this.showToast(text),
      onHint: text => this.showToast(text),
      onComplete: () => this.showMissionOver(true, this.mission?.outro ?? 'The mission is complete.'),
      onFail: reason => this.showMissionOver(false, reason)
    };
  }

  /** Pre-mission briefing card; the match stays paused until BEGIN. */
  private showBriefing(def: MissionDef): void {
    this.tooltip?.hide();
    this.paused = true;
    this.briefingOpen = true;
    const objs: Phaser.GameObjects.GameObject[] = [];
    objs.push(this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, PAL.shade, 0.8)
      .setScrollFactor(0).setDepth(30000));
    objs.push(...framePanel(this, VIEW_W / 2, VIEW_H / 2, 640, 460, 30001));
    objs.push(this.add.text(VIEW_W / 2, VIEW_H / 2 - 190, `MISSION ${def.index}`, {
      fontFamily: BODY_FONT, fontSize: '14px', color: UI_COLOR.dim
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30002));
    objs.push(this.add.text(VIEW_W / 2, VIEW_H / 2 - 150, def.briefing.title, {
      fontFamily: DISPLAY_FONT, fontSize: '32px', fontStyle: 'bold', color: UI_COLOR.gold
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30002));
    if (def.briefing.speaker) {
      objs.push(this.add.text(VIEW_W / 2, VIEW_H / 2 - 112, def.briefing.speaker, {
        fontFamily: BODY_FONT, fontSize: '13px', fontStyle: 'italic', color: UI_COLOR.dim
      }).setOrigin(0.5).setScrollFactor(0).setDepth(30002));
    }
    objs.push(this.add.text(VIEW_W / 2, VIEW_H / 2 - 96, def.briefing.paragraphs.join('\n'), {
      fontFamily: BODY_FONT, fontSize: '15px', color: UI_COLOR.body, align: 'center',
      wordWrap: { width: 560 }, lineSpacing: 6
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(30002));
    const btn = woodButton(this, VIEW_W / 2, VIEW_H / 2 + 170, 240, 48, 30002);
    objs.push(btn);
    objs.push(this.add.text(VIEW_W / 2, VIEW_H / 2 + 170, 'BEGIN', {
      fontFamily: DISPLAY_FONT, fontSize: '18px', color: UI_COLOR.text
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30003));
    btn.on('pointerdown', () => {
      sfx.click();
      for (const o of objs) o.destroy();
      this.briefingOpen = false;
      this.paused = false;
    });
  }

  /** Context-adaptive end-of-mission overlay with campaign navigation. */
  private showMissionOver(win: boolean, body: string): void {
    if (this.missionOver || !this.mission) return;
    this.tooltip?.hide();
    this.missionOver = true;
    this.gameOverShown = true;
    if (win) markComplete(this.mission.id);
    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, PAL.shade, 0.8)
      .setScrollFactor(0).setDepth(30000).setInteractive();
    this.add.text(VIEW_W / 2, 220, win ? 'VICTORY' : 'DEFEAT', {
      fontFamily: DISPLAY_FONT, fontSize: '56px', fontStyle: 'bold',
      color: win ? UI_COLOR.gold : UI_COLOR.warn
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30001);
    this.add.text(VIEW_W / 2, 300, body, {
      fontFamily: BODY_FONT, fontSize: '16px', color: UI_COLOR.body, align: 'center',
      wordWrap: { width: 720 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30001);
    const nextId = win ? nextMissionId(this.mission.id) : null;
    const labels: string[] = [];
    const cbs: Array<() => void> = [];
    if (nextId) { labels.push('Next Mission'); cbs.push(() => this.scene.restart({ mission: nextId })); }
    labels.push(win ? 'Replay Mission' : 'Retry Mission');
    cbs.push(() => this.scene.restart({ mission: this.mission!.id }));
    labels.push('Mission Select');
    cbs.push(() => this.scene.start('MissionSelect'));
    const bw = 220;
    const startX = VIEW_W / 2 - ((labels.length - 1) * (bw + 30)) / 2;
    labels.forEach((label, i) => {
      const x = startX + i * (bw + 30);
      const btn = woodButton(this, x, 420, bw, 52, 30001);
      this.add.text(x, 420, label, {
        fontFamily: DISPLAY_FONT, fontSize: '16px', color: UI_COLOR.text
      }).setOrigin(0.5).setScrollFactor(0).setDepth(30002);
      btn.on('pointerdown', () => { sfx.click(); cbs[i](); });
    });
    this.syncCameras();
  }

  /** Objective tracker panel, top-left under the resource bar. */
  private buildObjectivePanel(): void {
    const x = 16;
    const y = HUD_TOP + 10;
    this.objBg = this.add.nineslice(x + 150, y + 60, 'ui_panel', undefined,
      300, 120, 10, 10, 10, 10).setScrollFactor(0).setDepth(20004);
    this.objText = this.add.text(x + 10, y + 8, '', {
      fontFamily: BODY_FONT, fontSize: '13px', color: UI_COLOR.text,
      wordWrap: { width: 280 }, lineSpacing: 3
    }).setScrollFactor(0).setDepth(20005);
  }

  private refreshObjectivePanel(): void {
    if (!this.objText || !this.objBg || !this.runner || !this.mission) return;
    const lines: string[] = [`OBJECTIVES — ${this.mission.title}`];
    for (const o of this.runner.visibleObjectives()) {
      if (this.runner.isDone(o.id)) {
        lines.push(`✓ ${o.text}`);
      } else {
        const p = Math.floor(Math.min(this.runner.progressOf(o), o.count ?? 1));
        const cnt = o.count && o.count > 1 ? ` (${p}/${o.count})` : '';
        lines.push(`▸ ${o.text}${cnt}`);
      }
    }
    const hint = this.runner.activeHint();
    if (hint) lines.push(`Hint: ${hint}`);
    const sig = lines.join('\n');
    if (sig === this.objSig) return;
    this.objSig = sig;
    this.objText.setText(sig);
    // Size background to actual wrapped height so lines never spill past the bottom border
    const h = Math.max(44, Math.ceil(this.objText.height) + 20);
    this.objBg.setSize(300, h);
    this.objBg.y = HUD_LAYOUT.objPanel.y0 + h / 2;
  }

  private checkGameOver(): void {
    if (this.world.winner === null || this.gameOverShown) return;
    if (this.mission) {
      // mission outcomes route through the runner/overlay helpers
      if (this.world.winner === Team.Player) {
        this.showMissionOver(true, this.mission.outro);
      } else {
        this.showMissionOver(false, 'Your settlement has fallen to the night.');
      }
      return;
    }
    this.gameOverShown = true;
    const win = this.world.winner === Team.Player;

    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, PAL.shade, 0.78)
      .setScrollFactor(0).setDepth(30000).setInteractive();
    this.add.text(VIEW_W / 2, 260, win ? 'VICTORY' : 'DEFEAT', {
      fontFamily: DISPLAY_FONT, fontSize: '64px', fontStyle: 'bold',
      color: win ? UI_COLOR.gold : UI_COLOR.warn
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30001);
    this.add.text(VIEW_W / 2, 330, win
      ? 'The Night Coven is broken. The dawn is yours.'
      : 'Your settlement has fallen to the night.', {
      fontFamily: BODY_FONT, fontSize: '16px', color: UI_COLOR.body
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30001);

    const btn = woodButton(this, VIEW_W / 2, 420, 240, 56, 30001);
    this.add.text(VIEW_W / 2, 420, 'Play Again', {
      fontFamily: DISPLAY_FONT, fontSize: '18px', color: UI_COLOR.text
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30002);
    btn.on('pointerdown', () => {
      sfx.click();
      // keep the roster (alliance 2v2 must not silently drop to duel)
      this.scene.restart({ setup: this.world.setup.id });
    });
    this.syncCameras();
  }

  // ==========================================================
  // WorldHost implementation
  // ==========================================================
  spark(x: number, y: number, tint = 0xffffff): void {
    const s = this.add.image(x, y, 'fx_spark').setTint(tint).setDepth(9500).setScale(0.8);
    this.tweens.add({
      targets: s, scale: 1.6, alpha: 0, duration: 180,
      onComplete: () => s.destroy()
    });
  }

  notifyAttack(): void {
    if (this.attackAlertTimer > 0) return;
    this.attackAlertTimer = 12;
    this.showToast('Your settlement is under attack!');
    sfx.hit();
  }
}