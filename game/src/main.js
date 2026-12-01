// Emberwild boot: fixed-step loop, canvas fit, and the ?shot= staging
// hook the screenshots use.
import { CONFIG } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createGame } from './game.js';
import { createRenderer } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.canvasWidth;
canvas.height = CONFIG.canvasHeight;

const statusLine = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();
const game = createGame(input, audio);
const renderer = createRenderer(canvas);

// Staged screenshot scenes: ?shot=title|day|night|craft
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(game, shot);

let lastCamera = { camX: 0, camY: 0 };
let lastTime = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function frame(now) {
  const elapsed = Math.min(0.25, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    // Mouse position in world space, from the last rendered camera.
    input.mouse.worldX = input.mouse.x + lastCamera.camX;
    input.mouse.worldY = input.mouse.y + lastCamera.camY;
    game.update(STEP);
    input.endFrame();
  }
  const camera = renderer.render(game.state);
  if (camera) lastCamera = camera;
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// A hook for automated play-testing: window.__emberwild.state is live.
window.__emberwild = { game, config: CONFIG };
if (statusLine) {
  statusLine.textContent = 'Emberwild — a survival game. WASD move · E gather · Space axe · Q eat · F drink · 1/2/3 craft.';
}
