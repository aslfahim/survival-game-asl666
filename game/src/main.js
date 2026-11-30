// Mirelight — a mushroom swamp survival game.
// The loop, the input, the day-night rhythm and the win/lose state.
import { generateWorld } from './world.js';
import { createPlayer, drainNeeds, eatShroom, gather, movePlayer } from './player.js';
import { createCroc, shoveCroc, spawnNightThreats, updateCroc, updateWisp } from './creatures.js';
import { craftHut, craftLantern, hutZones } from './crafting.js';
import { cameraFor, render } from './render.js';
import { stageShot } from './shots.js';
import { mulberry32 } from './rng.js';

export const SEED = 20261130;
export const DAY_LENGTH = 150; // seconds per full day-night cycle

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotScene = params.get('shot');

function newState() {
  const world = generateWorld(SEED);
  const player = createPlayer(world.spawn);
  return {
    world,
    player,
    croc: createCroc(world.spawn.x + 420, world.spawn.y + 300),
    wisps: [],
    huts: [],
    day: 1,
    timeOfDay: 0.08,
    time: 0,
    isNight: false,
    nightAlpha: 0,
    score: 0,
    message: 'Day 1 — gather glowshrooms and reeds before dark',
    messageTimer: 6,
    gameOver: false,
    wasNight: false,
    rng: mulberry32(SEED + 7),
  };
}

let state = newState();

function setMessage(text) {
  state.message = text;
  state.messageTimer = 4;
}

const input = { left: false, right: false, up: false, down: false };

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
};

addEventListener('keydown', (e) => {
  if (KEYMAP[e.code]) {
    input[KEYMAP[e.code]] = true;
    e.preventDefault();
    return;
  }
  if (e.code === 'KeyE' || e.code === 'Enter') gather(state.player, state.world.resources, setMessage);
  if (e.code === 'KeyF') eatShroom(state.player, setMessage);
  if (e.code === 'KeyL') craftLantern(state.player, setMessage);
  if (e.code === 'KeyH') craftHut(state.player, state.huts, setMessage);
  if (e.code === 'Space') {
    shoveCroc(state.player, state.croc, setMessage);
    e.preventDefault();
  }
  if (e.code === 'KeyR' && state.gameOver) state = newState();
  const slotKeys = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'];
  const slot = slotKeys.indexOf(e.code);
  if (slot >= 0) state.player.selectedSlot = slot;
});

addEventListener('keyup', (e) => {
  if (KEYMAP[e.code]) input[KEYMAP[e.code]] = false;
});

canvas.addEventListener('mousedown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
  const my = (e.clientY - rect.top) * (canvas.height / rect.height);
  const cam = cameraFor(state.player);
  // Clicking near the player gathers; clicking the croc shoves it.
  const wx = mx + cam.x;
  const wy = my + cam.y;
  const dc = Math.hypot(wx - state.croc.x, wy - state.croc.y);
  if (dc < 90) {
    shoveCroc(state.player, state.croc, setMessage);
    return;
  }
  gather(state.player, state.world.resources, setMessage);
});

function update(dt) {
  if (state.gameOver) return;
  state.time += dt;
  state.timeOfDay = (state.timeOfDay + dt / DAY_LENGTH) % 1;
  const wasNight = state.isNight;
  state.isNight = state.timeOfDay > 0.55 && state.timeOfDay < 0.95;
  if (state.isNight && !wasNight) {
    spawnNightThreats(state, state.rng);
    setMessage('Night falls — wisps drift in. Light your lantern!');
  }
  if (!state.isNight && wasNight) {
    state.day += 1;
    state.score += 100;
    state.wisps = [];
    setMessage(`Day ${state.day} — you survived the night (+100)`);
  }
  const targetAlpha = state.isNight ? 0.7 : 0;
  state.nightAlpha += (targetAlpha - state.nightAlpha) * Math.min(1, dt * 0.8);

  movePlayer(state.player, state.world, input, dt);
  drainNeeds(state.player, dt, state.isNight);
  state.score += dt * 0.5;

  const bite = updateCroc(state.croc, state.player, state.world, dt, state.isNight, hutZones(state.huts));
  if (bite === 'bite') setMessage('The Mire Croc bites! -12 health');
  for (const wisp of state.wisps) {
    const drained = updateWisp(wisp, state.player, dt, state.player.lanternLit, hutZones(state.huts));
    if (drained === 'drain') setMessage('A wisp drains you! -6 health');
  }
  state.messageTimer = Math.max(0, state.messageTimer - dt);
  if (state.player.health <= 0) {
    state.gameOver = true;
    state.score = Math.floor(state.score);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotScene) update(dt);
  render(ctx, state);
  if (!shotScene) requestAnimationFrame(frame);
}

if (shotScene) {
  // A staged scene: play the real rules forward, then hold one frame.
  stageShot(state, shotScene);
  render(ctx, state);
  document.title = `Mirelight — ${shotScene}`;
} else {
  requestAnimationFrame(frame);
}
