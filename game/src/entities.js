// The survivor and the wolves. The player walks, swings an axe and
// gathers; wolves stalk at night, chase the player and shy from fire.
import { CONFIG } from './config.js';
import { clamp, distance, angleTo } from './random.js';

export function createPlayer(x, y) {
  return {
    x, y,
    radius: CONFIG.player.radius,
    facing: -Math.PI / 2,
    moving: false,
    walkPhase: 0,
    health: CONFIG.player.maxHealth,
    hunger: CONFIG.player.maxHunger,
    thirst: CONFIG.player.maxThirst,
    axeCooldown: 0,
    swing: 0, // 0..1, the axe swing animation
    swingAngle: 0,
    gatherProgress: 0,
    gatherTarget: null,
    hurtFlash: 0,
    hasTorch: false,
    alive: true,
  };
}

export function updatePlayer(player, input, dt, world) {
  const move = input.moveVector();
  player.moving = move.x !== 0 || move.y !== 0;
  if (player.moving) {
    player.facing = Math.atan2(move.y, move.x);
    player.walkPhase += dt * 10;
  }
  const speed = CONFIG.player.speed;
  player.x = clamp(player.x + move.x * speed * dt, 30, CONFIG.worldWidth - 30);
  player.y = clamp(player.y + move.y * speed * dt, 30, CONFIG.worldHeight - 30);
  // Keep the player out of the pond's deep water.
  const pondD = distance(player.x, player.y, world.pond.x, world.pond.y);
  if (pondD < world.pond.radius - 6) {
    const a = angleTo(world.pond.x, world.pond.y, player.x, player.y);
    player.x = world.pond.x + Math.cos(a) * (world.pond.radius - 6);
    player.y = world.pond.y + Math.sin(a) * (world.pond.radius - 6);
  }
  if (player.axeCooldown > 0) player.axeCooldown -= dt;
  if (player.swing > 0) player.swing = Math.max(0, player.swing - dt / 0.28);
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
}

export function createWolf(x, y, day) {
  return {
    x, y,
    radius: CONFIG.wolf.radius,
    health: CONFIG.wolf.maxHealth + (day - 1) * 6,
    maxHealth: CONFIG.wolf.maxHealth + (day - 1) * 6,
    attackCooldown: 0,
    hurtFlash: 0,
    howled: false,
    walkPhase: Math.random() * Math.PI * 2,
    state: 'stalk', // stalk, chase, flee, attack
    wanderAngle: Math.random() * Math.PI * 2,
    wanderTimer: 0,
  };
}

// One wolf's brain: stalk from afar, chase in the open, flee from fire,
// lunge when close. Returns 'attack' on the frames it lands a bite.
export function updateWolf(wolf, player, dt, fires, shelter) {
  const dPlayer = distance(wolf.x, wolf.y, player.x, player.y);
  const nearFire = fires.some((f) => distance(wolf.x, wolf.y, f.x, f.y) < CONFIG.fire.wolfRepelRadius);
  const nearShelter = shelter && distance(wolf.x, wolf.y, shelter.x, shelter.y) < 70;
  if (wolf.attackCooldown > 0) wolf.attackCooldown -= dt;
  if (wolf.hurtFlash > 0) wolf.hurtFlash -= dt;
  wolf.walkPhase += dt * 9;

  let speed = 0;
  let angle = 0;
  if (nearFire || nearShelter) {
    wolf.state = 'flee';
    const threat = nearFire
      ? fires.reduce((best, f) => (distance(wolf.x, wolf.y, f.x, f.y) < distance(wolf.x, wolf.y, best.x, best.y) ? f : best), fires[0])
      : shelter;
    angle = angleTo(threat.x, threat.y, wolf.x, wolf.y);
    speed = CONFIG.wolf.speed * 1.25;
  } else if (dPlayer < CONFIG.wolf.sightRange) {
    wolf.state = 'chase';
    angle = angleTo(wolf.x, wolf.y, player.x, player.y);
    speed = CONFIG.wolf.speed * (dPlayer > 260 ? 1.05 : 0.95);
  } else {
    wolf.state = 'stalk';
    wolf.wanderTimer -= dt;
    if (wolf.wanderTimer <= 0) {
      wolf.wanderAngle = Math.random() * Math.PI * 2;
      wolf.wanderTimer = 1.5 + Math.random() * 2;
    }
    angle = wolf.wanderAngle;
    speed = CONFIG.wolf.speed * 0.35;
  }
  wolf.x += Math.cos(angle) * speed * dt;
  wolf.y += Math.sin(angle) * speed * dt;
  wolf.x = clamp(wolf.x, 30, CONFIG.worldWidth - 30);
  wolf.y = clamp(wolf.y, 30, CONFIG.worldHeight - 30);

  if (dPlayer < CONFIG.wolf.attackRange + player.radius && wolf.attackCooldown <= 0) {
    wolf.attackCooldown = CONFIG.wolf.attackCooldownSeconds;
    wolf.state = 'attack';
    return 'attack';
  }
  return null;
}
