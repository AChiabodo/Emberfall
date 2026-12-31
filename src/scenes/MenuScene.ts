import * as Phaser from 'phaser';
import { VIEW_W, VIEW_H } from '../config';
import { readSave } from '../save';
import { readAIPrefs, cycleDifficulty, cycleBehaviour } from '../systems/aiPrefs';
import { AI_DIFFICULTIES, AI_BEHAVIOURS, MATCH_SETUPS, MATCH_SETUP_IDS, DEFAULT_MATCH_SETUP } from '../data';
import { sfx } from '../utils/audio';
import { DISPLAY_FONT, BODY_FONT, framePanel, woodButton } from '../art/ui';
import { PAL, UI_COLOR, css } from '../art/palette';

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create(): void {
    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, PAL.uiPanelDeep);

    // sparse ember stars keep the night mood without modern gloss
    for (let i = 0; i < 70; i++) {
      const x = (i * 137.5) % VIEW_W;
      const y = (i * 89.3) % VIEW_H;
      this.add.rectangle(x, y, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1,
        i % 9 === 0 ? 0x8a6b45 : 0x3a2c1c);
    }

    let hasSave = false;
    try { hasSave = readSave() !== null; } catch { /* no storage */ }

    // --- AI selectors: difficulty + style cycling chips, top-right ---
    let dId = readAIPrefs().difficulty;
    let bId = readAIPrefs().behaviour;
    let setupId = DEFAULT_MATCH_SETUP;
    const sTxt = this.add.text(VIEW_W - 440, 28, `MATCH: ${MATCH_SETUPS[setupId].name}`, {
      fontFamily: BODY_FONT, fontSize: '12px', fontStyle: 'bold', color: UI_COLOR.good
    }).setOrigin(0.5).setDepth(20002);
    const sB = woodButton(this, VIEW_W - 440, 28, 150, 30, 20001);
    sB.on('pointerdown', () => {
      sfx.resume(); sfx.click();
      setupId = MATCH_SETUP_IDS[(MATCH_SETUP_IDS.indexOf(setupId) + 1) % MATCH_SETUP_IDS.length];
      sTxt.setText(`MATCH: ${MATCH_SETUPS[setupId].name}`);
    });
    const dTxt = this.add.text(VIEW_W - 270, 28, `DIFFICULTY: ${AI_DIFFICULTIES[dId].name}`, {
      fontFamily: BODY_FONT, fontSize: '12px', fontStyle: 'bold', color: UI_COLOR.gold
    }).setOrigin(0.5).setDepth(20002);
    const dB = woodButton(this, VIEW_W - 270, 28, 150, 30, 20001);
    dB.on('pointerdown', () => {
      sfx.resume(); sfx.click();
      dId = cycleDifficulty();
      dTxt.setText(`DIFFICULTY: ${AI_DIFFICULTIES[dId].name}`);
    });
    const bTxt = this.add.text(VIEW_W - 100, 28, `STYLE: ${AI_BEHAVIOURS[bId].name}`, {
      fontFamily: BODY_FONT, fontSize: '12px', fontStyle: 'bold', color: UI_COLOR.moon
    }).setOrigin(0.5).setDepth(20002);
    const bB = woodButton(this, VIEW_W - 100, 28, 150, 30, 20001);
    bB.on('pointerdown', () => {
      sfx.resume(); sfx.click();
      bId = cycleBehaviour();
      bTxt.setText(`STYLE: ${AI_BEHAVIOURS[bId].name}`);
    });

    // vertical layout shifts down when a Continue button is present;
    // cards and strip keep a 12px gap in both states
    const beginY = hasSave ? 240 : 258;
    const contY = 302;
    const cardY = hasSave ? 326 : 310;
    const stripY = hasSave ? 640 : 622;

    // --- title: serif display face over carved shadow ---
    this.add.text(VIEW_W / 2 + 3, 113, 'EMBERFALL', {
      fontFamily: DISPLAY_FONT, fontSize: '74px', fontStyle: 'bold', color: css(PAL.outline)
    }).setOrigin(0.5);
    this.add.text(VIEW_W / 2, 110, 'EMBERFALL', {
      fontFamily: DISPLAY_FONT, fontSize: '74px', fontStyle: 'bold', color: UI_COLOR.gold
    }).setOrigin(0.5);
    this.add.text(VIEW_W / 2, 168, 'TWILIGHT ACCORD', {
      fontFamily: DISPLAY_FONT, fontSize: '22px', color: UI_COLOR.body
    }).setOrigin(0.5);
    this.add.text(VIEW_W / 2, 196, 'an RTS where night is both danger and fortune', {
      fontFamily: BODY_FONT, fontSize: '14px', color: UI_COLOR.dim
    }).setOrigin(0.5);
    this.add.rectangle(VIEW_W / 2, 184, 420, 2, PAL.uiGoldDim);

    // --- begin + campaign buttons ---
    const btn = woodButton(this, VIEW_W / 2 - 170, beginY, 320, 56, 20001);
    this.add.text(VIEW_W / 2 - 170, beginY, 'BEGIN THE SKIRMISH', {
      fontFamily: DISPLAY_FONT, fontSize: '18px', color: UI_COLOR.text
    }).setOrigin(0.5).setDepth(20002);
    btn.on('pointerdown', () => {
      sfx.resume();
      sfx.click();
      this.scene.start('Game', { setup: setupId });
    });
    const cmb = woodButton(this, VIEW_W / 2 + 170, beginY, 320, 56, 20001);
    this.add.text(VIEW_W / 2 + 170, beginY, 'CAMPAIGN', {
      fontFamily: DISPLAY_FONT, fontSize: '18px', color: UI_COLOR.text
    }).setOrigin(0.5).setDepth(20002);
    cmb.on('pointerdown', () => {
      sfx.resume();
      sfx.click();
      this.scene.start('MissionSelect');
    });

    // --- continue button (only when a save exists) ---
    if (hasSave) {
      const cb = woodButton(this, VIEW_W / 2, contY, 320, 44, 20001);
      this.add.text(VIEW_W / 2, contY, 'CONTINUE SAVED GAME', {
        fontFamily: BODY_FONT, fontSize: '15px', color: UI_COLOR.moon
      }).setOrigin(0.5).setDepth(20002);
      cb.on('pointerdown', () => {
        sfx.resume();
        sfx.click();
        const save = readSave();
        this.scene.start('Game', save ? { save } : {});
      });
    }

    // --- two info cards ---
    this.card(150, cardY, 470, 230, 'THE TWO HOUSES');
    this.add.image(196, cardY + 58, 'emblem_0').setScale(1.2).setDepth(20002);
    this.add.text(232, cardY + 38, 'ASH PACT  (you)', {
      fontFamily: BODY_FONT, fontSize: '15px', fontStyle: 'bold', color: css(PAL.team0.hi)
    }).setDepth(20002);
    this.add.text(232, cardY + 58, 'Steel and ember. Keeps burn\nbright by day and hold the line.', {
      fontFamily: BODY_FONT, fontSize: '12px', color: UI_COLOR.body, lineSpacing: 4
    }).setDepth(20002);
    this.add.image(196, cardY + 152, 'emblem_1').setScale(1.2).setDepth(20002);
    this.add.text(232, cardY + 130, 'NIGHT COVEN  (enemy)', {
      fontFamily: BODY_FONT, fontSize: '15px', fontStyle: 'bold', color: css(PAL.team1.hi)
    }).setDepth(20002);
    this.add.text(232, cardY + 152, 'Raiders of the dark. They strike\nwhen the torches go out.', {
      fontFamily: BODY_FONT, fontSize: '12px', color: UI_COLOR.body, lineSpacing: 4
    }).setDepth(20002);

    this.card(660, cardY, 470, 230, 'FIELD CONTROLS');
    // two aligned columns: a proportional font must not space-align keys
    const controls: Array<[string, string]> = [
      ['LEFT-DRAG', 'select units'],
      ['RIGHT-CLICK', 'move / attack / harvest'],
      ['WASD / arrows / edges', 'pan camera'],
      ['MIDDLE-DRAG', 'pan camera'],
      ['MINIMAP', 'click or drag to jump'],
      ['P / SPACE', 'quick pause'],
      ['ESC', 'pause menu / cancel modes'],
      ['H', 'field manual']
    ];
    controls.forEach(([key, desc], i) => {
      const y = cardY + 46 + i * 22;
      this.add.text(690, y, key, {
        fontFamily: DISPLAY_FONT, fontSize: '12px', fontStyle: 'bold', color: UI_COLOR.gold
      }).setDepth(20002);
      this.add.text(690 + 150, y, desc, {
        fontFamily: BODY_FONT, fontSize: '12px', color: UI_COLOR.body
      }).setDepth(20002);
    });

    // --- twist strip ---
    framePanel(this, VIEW_W / 2, stripY, 980, 118, 20001, true);
    this.add.text(VIEW_W / 2, stripY - 34, 'WHEN NIGHT FALLS', {
      fontFamily: DISPLAY_FONT, fontSize: '16px', fontStyle: 'bold', color: UI_COLOR.moon
    }).setOrigin(0.5).setDepth(20002);
    this.add.text(VIEW_W / 2, stripY,
      'Completed Keeps produce moonstone during the night — Ash Pact spends it on Warden Oath\n' +
      'while the Night Coven fuels NightShades, Dreadbrutes and night rituals. Vision shrinks\n' +
      'for everyone else after dusk. Destroy every enemy building and army to win.', {
      fontFamily: BODY_FONT, fontSize: '12px', color: UI_COLOR.body, align: 'center', lineSpacing: 5
    }).setOrigin(0.5).setDepth(20002);
  }

  private card(x: number, y: number, w: number, h: number, title: string): void {
    framePanel(this, x + w / 2, y + h / 2, w, h, 20001);
    this.add.text(x + 24, y + 16, title, {
      fontFamily: DISPLAY_FONT, fontSize: '17px', fontStyle: 'bold', color: UI_COLOR.gold
    }).setDepth(20002);
    this.add.rectangle(x + w / 2, y + 40, w - 48, 1, PAL.uiGoldDim).setDepth(20002);
  }
}