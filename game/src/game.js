// Emberwild's rules: the day/night clock, hunger and thirst, gathering,
// crafting, wolves at night, and the score. The renderer only draws the
// state this file owns.
import { CONFIG } from './config.js';
import { clamp, distance } from './random.js';
import { createWorld } from './world.js';
import { createPlayer, updatePlayer, createWolf, updateWolf } from './entities.js';
import { createInventory, canCraft, spendForCraft, eatBerry, eatMeat, drinkWater } from './crafting.js';

function clockLabel(timeOfDay) {
  const totalMinutes = Math.floor((6 + timeOfDay * 24) * 60) % (24 * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function loadBest() {
  try {
    return Number(window.localStorage.getItem('emberwild-best') || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem('emberwild-best', String(value));
  } catch {
    // Private mode or no storage: the best score just does not persist.
  }
}

export function createGame(input, audio) {
  const seed = 20261130;
  let state = null;

  function freshState() {
    const world = createWorld(seed);
    return {
      phase: 'title', // title, playing, paused, gameover
      time: 0,
      world,
      player: createPlayer(world.clearing.x, world.clearing.y),
      wolves: [],
      fires: [],
      shelter: null,
      inventory: createInventory(),
      day: 1,
      timeOfDay: 0.06, // just after dawn
      score: 0,
      best: loadBest(),
      toasts: [],
      nearestNode: null,
      nearPond: false,
      gathering: null,
      darkness: 0,
      isNight: false,
      isDusk: false,
      clockLabel: clockLabel(0.06),
      spawnAnnounced: false,
      nightSpawned: false,
      crackleTimer: 0,
    };
  }

  state = freshState();

  function toast(text, good = true) {
    state.toasts.push({ text, life: 3.2, good });
    if (state.toasts.length > 4) state.toasts.shift();
  }

  function startGame() {
    const keepBest = state.best;
    state = freshState();
    state.best = keepBest;
    state.phase = 'playing';
    toast('Day 1 — gather wood and stone before dark!', true);
  }

  function endGame() {
    state.phase = 'gameover';
    if (state.score > state.best) {
      state.best = state.score;
      saveBest(state.best);
    }
    audio.gameOver();
  }

  function updateScore() {
    state.score = (state.day - 1) * CONFIG.score.perDay
      + state.inventory.gathered * CONFIG.score.perGather
      + state.inventory.wolvesSlain * CONFIG.score.perWolf;
  }

  function harvest(node) {
    const inv = state.inventory;
    if (node.kind === 'tree') {
      node.hits -= 1;
      inv.wood += 1;
      inv.gathered += 1;
      audio.chop();
      toast('Chopped wood  🪵 +1');
    } else if (node.kind === 'rock') {
      node.hits -= 1;
      inv.stone += 1;
      inv.gathered += 1;
      audio.chop();
      toast('Mined stone  🪨 +1');
    } else if (node.kind === 'bush') {
      node.berries -= 1;
      inv.berries += 1;
      inv.gathered += 1;
      audio.pickup();
      toast('Picked berries  🫐 +1');
    }
    updateScore();
  }

  function tryCraft(recipeKey) {
    const recipe = CONFIG.recipes[recipeKey];
    if (!recipe) return;
    if (!canCraft(state.inventory, recipeKey)) {
      audio.denied();
      toast(`Need 🪵${recipe.wood} 🪨${recipe.stone} for ${recipe.name}`, false);
      return;
    }
    spendForCraft(state.inventory, recipeKey);
    const p = state.player;
    if (recipeKey === 'campfire') {
      state.fires.push({ x: p.x + Math.cos(p.facing) * 60, y: p.y + Math.sin(p.facing) * 60 });
      toast('Campfire built! Its light keeps wolves away', true);
    } else if (recipeKey === 'shelter') {
      state.shelter = { x: p.x + Math.cos(p.facing) * 70, y: p.y + Math.sin(p.facing) * 70 };
      toast('Shelter built! Rest inside to heal', true);
    } else if (recipeKey === 'torch') {
      p.hasTorch = true;
      toast('Torch lit — carry light through the night', true);
    }
    audio.craft();
  }

  function swingAxe() {
    const p = state.player;
    if (p.axeCooldown > 0) return;
    p.axeCooldown = CONFIG.player.axeCooldownSeconds;
    p.swing = 1;
    p.swingAngle = p.facing;
    audio.swing();
    let hitAnything = false;
    for (const wolf of state.wolves) {
      const d = distance(p.x, p.y, wolf.x, wolf.y);
      if (d > CONFIG.player.axeRange + wolf.radius) continue;
      let angleDiff = Math.atan2(wolf.y - p.y, wolf.x - p.x) - p.facing;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      if (Math.abs(angleDiff) > CONFIG.player.axeArc / 2 + 0.25) continue;
      wolf.health -= CONFIG.player.axeDamage;
      wolf.hurtFlash = 0.25;
      const push = 34;
      wolf.x += Math.cos(angleDiff + p.facing) * push;
      wolf.y += Math.sin(angleDiff + p.facing) * push;
      hitAnything = true;
      if (wolf.health <= 0) {
        state.inventory.wolvesSlain += 1;
        state.inventory.meat += 2;
        audio.wolfDie();
        toast('Wolf slain!  🍖 +2 meat', true);
        updateScore();
      }
    }
    if (hitAnything) audio.hit();
  }

  function spawnNightWolves() {
    const count = Math.min(
      CONFIG.nightSpawn.baseWolves + (state.day - 1) * CONFIG.nightSpawn.extraPerDay,
      CONFIG.nightSpawn.maxWolves,
    );
    const p = state.player;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      const r = 520 + Math.random() * 180;
      state.wolves.push(createWolf(
        clamp(p.x + Math.cos(angle) * r, 60, CONFIG.worldWidth - 60),
        clamp(p.y + Math.sin(angle) * r, 60, CONFIG.worldHeight - 60),
        state.day,
      ));
    }
    audio.howl();
    toast(`Night falls — ${count} wolves are hunting!`, false);
  }

  function craftButtonAt(mx, my) {
    const invY = CONFIG.canvasHeight - 64;
    if (my < invY || my > invY + 48) return null;
    const keys = Object.keys(CONFIG.recipes);
    for (let i = 0; i < keys.length; i++) {
      const bx = 600 + i * 218;
      if (mx >= bx && mx <= bx + 204) return keys[i];
    }
    return null;
  }

  function update(dt) {
    state.time += dt;
    for (const t of state.toasts) t.life -= dt;
    state.toasts = state.toasts.filter((t) => t.life > 0);

    if (state.phase === 'title') {
      if (input.wasPressed('Enter') || input.mouse.clicked) {
        audio.unlock();
        startGame();
      }
      return;
    }
    if (state.phase === 'gameover') {
      if (input.wasPressed('r') || input.wasPressed('R') || input.mouse.clicked) startGame();
      return;
    }
    if (state.phase === 'paused') {
      if (input.wasPressed('p') || input.wasPressed('P') || input.wasPressed('Escape')) state.phase = 'playing';
      return;
    }

    // Playing.
    if (input.wasPressed('p') || input.wasPressed('P') || input.wasPressed('Escape')) {
      state.phase = 'paused';
      return;
    }
    if (input.wasPressed('m') || input.wasPressed('M')) {
      toast(audio.toggleMute() ? 'Sound muted' : 'Sound on');
    }

    // The clock: a day is 150 seconds, then dawn breaks again.
    const prevTime = state.timeOfDay;
    state.timeOfDay += dt / CONFIG.dayLengthSeconds;
    if (state.timeOfDay >= 1) {
      state.timeOfDay -= 1;
      state.day += 1;
      state.nightSpawned = false;
      state.spawnAnnounced = false;
      updateScore();
      toast(`Day ${state.day} — you survived the night!  +${CONFIG.score.perDay} score`, true);
      audio.dawn();
    }
    state.clockLabel = clockLabel(state.timeOfDay);
    const { dawnEnd, dayEnd, duskEnd } = CONFIG.dayParts;
    state.isDusk = state.timeOfDay >= dayEnd && state.timeOfDay < duskEnd;
    state.isNight = state.timeOfDay >= duskEnd;
    // Darkness ramps through dusk, peaks at night, lifts at dawn.
    let targetDark = 0;
    if (state.isNight) targetDark = 0.82;
    else if (state.isDusk) targetDark = 0.82 * ((state.timeOfDay - dayEnd) / (duskEnd - dayEnd));
    else if (state.timeOfDay < dawnEnd) targetDark = 0.82 * (1 - state.timeOfDay / dawnEnd);
    state.darkness += (targetDark - state.darkness) * Math.min(1, dt * 2);

    // Dawn regrows the valley.
    const isDawn = prevTime < dawnEnd && state.timeOfDay >= dawnEnd;
    state.world.update(dt, isDawn);

    // Night spawns its wolves once, at dusk's end.
    if (state.isNight && !state.nightSpawned) {
      state.nightSpawned = true;
      spawnNightWolves();
    }
    if (state.isDusk && !state.spawnAnnounced) {
      state.spawnAnnounced = true;
      toast('Dusk — build a campfire before dark!', false);
    }

    const p = state.player;
    updatePlayer(p, input, dt, state.world);

    // Hunger and thirst drain; an empty belly or dry throat hurts.
    p.hunger = Math.max(0, p.hunger - CONFIG.player.hungerDrainPerSecond * dt);
    p.thirst = Math.max(0, p.thirst - CONFIG.player.thirstDrainPerSecond * dt);
    if (p.hunger <= 0 || p.thirst <= 0) {
      p.health -= CONFIG.player.starveDamagePerSecond * dt;
      if (p.hunger <= 0 && p.thirst <= 0) p.health -= CONFIG.player.starveDamagePerSecond * dt;
    }

    // Warmth heals: near a fire, faster inside a shelter.
    const nearFire = state.fires.some((f) => distance(p.x, p.y, f.x, f.y) < CONFIG.fire.lightRadius * 0.6);
    const inShelter = state.shelter && distance(p.x, p.y, state.shelter.x, state.shelter.y) < CONFIG.shelter.radius;
    if (nearFire) p.health = Math.min(CONFIG.player.maxHealth, p.health + CONFIG.fire.healPerSecond * dt);
    if (inShelter) p.health = Math.min(CONFIG.player.maxHealth, p.health + CONFIG.shelter.healPerSecond * dt);
    if (state.fires.length > 0) {
      state.crackleTimer -= dt;
      if (state.crackleTimer <= 0) {
        state.crackleTimer = 0.4 + Math.random() * 0.5;
        audio.fireCrackle();
      }
    }

    // Nearest gatherable node + the pond.
    const near = state.world.nodesNear(p.x, p.y, CONFIG.player.gatherRange);
    state.nearestNode = near.length > 0 ? near[0].node : null;
    state.nearPond = distance(p.x, p.y, state.world.pond.x, state.world.pond.y) < state.world.pond.radius + 30;

    // Gathering: hold E beside a node.
    if (input.keys.has('e') && state.nearestNode) {
      p.gatherTarget = state.nearestNode;
      p.gatherProgress += dt / CONFIG.player.gatherSeconds;
      state.gathering = { x: p.x, y: p.y, progress: Math.min(1, p.gatherProgress) };
      if (p.gatherProgress >= 1) {
        const node = state.nearestNode;
        p.gatherProgress = 0;
        p.gatherTarget = null;
        state.gathering = null;
        harvest(node);
      }
    } else {
      p.gatherProgress = 0;
      p.gatherTarget = null;
      state.gathering = null;
    }

    // Axe: Space or a click on the world (not on a craft button).
    if (input.wasPressed(' ') || input.wasPressed('Enter')) swingAxe();
    if (input.mouse.clicked) {
      const recipeKey = craftButtonAt(input.mouse.x, input.mouse.y);
      if (recipeKey) tryCraft(recipeKey);
      else {
        p.facing = Math.atan2(input.mouse.worldY - p.y, input.mouse.worldX - p.x);
        swingAxe();
      }
    }

    // Eating and drinking.
    if (input.wasPressed('q') || input.wasPressed('Q')) {
      const ate = eatBerry(state.inventory, p) || eatMeat(state.inventory, p);
      if (ate > 0) {
        audio.eat();
        toast(`Ate food  +${ate} hunger`);
      } else {
        audio.denied();
        toast('Nothing to eat — pick berries or hunt wolves', false);
      }
    }
    if (input.wasPressed('f') || input.wasPressed('F')) {
      if (state.nearPond) {
        const drank = drinkWater(p);
        if (drank > 0) {
          audio.drink();
          toast(`Drank from the pond  +${drank} water`);
        } else {
          toast('Already fully hydrated');
        }
      } else {
        audio.denied();
        toast('No water here — find the pond', false);
      }
    }

    // Crafting keys.
    if (input.wasPressed('1')) tryCraft('campfire');
    if (input.wasPressed('2')) tryCraft('shelter');
    if (input.wasPressed('3')) tryCraft('torch');

    // Wolves.
    for (const wolf of state.wolves) {
      const result = updateWolf(wolf, p, dt, state.fires, state.shelter);
      if (result === 'attack') {
        p.health -= CONFIG.wolf.damage;
        p.hurtFlash = 0.3;
        audio.hurt();
        toast('A wolf bit you!  -9 HP', false);
      }
    }
    state.wolves = state.wolves.filter((w) => w.health > 0);

    if (p.health <= 0) {
      p.health = 0;
      p.alive = false;
      endGame();
    }
  }

  return {
    get state() {
      return state;
    },
    // Test and screenshot staging hooks: replace the live state wholesale.
    setState(next) {
      state = next;
    },
    freshState,
    startGame,
    tryCraft,
    toast,
    update,
  };
}
