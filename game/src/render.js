// Every pixel of Emberwild is drawn here in code: the valley, the
// survivor, the wolves, the campfire light, and the whole HUD.
import { CONFIG } from './config.js';
import { clamp, distance } from './random.js';

const DAY_COLORS = {
  grass: ['#6fae4e', '#639f45', '#7ab858'],
  dirt: '#a08050',
  pondShallow: '#5fb8c9',
  pondDeep: '#2f7ea8',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, fraction, fill, label, text) {
  ctx.fillStyle = 'rgba(10, 20, 12, 0.72)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = '#20261f';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, w * clamp(fraction, 0, 1)), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  if (text) {
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
  }
}

function drawPine(ctx, x, y, size, sway, night) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(sway) * 0.02);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(-4 * s, -8 * s, 8 * s, 14 * s);
  const greens = night ? ['#1d4d2a', '#256b35', '#2f7d40'] : ['#2c6e35', '#35853f', '#3f9a4a'];
  for (let i = 0; i < 3; i++) {
    const w = (44 - i * 11) * s;
    const top = (-14 - i * 20) * s;
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(-w / 2, top + 26 * s);
    ctx.lineTo(0, top);
    ctx.lineTo(w / 2, top + 26 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawRock(ctx, x, y, size, shade, hits, maxHits) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = shade > 0.5 ? '#8d8d94' : '#78787f';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26 * size, 19 * size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a9a9b0';
  ctx.beginPath();
  ctx.ellipse(-6 * size, -6 * size, 13 * size, 8 * size, -0.4, 0, Math.PI * 2);
  ctx.fill();
  if (hits < maxHits) {
    ctx.strokeStyle = 'rgba(40,40,40,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8 * size, -4 * size);
    ctx.lineTo(4 * size, 6 * size);
    ctx.moveTo(8 * size, -8 * size);
    ctx.lineTo(-2 * size, 8 * size);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBush(ctx, x, y, size, berries) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#2f7a33';
  ctx.beginPath();
  ctx.arc(-10 * size, 2 * size, 13 * size, 0, Math.PI * 2);
  ctx.arc(8 * size, 0, 14 * size, 0, Math.PI * 2);
  ctx.arc(0, -8 * size, 13 * size, 0, Math.PI * 2);
  ctx.fill();
  if (berries > 0) {
    ctx.fillStyle = '#e23b4e';
    for (let i = 0; i < berries * 2; i++) {
      const a = i * 2.4;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 11 * size, Math.sin(a) * 7 * size - 2, 3.2 * size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPlayer(ctx, player, time) {
  const p = player;
  ctx.save();
  ctx.translate(p.x, p.y);
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : Math.sin(time * 2) * 0.8;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.fillStyle = '#4a3220';
  const step = p.moving ? Math.sin(p.walkPhase) * 5 : 0;
  ctx.fillRect(-9, 4 + step * 0.4, 7, 12);
  ctx.fillRect(2, 4 - step * 0.4, 7, 12);
  // Body: green tunic.
  ctx.fillStyle = p.hurtFlash > 0 ? '#ff6b5e' : '#3e7d3a';
  roundRect(ctx, -13, -12 + bob * 0.3, 26, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-13, -2 + bob * 0.3, 26, 4);
  // Head + hair.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -20 + bob * 0.3, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.beginPath();
  ctx.arc(0, -23 + bob * 0.3, 11, Math.PI, Math.PI * 2);
  ctx.fill();
  // Axe in hand, swinging.
  const armAngle = p.facing + (p.swing > 0 ? (1 - p.swing) * 2.2 - 0.6 : 0.5);
  const hx = Math.cos(armAngle) * 16;
  const hy = Math.sin(armAngle) * 16 - 4 + bob * 0.3;
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -4 + bob * 0.3);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(armAngle + 0.6);
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(12, 0);
  ctx.lineTo(0, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (p.hasTorch) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(-16, -14 + bob * 0.3, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWolf(ctx, wolf) {
  ctx.save();
  ctx.translate(wolf.x, wolf.y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const run = Math.sin(wolf.walkPhase) * 3;
  ctx.fillStyle = wolf.hurtFlash > 0 ? '#ff8a7a' : '#5c5c66';
  // Body.
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, facing the player side (left).
  ctx.beginPath();
  ctx.arc(-20, -4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-26, -12);
  ctx.lineTo(-22, -20);
  ctx.lineTo(-18, -12);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, -12);
  ctx.lineTo(-12, -20);
  ctx.lineTo(-9, -11);
  ctx.closePath();
  ctx.fill();
  // Snout + glowing eye.
  ctx.fillStyle = '#3a3a42';
  ctx.beginPath();
  ctx.ellipse(-30, -2, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(-22, -6, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = '#4a4a54';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(20, -2);
  ctx.quadraticCurveTo(30, -8 - run, 28, -16);
  ctx.stroke();
  // Legs.
  ctx.strokeStyle = '#4a4a54';
  ctx.lineWidth = 4;
  for (const lx of [-12, -4, 6, 14]) {
    ctx.beginPath();
    ctx.moveTo(lx, 6);
    ctx.lineTo(lx + (lx % 2 === 0 ? run : -run) * 0.5, 14);
    ctx.stroke();
  }
  // Health bar when hurt.
  if (wolf.health < wolf.maxHealth) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(-20, -30, 40, 5);
    ctx.fillStyle = '#e23b4e';
    ctx.fillRect(-20, -30, 40 * (wolf.health / wolf.maxHealth), 5);
  }
  ctx.restore();
}

function drawCampfire(ctx, fire, time) {
  ctx.save();
  ctx.translate(fire.x, fire.y);
  // Stone ring.
  ctx.fillStyle = '#8d8d94';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 22, Math.sin(a) * 16, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Logs.
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-12, 6);
  ctx.lineTo(12, -6);
  ctx.moveTo(12, 6);
  ctx.lineTo(-12, -6);
  ctx.stroke();
  // Flames, flickering.
  const flick = Math.sin(time * 11) * 3 + Math.sin(time * 23) * 2;
  for (const [size, color] of [[26, '#ff7a1a'], [18, '#ffb347'], [10, '#ffe08a']]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-size * 0.55, 4);
    ctx.quadraticCurveTo(-size * 0.4, -size * 0.7, 0, -size - flick);
    ctx.quadraticCurveTo(size * 0.4, -size * 0.7, size * 0.55, 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawShelter(ctx, shelter) {
  ctx.save();
  ctx.translate(shelter.x, shelter.y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 52, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // A-frame tent: canvas + poles.
  ctx.fillStyle = '#c98f4e';
  ctx.beginPath();
  ctx.moveTo(-46, 14);
  ctx.lineTo(0, -34);
  ctx.lineTo(46, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9743a';
  ctx.beginPath();
  ctx.moveTo(-46, 14);
  ctx.lineTo(0, -34);
  ctx.lineTo(0, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b1d12';
  ctx.beginPath();
  ctx.moveTo(-14, 14);
  ctx.lineTo(0, -12);
  ctx.lineTo(14, 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, -44);
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = CONFIG.canvasWidth;
  lightCanvas.height = CONFIG.canvasHeight;
  const lightCtx = lightCanvas.getContext('2d');

  function drawWorld(state) {
    const { world, player, wolves, fires, shelter, timeOfDay, time } = state;
    const night = state.isNight;
    const dusk = state.isDusk;
    // Camera follows the player, clamped to the world.
    const camX = clamp(player.x - CONFIG.canvasWidth / 2, 0, CONFIG.worldWidth - CONFIG.canvasWidth);
    const camY = clamp(player.y - CONFIG.canvasHeight / 2, 0, CONFIG.worldHeight - CONFIG.canvasHeight);
    ctx.save();
    ctx.translate(-camX, -camY);

    // Grass base with big soft patches.
    ctx.fillStyle = night ? '#2c4a26' : dusk ? '#5d8a44' : DAY_COLORS.grass[0];
    ctx.fillRect(camX - 20, camY - 20, CONFIG.canvasWidth + 40, CONFIG.canvasHeight + 40);
    for (let i = 0; i < 60; i++) {
      const px = ((i * 397) % CONFIG.worldWidth);
      const py = ((i * 211) % CONFIG.worldHeight);
      if (px < camX - 120 || px > camX + CONFIG.canvasWidth + 120) continue;
      if (py < camY - 120 || py > camY + CONFIG.canvasHeight + 120) continue;
      ctx.fillStyle = DAY_COLORS.grass[i % 3];
      ctx.globalAlpha = night ? 0.35 : 0.5;
      ctx.beginPath();
      ctx.ellipse(px, py, 90 + (i % 5) * 22, 60 + (i % 4) * 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Dirt clearing at the spawn.
    ctx.fillStyle = night ? '#4a3d28' : '#b59a68';
    ctx.beginPath();
    ctx.ellipse(world.clearing.x, world.clearing.y, 150, 105, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pond.
    const pond = world.pond;
    ctx.fillStyle = night ? '#17394d' : DAY_COLORS.pondDeep;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.radius, pond.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night ? '#1f4d66' : DAY_COLORS.pondShallow;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.radius * 0.78, pond.radius * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(pond.x - 40 + i * 40, pond.y - 20 + i * 22, 26 + i * 8, 7, 0, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
    ctx.fillStyle = night ? '#6b7a5a' : '#8a9a5b';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.radius + 8, (pond.radius + 8) * 0.72, 0, 0, Math.PI * 2);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.radius, pond.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // Ground details.
    for (const t of world.grassTufts) {
      if (t.x < camX - 20 || t.x > camX + CONFIG.canvasWidth + 20) continue;
      if (t.y < camY - 20 || t.y > camY + CONFIG.canvasHeight + 20) continue;
      ctx.strokeStyle = night ? '#3c5a34' : '#4e8a3c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(t.x, t.y);
      ctx.lineTo(t.x + t.lean * 6, t.y - 9 * t.size);
      ctx.moveTo(t.x + 4, t.y);
      ctx.lineTo(t.x + 4 + t.lean * 6, t.y - 8 * t.size);
      ctx.stroke();
    }
    const petalColors = ['#ff8fb0', '#ffd23e', '#c9a7ff', '#ffffff'];
    for (const f of world.flowers) {
      if (f.x < camX - 20 || f.x > camX + CONFIG.canvasWidth + 20) continue;
      if (f.y < camY - 20 || f.y > camY + CONFIG.canvasHeight + 20) continue;
      ctx.fillStyle = petalColors[f.petal];
      ctx.beginPath();
      ctx.arc(f.x, f.y, 3.5 * f.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw everything that stands on the ground, sorted by y.
    const drawables = [];
    for (const t of world.trees) if (t.hits > 0) drawables.push({ y: t.y, draw: () => drawPine(ctx, t.x, t.y, t.size, time * 0.7 + t.sway, night) });
    else drawables.push({ y: t.y, draw: () => { ctx.fillStyle = '#6b4a2f'; ctx.beginPath(); ctx.ellipse(t.x, t.y, 12 * t.size, 7 * t.size, 0, 0, Math.PI * 2); ctx.fill(); } });
    for (const r of world.rocks) if (r.hits > 0) drawables.push({ y: r.y, draw: () => drawRock(ctx, r.x, r.y, r.size, r.shade, r.hits, r.maxHits) });
    for (const b of world.bushes) drawables.push({ y: b.y, draw: () => drawBush(ctx, b.x, b.y, b.size, b.berries) });
    if (shelter) drawables.push({ y: shelter.y + 10, draw: () => drawShelter(ctx, shelter) });
    for (const f of fires) drawables.push({ y: f.y, draw: () => drawCampfire(ctx, f, time) });
    for (const w of wolves) drawables.push({ y: w.y, draw: () => drawWolf(ctx, w) });
    drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, time) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    // Gather prompt ring on the nearest node.
    if (state.nearestNode) {
      const n = state.nearestNode;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(n.x, n.y, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Axe swing arc.
    if (player.swing > 0) {
      const a0 = player.swingAngle - CONFIG.player.axeArc / 2;
      const a1 = player.swingAngle + CONFIG.player.axeArc / 2;
      ctx.strokeStyle = `rgba(255,255,255,${0.7 * player.swing})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(player.x, player.y, CONFIG.player.axeRange, a0, a1);
      ctx.stroke();
    }

    ctx.restore();

    // Night darkness with holes of light around the player, fires, torch.
    if (state.darkness > 0.02) {
      lightCtx.clearRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
      lightCtx.fillStyle = `rgba(4, 8, 26, ${state.darkness})`;
      lightCtx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
      lightCtx.globalCompositeOperation = 'destination-out';
      const px = player.x - camX;
      const py = player.y - camY;
      const holes = [{ x: px, y: py, r: player.hasTorch ? CONFIG.torch.lightRadius : 120 }];
      for (const f of fires) holes.push({ x: f.x - camX, y: f.y - camY, r: CONFIG.fire.lightRadius });
      for (const { x, y, r } of holes) {
        const grad = lightCtx.createRadialGradient(x, y, 10, x, y, r);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(0.75, 'rgba(0,0,0,0.75)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = grad;
        lightCtx.beginPath();
        lightCtx.arc(x, y, r, 0, Math.PI * 2);
        lightCtx.fill();
      }
      lightCtx.globalCompositeOperation = 'source-over';
      ctx.drawImage(lightCanvas, 0, 0);
      // Warm fire glow tint.
      for (const f of fires) {
        const grad = ctx.createRadialGradient(f.x - camX, f.y - camY, 8, f.x - camX, f.y - camY, CONFIG.fire.lightRadius);
        grad.addColorStop(0, 'rgba(255,150,40,0.20)');
        grad.addColorStop(1, 'rgba(255,150,40,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x - camX, f.y - camY, CONFIG.fire.lightRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    return { camX, camY };
  }

  function drawHud(state, camera) {
    const { player, inventory, day, clockLabel, score, best, timeOfDay } = state;
    ctx.textBaseline = 'alphabetic';
    // Top-left survival bars.
    bar(ctx, 18, 18, 230, 18, player.health / CONFIG.player.maxHealth, '#e23b4e', '♥ HP', `${Math.ceil(player.health)}`);
    bar(ctx, 18, 44, 230, 18, player.hunger / CONFIG.player.maxHunger, '#ff9f1c', '🍗 Food', `${Math.ceil(player.hunger)}`);
    bar(ctx, 18, 70, 230, 18, player.thirst / CONFIG.player.maxThirst, '#2fa8d8', '💧 Water', `${Math.ceil(player.thirst)}`);
    // Top-center day + clock.
    ctx.fillStyle = 'rgba(10, 20, 12, 0.72)';
    roundRect(ctx, CONFIG.canvasWidth / 2 - 130, 14, 260, 52, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Day ${day}  ·  ${clockLabel}`, CONFIG.canvasWidth / 2, 36);
    // Day arc: sun/moon travelling across the dial.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CONFIG.canvasWidth / 2, 56, 0, 0, 0);
    ctx.beginPath();
    ctx.moveTo(CONFIG.canvasWidth / 2 - 90, 56);
    ctx.lineTo(CONFIG.canvasWidth / 2 + 90, 56);
    ctx.stroke();
    const dialX = CONFIG.canvasWidth / 2 - 90 + timeOfDay * 180;
    ctx.fillStyle = state.isNight ? '#ffd23e' : '#ffb347';
    ctx.beginPath();
    ctx.arc(dialX, 56, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = state.isNight ? '#c9d6ff' : '#fff3c9';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(state.isNight ? '☾ NIGHT — wolves hunt' : state.isDusk ? 'DUSK — night is coming' : '☀ DAY', CONFIG.canvasWidth / 2, 56 + 22);
    // Top-right score.
    ctx.fillStyle = 'rgba(10, 20, 12, 0.72)';
    roundRect(ctx, CONFIG.canvasWidth - 248, 14, 230, 52, 10);
    ctx.fill();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`Score ${score}`, CONFIG.canvasWidth - 30, 36);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8c9';
    ctx.fillText(`Best ${best}   ·   Wolves slain ${inventory.wolvesSlain}`, CONFIG.canvasWidth - 30, 56);
    // Bottom inventory + crafting.
    const invY = CONFIG.canvasHeight - 64;
    ctx.fillStyle = 'rgba(10, 20, 12, 0.72)';
    roundRect(ctx, 18, invY, 560, 48, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`🪵 ${inventory.wood}    🪨 ${inventory.stone}    🫐 ${inventory.berries}    🍖 ${inventory.meat}`, 34, invY + 30);
    // Craft buttons.
    const recipes = Object.entries(CONFIG.recipes);
    recipes.forEach(([key, recipe], i) => {
      const bx = 600 + i * 218;
      const affordable = inventory.wood >= recipe.wood && inventory.stone >= recipe.stone;
      ctx.fillStyle = affordable ? 'rgba(62, 125, 58, 0.92)' : 'rgba(60, 60, 60, 0.85)';
      roundRect(ctx, bx, invY, 204, 48, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      roundRect(ctx, bx, invY, 204, 48, 10);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`[${recipe.key}] ${recipe.name}`, bx + 12, invY + 20);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = '#dcefd8';
      ctx.fillText(`🪵${recipe.wood} 🪨${recipe.stone} — ${recipe.blurb}`, bx + 12, invY + 38);
    });
    // Toasts.
    ctx.textAlign = 'center';
    state.toasts.forEach((toast, i) => {
      ctx.globalAlpha = clamp(toast.life, 0, 1);
      ctx.fillStyle = 'rgba(10, 20, 12, 0.78)';
      const tw = ctx.measureText(toast.text).width + 28;
      roundRect(ctx, CONFIG.canvasWidth / 2 - tw / 2, 96 + i * 30, tw, 24, 8);
      ctx.fill();
      ctx.fillStyle = toast.good ? '#b8f0a8' : '#ffb3a8';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(toast.text, CONFIG.canvasWidth / 2, 96 + i * 30 + 17);
    });
    ctx.globalAlpha = 1;
    // Controls hint, just above the bottom bar.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('WASD move · E gather · Space/click axe · Q eat · F drink · 1/2/3 craft · P pause · M mute', CONFIG.canvasWidth - 18, invY - 10);
    // Gather progress ring, above the player (world coords -> screen).
    if (state.gathering) {
      const g = state.gathering;
      const sx = g.x - camera.camX;
      const sy = g.y - camera.camY - 40;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy, 16, -Math.PI / 2, -Math.PI / 2 + g.progress * Math.PI * 2);
      ctx.stroke();
    }
    // Nearest-node hint.
    if (state.nearestNode && state.phase === 'playing') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const label = state.nearestNode.kind === 'tree' ? 'Press E — chop wood'
        : state.nearestNode.kind === 'rock' ? 'Press E — mine stone'
        : 'Press E — pick berries';
      ctx.fillText(label, CONFIG.canvasWidth / 2, CONFIG.canvasHeight - 108);
    }
    // Pond hint.
    if (state.nearPond && state.phase === 'playing') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press F — drink from the pond', CONFIG.canvasWidth / 2, CONFIG.canvasHeight - 108);
    }
  }

  function drawTitle(state) {
    ctx.fillStyle = '#1d3a24';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.fillStyle = '#2c6e35';
    for (let i = 0; i < 40; i++) {
      const x = (i * 173) % CONFIG.canvasWidth;
      const y = 480 + ((i * 97) % 200);
      drawPine(ctx, x, y, 1.4 + (i % 3) * 0.3, i, false);
    }
    ctx.fillStyle = 'rgba(10, 25, 14, 0.55)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('EMBERWILD', CONFIG.canvasWidth / 2, 190);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Survive the Vale', CONFIG.canvasWidth / 2, 232);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#dcefd8';
    ctx.fillText('Chop wood. Mine stone. Pick berries. Build a campfire before dark.', CONFIG.canvasWidth / 2, 280);
    ctx.fillText('When night falls the wolves come out — and they are hungry too.', CONFIG.canvasWidth / 2, 306);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    const pulse = 0.65 + Math.sin(state.time * 3) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillText('▶  Click or press Enter to start', CONFIG.canvasWidth / 2, 380);
    ctx.globalAlpha = 1;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#dcefd8';
    ctx.fillText('WASD / arrows — move      E — gather      Space / click — swing axe', CONFIG.canvasWidth / 2, 440);
    ctx.fillText('Q — eat berries/meat      F — drink      1 / 2 / 3 — campfire / shelter / torch', CONFIG.canvasWidth / 2, 466);
    ctx.fillText('Survive as many days as you can. Your best score is kept on this browser.', CONFIG.canvasWidth / 2, 512);
    if (state.best > 0) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`Best score: ${state.best}`, CONFIG.canvasWidth / 2, 552);
    }
  }

  function drawPause(state) {
    ctx.fillStyle = 'rgba(6, 14, 8, 0.72)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('Paused', CONFIG.canvasWidth / 2, 320);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#dcefd8';
    ctx.fillText('Press P or Esc to keep surviving', CONFIG.canvasWidth / 2, 360);
  }

  function drawGameOver(state) {
    ctx.fillStyle = 'rgba(20, 4, 4, 0.78)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff8a7a';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('You did not survive', CONFIG.canvasWidth / 2, 240);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`Days survived: ${state.day}    ·    Score: ${state.score}`, CONFIG.canvasWidth / 2, 300);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#dcefd8';
    ctx.fillText(`Wood ${state.inventory.wood} · Stone ${state.inventory.stone} · Berries ${state.inventory.berries} · Wolves slain ${state.inventory.wolvesSlain}`, CONFIG.canvasWidth / 2, 336);
    if (state.score >= state.best && state.score > 0) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.fillText('★ New best score! ★', CONFIG.canvasWidth / 2, 380);
    }
    const pulse = 0.65 + Math.sin(state.time * 3) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press R or click to try again', CONFIG.canvasWidth / 2, 440);
    ctx.globalAlpha = 1;
  }

  return {
    render(state) {
      ctx.clearRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
      if (state.phase === 'title') {
        drawTitle(state);
        return { camX: 0, camY: 0 };
      }
      const camera = drawWorld(state);
      drawHud(state, camera);
      if (state.phase === 'paused') drawPause(state);
      if (state.phase === 'gameover') drawGameOver(state);
      return camera;
    },
  };
}
