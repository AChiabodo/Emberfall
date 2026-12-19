// ============================================================
// Mission select: lists every defined mission, locks the ones
// whose unlock chain is unfinished, and previews the briefing.
// Anything shown as selectable is startable.
// ============================================================
import * as Phaser from 'phaser';
import { VIEW_W, VIEW_H } from '../config';
import { MISSIONS } from '../campaign';
import { loadCampaign, isUnlocked, type CampaignState } from '../campaign/state';
import type { MissionDef } from '../campaign/types';
import { sfx } from '../utils/audio';
import { DISPLAY_FONT, BODY_FONT, framePanel, woodButton } from '../art/ui';
import { PAL } from '../art/palette';

export class MissionSelectScene extends Phaser.Scene {
  private state!: CampaignState;
  private detailTitle!: Phaser.GameObjects.Text;
  private detailBody!: Phaser.GameObjects.Text;
  private emblem?: Phaser.GameObjects.Image;

  constructor() { super('MissionSelect'); }

  create(): void {
    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, 0x171310);
    for (let i = 0; i < 70; i++) {
      const x = (i * 137.5) % VIEW_W;
      const y = (i * 89.3) % VIEW_H;
      this.add.rectangle(x, y, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1,
        i % 9 === 0 ? 0x8a6b45 : 0x3a2c1c);
    }
    this.state = loadCampaign();

    this.add.text(VIEW_W / 2, 64, 'THE CAMPAIGN', {
      fontFamily: DISPLAY_FONT, fontSize: '44px', fontStyle: 'bold', color: '#f0c25a'
    }).setOrigin(0.5);
    this.add.text(VIEW_W / 2, 102, 'hold the hill, learn the night, break the Coven', {
      fontFamily: BODY_FONT, fontSize: '14px', color: '#bfae8f'
    }).setOrigin(0.5);
    if (this.state.corrupt) {
      this.add.text(VIEW_W / 2, 126, 'stored campaign progress was corrupt — a fresh campaign begins', {
        fontFamily: BODY_FONT, fontSize: '12px', fontStyle: 'italic', color: '#c4453a'
      }).setOrigin(0.5);
    }

    // mission rows on the left
    MISSIONS.forEach((m, i) => {
      const y = 190 + i * 130;
      const unlocked = isUnlocked(this.state, m.unlockedBy);
      const done = this.state.completed.includes(m.id);
      const btn = woodButton(this, 250, y + 45, 440, 90, 20001);
      const label = this.add.text(50, y + 16, `${m.index}.  ${m.title}`, {
        fontFamily: DISPLAY_FONT, fontSize: '20px', fontStyle: 'bold',
        color: unlocked ? '#f0e6d2' : '#7a6a52'
      }).setDepth(20002);
      const status = this.add.text(50, y + 48,
        done ? 'completed ✓' : unlocked ? 'ready — click to deploy' : `locked — finish mission ${MISSIONS.find(x => x.id === m.unlockedBy)?.index ?? '?'}`, {
        fontFamily: BODY_FONT, fontSize: '13px',
        color: done ? '#9acd5a' : unlocked ? '#b8f0f0' : '#7a6a52'
      }).setDepth(20002);
      if (!unlocked) { btn.setAlpha(0.55); label.setAlpha(0.7); status.setAlpha(0.8); }
      btn.on('pointerdown', () => {
        if (!unlocked) return;
        sfx.click();
        this.scene.start('Game', { mission: m.id });
      });
      btn.on('pointerover', () => this.preview(m));
    });

    // briefing preview on the right
    framePanel(this, 850, 385, 620, 470, 20001);
    this.detailTitle = this.add.text(560, 170, '', {
      fontFamily: DISPLAY_FONT, fontSize: '24px', fontStyle: 'bold', color: '#f0c25a'
    }).setDepth(20002);
    this.emblem = this.add.image(1120, 190, 'emblem_0').setScale(1.4).setDepth(20002);
    this.detailBody = this.add.text(560, 210, '', {
      fontFamily: BODY_FONT, fontSize: '13px', color: '#e8dcc0',
      wordWrap: { width: 580 }, lineSpacing: 5
    }).setDepth(20002);
    this.preview(MISSIONS[0]);

    const back = woodButton(this, VIEW_W / 2, 660, 260, 46, 20001);
    this.add.text(VIEW_W / 2, 660, 'BACK TO MENU', {
      fontFamily: DISPLAY_FONT, fontSize: '16px', color: '#f0e6d2'
    }).setOrigin(0.5).setDepth(20002);
    back.on('pointerdown', () => { sfx.click(); this.scene.start('Menu'); });
  }

  private preview(m: MissionDef): void {
    this.detailTitle.setText(`${m.index}. ${m.title}`);
    this.emblem?.setTexture(m.faction === 'ash' ? 'emblem_0' : 'emblem_1');
    const lines = m.briefing.paragraphs.map(p => `“${p}”`);
    lines.push('');
    lines.push('OBJECTIVES:');
    for (const o of m.objectives) {
      lines.push(`  ${o.optional ? '·' : '▸'} ${o.text}${o.hidden ? ' (revealed in play)' : ''}`);
    }
    this.detailBody.setText(lines.join('\n'));
  }
}