import * as Phaser from 'phaser';
import { VIEW_W, VIEW_H } from './config';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { MissionSelectScene } from './scenes/MissionSelectScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: VIEW_W,
  height: VIEW_H,
  backgroundColor: '#0b0e14',
  disableContextMenu: true,
  // pixel-art pipeline: no smoothing, rounded positions keep the grid crisp
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [BootScene, MenuScene, GameScene, MissionSelectScene]
});

// Dev/debug hook: lets tests (and the console) inspect the running game.
(window as unknown as Record<string, unknown>).__EMBERFALL__ = game;