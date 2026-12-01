// Staged scenes for the screenshots: ?shot=day, ?shot=night, ?shot=craft
// or ?shot=title, with an optional &seed=. Each one sets up a real,
// playable state of the game — nothing is faked, the renderer draws the
// same state the player would reach by playing.
import { CONFIG } from './config.js';
import { createWolf } from './entities.js';
import { clamp } from './random.js';

function placePlayerNear(game, node, dx, dy) {
  const p = game.state.player;
  p.x = clamp(node.x + dx, 40, CONFIG.worldWidth - 40);
  p.y = clamp(node.y + dy, 40, CONFIG.worldHeight - 40);
  p.facing = Math.atan2(node.y - p.y, node.x - p.x);
}

export function applyShot(game, name) {
  const state = game.state;
  if (name === 'title') return; // the fresh state already shows the title
  state.phase = 'playing';
  const inv = state.inventory;

  if (name === 'day') {
    state.timeOfDay = 0.3; // midday sun
    state.darkness = 0;
    state.isNight = false;
    state.isDusk = false;
    inv.wood = 6;
    inv.stone = 4;
    inv.berries = 3;
    inv.gathered = 9;
    state.player.health = 100;
    state.player.hunger = 82;
    state.player.thirst = 74;
    const tree = state.world.trees[3];
    placePlayerNear(game, tree, -70, 40);
    state.nearestNode = tree;
    game.toast('Picked berries  🫐 +1');
    state.score = 18;
  } else if (name === 'night') {
    state.timeOfDay = 0.82; // deep night
    state.darkness = 0.82;
    state.isNight = true;
    state.isDusk = false;
    state.nightSpawned = true;
    inv.wood = 2;
    inv.stone = 1;
    inv.berries = 1;
    inv.meat = 2;
    inv.wolvesSlain = 1;
    inv.gathered = 14;
    state.day = 2;
    state.player.health = 76;
    state.player.hunger = 58;
    state.player.thirst = 63;
    state.player.hasTorch = true;
    const p = state.player;
    p.x = state.world.clearing.x;
    p.y = state.world.clearing.y;
    p.facing = -Math.PI / 2;
    state.fires.push({ x: p.x + 90, y: p.y + 60 });
    state.wolves.push(createWolf(p.x - 190, p.y - 120, 2));
    state.wolves.push(createWolf(p.x + 230, p.y - 60, 2));
    state.wolves[0].health = 30;
    game.toast('Night falls — 2 wolves are hunting!', false);
    state.score = 168;
  } else if (name === 'craft') {
    state.timeOfDay = 0.6; // dusk, the light going gold
    state.darkness = 0.25;
    state.isNight = false;
    state.isDusk = true;
    inv.wood = 12;
    inv.stone = 9;
    inv.berries = 5;
    inv.meat = 2;
    inv.gathered = 21;
    state.player.health = 94;
    state.player.hunger = 70;
    state.player.thirst = 66;
    const p = state.player;
    p.x = state.world.clearing.x;
    p.y = state.world.clearing.y + 30;
    p.facing = Math.PI / 4;
    state.fires.push({ x: p.x + 80, y: p.y - 40 });
    state.shelter = { x: p.x - 110, y: p.y - 90 };
    state.player.hasTorch = true;
    game.toast('Shelter built! Rest inside to heal');
    game.toast('Campfire built! Its light keeps wolves away');
    state.score = 142;
  }
}
