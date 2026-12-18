import * as Phaser from 'phaser';
import { VIEW_W, VIEW_H, SAVE_KEY } from '../config';
import { sfx } from '../utils/audio';

const FONT = 'monospace';

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create(): void {
    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, 0x0b0e14);

    // decorative starfield (two densities + a few bright stars)
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * VIEW_W;
      const y = Math.random() * VIEW_H;
      const bright = Math.random() > 0.85;
      this.add.rectangle(x, y, bright ? 2 : 1, bright ? 2 : 1,
        bright ? 0x8fa8cc : 0x2c3a52);
    }

    let hasSave = false;
    try { hasSave = !!localStorage.getItem(SAVE_KEY); } catch { /* no storage */ }

    // vertical layout shifts down when a Continue button is present
    const beginY = hasSave ? 240 : 258;
    const contY = 302;
    const cardY = hasSave ? 342 : 310;
    const stripY = hasSave ? 642 : 622;

    // --- title with drop shadow ---
    this.add.text(VIEW_W / 2 + 3, 113, 'EMBERFALL', {
      fontFamily: FONT, fontSize: '74px', fontStyle: 'bold', color: '#000000'
    }).setOrigin(0.5);
    this.add.text(VIEW_W / 2, 110, 'EMBERFALL', {
      fontFamily: FONT, fontSize: '74px', fontStyle: 'bold', color: '#ffd34d'
    }).setOrigin(0.5);
    this.add.text(VIEW_W / 2, 168, 'TWILIGHT ACCORD', {
      fontFamily: FONT, fontSize: '20px', color: '#9fb3d1'
    }).setOrigin(0.5);
    this.add.text(VIEW_W / 2, 196, 'an RTS where night is both danger and fortune', {
      fontFamily: FONT, fontSize: '14px', color: '#6d7f9c'
    }).setOrigin(0.5);

    // --- begin button ---
    const btn = this.add.rectangle(VIEW_W / 2, beginY, 320, 56, 0x1c2433)
      .setStrokeStyle(2, 0x3a4a63)
      .setInteractive();
    this.add.rectangle(VIEW_W / 2, beginY - 26, 316, 2, 0x4a5a75, 0.8);
    this.add.text(VIEW_W / 2, beginY, 'BEGIN THE SKIRMISH', {
      fontFamily: FONT, fontSize: '19px', color: '#ffffff'
    }).setOrigin(0.5);
    btn.on('pointerover', () => btn.setFillStyle(0x2a3a55));
    btn.on('pointerout', () => btn.setFillStyle(0x1c2433));
    btn.on('pointerdown', () => {
      sfx.resume();
      sfx.click();
      this.scene.start('Game');
    });

    // --- continue button (only when a save exists) ---
    if (hasSave) {
      const cb = this.add.rectangle(VIEW_W / 2, contY, 320, 44, 0x16202e)
        .setStrokeStyle(1, 0x3a4a63)
        .setInteractive();
      this.add.text(VIEW_W / 2, contY, 'CONTINUE SAVED SKIRMISH', {
        fontFamily: FONT, fontSize: '15px', color: '#9fd4ff'
      }).setOrigin(0.5);
      cb.on('pointerover', () => cb.setFillStyle(0x2a3a55));
      cb.on('pointerout', () => cb.setFillStyle(0x16202e));
      cb.on('pointerdown', () => {
        sfx.resume();
        sfx.click();
        let save: unknown = undefined;
        try { save = JSON.parse(localStorage.getItem(SAVE_KEY) ?? ''); } catch { save = undefined; }
        this.scene.start('Game', { save });
      });
    }

    // --- two info cards ---
    this.card(150, cardY, 470, 250, 'THE TWO HOUSES');
    this.add.image(196, cardY + 62, 'emblem_0').setScale(1.1);
    this.add.text(232, cardY + 40, 'ASH PACT  (you)', {
      fontFamily: FONT, fontSize: '15px', fontStyle: 'bold', color: '#9fd4ff'
    });
    this.add.text(232, cardY + 62, 'Steel and ember. Keeps burn\nbright by day and hold the line.', {
      fontFamily: FONT, fontSize: '12px', color: '#cfe3ff', lineSpacing: 4
    });
    this.add.image(196, cardY + 160, 'emblem_1').setScale(1.1);
    this.add.text(232, cardY + 138, 'NIGHT COVEN  (enemy)', {
      fontFamily: FONT, fontSize: '15px', fontStyle: 'bold', color: '#ffb0a4'
    });
    this.add.text(232, cardY + 160, 'Raiders of the dark. They strike\nwhen the torches go out.', {
      fontFamily: FONT, fontSize: '12px', color: '#cfe3ff', lineSpacing: 4
    });

    this.card(660, cardY, 470, 250, 'FIELD CONTROLS');
    const controls = [
      'LEFT-DRAG   select units',
      'RIGHT-CLICK move / attack / harvest',
      'WASD / arrows / edges / mid-drag   pan',
      'MINIMAP click or drag   jump camera',
      'P / SPACE   quick pause',
      'ESC   pause menu / cancel · H  manual'
    ];
    this.add.text(690, cardY + 42, controls.join('\n'), {
      fontFamily: FONT, fontSize: '13px', color: '#cfe3ff', lineSpacing: 10
    });

    // --- twist strip ---
    this.add.rectangle(VIEW_W / 2, stripY, 980, 118, 0x10141f, 0.9)
      .setStrokeStyle(1, 0x2a3a55);
    this.add.text(VIEW_W / 2, stripY - 34, 'WHEN NIGHT FALLS', {
      fontFamily: FONT, fontSize: '14px', fontStyle: 'bold', color: '#9fe8ff'
    }).setOrigin(0.5);
    this.add.text(VIEW_W / 2, stripY,
      'Your Keeps distill moonstone in the dark — recruit Nightshades (night only), fast shades that\n' +
      'see in the blackness and hit harder after dusk. But vision shrinks for everyone else…\n' +
      'Raze every Night Coven building to win.', {
      fontFamily: FONT, fontSize: '12px', color: '#9fb3d1', align: 'center', lineSpacing: 5
    }).setOrigin(0.5);
  }

  private card(x: number, y: number, w: number, h: number, title: string): void {
    this.add.rectangle(x + w / 2, y + h / 2, w, h, 0x10141f, 0.92)
      .setStrokeStyle(1, 0x2a3a55);
    this.add.rectangle(x + w / 2, y + 1, w - 4, 2, 0x3a4a63, 0.9);
    this.add.text(x + 24, y + 16, title, {
      fontFamily: FONT, fontSize: '15px', fontStyle: 'bold', color: '#ffd34d'
    });
    this.add.rectangle(x + w / 2, y + 40, w - 48, 1, 0x2a3a55);
  }
}