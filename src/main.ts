import * as Phaser from 'phaser';
import { VIEW_W, VIEW_H } from './config';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { MissionSelectScene } from './scenes/MissionSelectScene';
import {
  unitIds, unitDef, buildingIds, buildingDef, upgradeIds, upgradeDef,
  abilityIds, abilityDef, unitFacts, buildingFacts, upgradeEffectLines,
  unitCard, buildingCard, upgradeCard, abilityCard, contentName, cellLabel,
  DIFFICULTY_IDS, BEHAVIOUR_IDS, difficultyDef, behaviourDef, asDifficulty, asBehaviour,
  matchSetup, MATCH_SETUP_IDS
} from './data';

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
// same for the content surface: audits read defs through the registries
(window as unknown as Record<string, unknown>).__EMBERFALL_DATA__ = {
  unitIds, unitDef, buildingIds, buildingDef, upgradeIds, upgradeDef,
  abilityIds, abilityDef, unitFacts, buildingFacts, upgradeEffectLines,
  unitCard, buildingCard, upgradeCard, abilityCard, contentName, cellLabel,
  aiDifficultyIds: () => DIFFICULTY_IDS.slice(), aiBehaviourIds: () => BEHAVIOUR_IDS.slice(),
  aiDifficulty: difficultyDef, aiBehaviour: behaviourDef, asDifficulty, asBehaviour,
  matchSetupIds: () => MATCH_SETUP_IDS.slice(), matchSetup
};