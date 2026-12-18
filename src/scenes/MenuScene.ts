import * as Phaser from 'phaser';
import { VIEW_W, VIEW_H } from '../config';
import { sfx } from '../utils/audio';

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create(): void {
    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, 0x0b0e14);

    // decorative stars
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * VIEW_W;
      const y = Math.random() * VIEW_H * 0.55;
      this.add.rectangle(x, y, 2, 2, 0x3a4a63);
    }

    this.add.image(VIEW_W / 2 - 260, VIEW_H / 2 + 90, 'bld_keep_0').setScale(1.3);
    this.add.image(VIEW_W / 2 + 260, VIEW_H / 2 + 90, 'bld_keep_1').setScale(1.3).setFlipX(true);
    this.add.image(VIEW_W / 2 - 180, VIEW_H / 2 + 130, 'unit_1_0');
    this.add.image(VIEW_W / 2 + 180, VIEW_H / 2 + 130, 'unit_1_1').setFlipX(true);

    this.add.text(VIEW_W / 2, 150, 'EMBERFALL', {
      fontFamily: 'monospace', fontSize: '76px', color: '#ffd34d', fontStyle: 'bold'
    }).setOrigin(0.5);

    this.add.text(VIEW_W / 2, 215, 'Twilight Accord — an RTS where night is both danger and fortune', {
      fontFamily: 'monospace', fontSize: '16px', color: '#9fb3d1'
    }).setOrigin(0.5);

    const btn = this.add.rectangle(VIEW_W / 2, 300, 300, 58, 0x1c2433)
      .setStrokeStyle(2, 0x3a4a63)
      .setInteractive();
    this.add.text(VIEW_W / 2, 300, 'Begin the Skirmish', {
      fontFamily: 'monospace', fontSize: '20px', color: '#ffffff'
    }).setOrigin(0.5);
    btn.on('pointerover', () => btn.setFillStyle(0x2a3a55));
    btn.on('pointerout', () => btn.setFillStyle(0x1c2433));
    btn.on('pointerdown', () => {
      sfx.resume();
      sfx.click();
      this.scene.start('Game');
    });

    const lines = [
      'You lead the Ash Pact (blue) against the Night Coven (red).',
      '',
      'Left-drag to select  ·  Right-click to move / attack / harvest gold',
      'WASD, arrows or screen edges scroll the camera  ·  ESC cancels  ·  H for help',
      '',
      'Select a Worker and build from the command card. Select buildings to train units.',
      '',
      'When night falls, your Keeps distill moonstone — recruit Nightshades (night only),',
      'fast shades that see in the dark and hit harder after dusk.',
      'But vision shrinks for everyone else... and the enemy raids under cover of night.',
      '',
      'Raze every Night Coven building to win.'
    ];
    this.add.text(VIEW_W / 2, 420, lines.join('\n'), {
      fontFamily: 'monospace', fontSize: '14px', color: '#cfe3ff', align: 'center', lineSpacing: 6
    }).setOrigin(0.5, 0);
  }
}