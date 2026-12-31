// ============================================================
// Mission select: lists every defined mission, locks the ones
// whose unlock chain is unfinished, and previews the briefing.
// Anything shown as selectable is startable.
// ============================================================
import * as Phaser from 'phaser';
import { VIEW_W, VIEW_H, MAX_TEAMS } from '../config';
import { factionDef } from '../data';
import { MISSIONS } from '../campaign';
import { loadCampaign, isUnlocked, type CampaignState } from '../campaign/state';
import type { MissionDef } from '../campaign/types';
import { sfx } from '../utils/audio';
import { DISPLAY_FONT, BODY_FONT, framePanel, woodButton } from '../art/ui';
import { PAL, UI_COLOR, css } from '../art/palette';

export class MissionSelectScene extends Phaser.Scene {
  private state!: CampaignState;
  private detailTitle!: Phaser.GameObjects.Text;
  private detailBody!: Phaser.GameObjects.Text;
  private emblem?: Phaser.GameObjects.Image;
  private lockHint?: Phaser.GameObjects.Text;

  constructor() { super('MissionSelect'); }

  create(): void {
    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, PAL.uiPanelDeep);
    for (let i = 0; i < 70; i++) {
      const x = (i * 137.5) % VIEW_W;
      const y = (i * 89.3) % VIEW_H;
      this.add.rectangle(x, y, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1,
        i % 9 === 0 ? 0x8a6b45 : 0x3a2c1c);
    }
    this.state = loadCampaign();

    this.add.text(VIEW_W / 2, 64, 'THE CAMPAIGN', {
      fontFamily: DISPLAY_FONT, fontSize: '44px', fontStyle: 'bold', color: UI_COLOR.gold
    }).setOrigin(0.5);
    this.add.text(VIEW_W / 2, 102, 'hold the hill, learn the night, break the Coven', {
      fontFamily: BODY_FONT, fontSize: '14px', color: UI_COLOR.dim
    }).setOrigin(0.5);
    if (this.state.corrupt) {
      this.add.text(VIEW_W / 2, 126, 'stored campaign progress was corrupt — a fresh campaign begins', {
        fontFamily: BODY_FONT, fontSize: '12px', fontStyle: 'italic', color: UI_COLOR.warn
      }).setOrigin(0.5);
    }

    this.lockHint = this.add.text(VIEW_W / 2, 142, '', {
      fontFamily: BODY_FONT, fontSize: '13px', fontStyle: 'italic', color: UI_COLOR.warn
    }).setOrigin(0.5).setDepth(20002).setVisible(false);

    // mission rows on the left — size dynamically so adding missions never overflows
    const listTop = 166;
    const listBottom = 618;
    const count = Math.max(1, MISSIONS.length);
    const step = Math.min(114, Math.floor((listBottom - listTop) / count));
    const cardH = Math.max(66, step - 14);
    MISSIONS.forEach((m, i) => {
      const y = listTop + i * step;
      const unlocked = isUnlocked(this.state, m.unlockedBy);
      const done = this.state.completed.includes(m.id);
      const btn = woodButton(this, 250, y + cardH / 2, 440, cardH, 20001);
      const house = factionDef(m.faction).name;
      const label = this.add.text(50, y + Math.round(cardH * 0.16), `${m.index}.  ${m.title}  ·  ${house}`, {
        fontFamily: DISPLAY_FONT, fontSize: cardH >= 80 ? '18px' : '16px', fontStyle: 'bold',
        color: unlocked ? UI_COLOR.text : UI_COLOR.muted
      }).setDepth(20002);
      const status = this.add.text(50, y + Math.round(cardH * 0.56),
        done ? 'completed ✓' : unlocked ? 'ready — click to deploy' : `locked — finish mission ${MISSIONS.find(x => x.id === m.unlockedBy)?.index ?? '?'}`, {
        fontFamily: BODY_FONT, fontSize: '12px',
        color: done ? UI_COLOR.good : unlocked ? UI_COLOR.moon : UI_COLOR.muted
      }).setDepth(20002);
      if (!unlocked) { btn.setAlpha(0.55); label.setAlpha(0.7); status.setAlpha(0.8); }
      btn.on('pointerdown', () => {
        if (!unlocked) {
          // locked rows answer clicks: flash the row and name the unlock
          this.tweens.add({ targets: status, alpha: 0.25, duration: 110, yoyo: true });
          const unlock = MISSIONS.find(x => x.id === m.unlockedBy);
          this.lockHint?.setText(
            `Finish mission ${unlock?.index ?? '?'} (${unlock?.title ?? '?'}) to unlock`)
            ?.setVisible(true);
          return;
        }
        sfx.click();
        this.scene.start('Game', { mission: m.id });
      });
      btn.on('pointerover', () => {
        this.lockHint?.setVisible(false);
        this.preview(m);
      });
    });

    // briefing preview on the right
    framePanel(this, 850, 385, 620, 470, 20001);
    this.detailTitle = this.add.text(560, 170, '', {
      fontFamily: DISPLAY_FONT, fontSize: '24px', fontStyle: 'bold', color: UI_COLOR.gold
    }).setDepth(20002);
    this.emblem = this.add.image(1120, 190, 'emblem_0').setScale(1.4).setDepth(20002);
    this.detailBody = this.add.text(560, 210, '', {
      fontFamily: BODY_FONT, fontSize: '13px', color: UI_COLOR.body,
      wordWrap: { width: 580 }, lineSpacing: 5
    }).setDepth(20002);
    this.preview(MISSIONS[0]);

    const back = woodButton(this, VIEW_W / 2, 660, 260, 46, 20001);
    this.add.text(VIEW_W / 2, 660, 'BACK TO MENU', {
      fontFamily: DISPLAY_FONT, fontSize: '16px', color: UI_COLOR.text
    }).setOrigin(0.5).setDepth(20002);
    back.on('pointerdown', () => { sfx.click(); this.scene.start('Menu'); });
  }

  private preview(m: MissionDef): void {
    const house = factionDef(m.faction);
    this.detailTitle.setText(`${m.index}. ${m.title} — ${house.name}`);
    this.emblem?.setTexture(`emblem_${house.team % MAX_TEAMS}`);
    const lines = m.briefing.paragraphs.map(p => `“${p}”`);
    lines.push('');
    lines.push('OBJECTIVES:');
    for (const o of m.objectives) {
      const label = o.hidden ? '??? (revealed in play)' : o.text;
      lines.push(`  ${o.optional ? '·' : '▸'} ${label}`);
    }
    this.detailBody.setText(lines.join('\n'));
  }
}