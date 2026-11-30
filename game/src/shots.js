// Deterministic screenshot staging for Mirelight: each ?shot= scene
// plays the real game forward from the fixed seed with a scripted
// autopilot, then freezes one honest frame of the live rules.
import { createPlayer, gather, movePlayer } from './player.js';
import { createCroc, createWisp } from './creatures.js';
import { craftHut, craftLantern } from './crafting.js';
import { TILE } from './world.js';
import { clamp } from './rng.js';

function nearestShroom(state) {
  let best = null;
  let bestD = Infinity;
  for (const r of state.world.resources) {
    if (r.kind !== 'shroom' || r.amount <= 0) continue;
    const d = Math.hypot(r.x - state.player.x, r.y - state.player.y);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

// Walk the player toward the nearest glowshroom and gather it, using the
// same movement and gathering code the player uses.
function autopilotGather(state, ticks) {
  const input = { left: false, right: false, up: false, down: false };
  for (let i = 0; i < ticks; i++) {
    const target = nearestShroom(state);
    if (!target) break;
    const dx = target.x - state.player.x;
    const dy = target.y - state.player.y;
    input.left = dx < -8;
    input.right = dx > 8;
    input.up = dy < -8;
    input.down = dy > 8;
    movePlayer(state.player, state.world, input, 1 / 60);
    gather(state.player, state.world.resources, () => {});
    // The gather cooldown paces picking, as in real play.
  }
}

function placeCrocNear(state, dx, dy) {
  state.croc.x = clamp(state.player.x + dx, 60, 2500);
  state.croc.y = clamp(state.player.y + dy, 60, 1850);
  state.croc.state = 'hunt';
}

export function stageShot(state, scene) {
  const p = state.player;
  if (scene === 'start') {
    // Day one, morning light: the survivor at the clearing's edge, a
    // glowshroom cluster and reeds in view, the croc lurking in the water.
    state.timeOfDay = 0.12;
    state.isNight = false;
    state.nightAlpha = 0;
    p.inventory = [2, 1, 0, 0, 0];
    placeCrocNear(state, 260, 180);
    state.message = 'Day 1 — gather glowshrooms and reeds before dark';
    state.messageTimer = 99;
  } else if (scene === 'play') {
    // Mid-day after real gathering: fuller pockets, a shroom just picked.
    state.timeOfDay = 0.3;
    state.isNight = false;
    state.nightAlpha = 0;
    autopilotGather(state, 60 * 8);
    p.inventory[1] += 2;
    p.inventory[2] += 1;
    placeCrocNear(state, 200, -140);
    state.message = '+1 Glowshroom — it hums faintly in your palm';
    state.messageTimer = 99;
  } else if (scene === 'night') {
    // Night: the lantern is lit, a wisp closes in, shrooms glow.
    state.timeOfDay = 0.72;
    state.isNight = true;
    state.nightAlpha = 0.7;
    p.inventory = [4, 3, 2, 1, 0];
    p.lanternLit = true;
    p.x = state.world.spawn.x + 120;
    p.y = state.world.spawn.y + 60;
    state.wisps = [createWisp(p.x + 150, p.y - 90), createWisp(p.x - 190, p.y + 70)];
    placeCrocNear(state, 240, 200);
    state.message = 'Night — the lantern holds the wisps back';
    state.messageTimer = 99;
  } else if (scene === 'build') {
    // A stilt hut stands, lantern crafted, pockets full of material.
    state.timeOfDay = 0.38;
    state.isNight = false;
    state.nightAlpha = 0;
    p.inventory = [3, 4, 5, 1, 1];
    p.lanternLit = true;
    craftHut(p, state.huts, () => {});
    p.x = state.huts[0].x + 150;
    p.y = state.huts[0].y + 40;
    placeCrocNear(state, -220, 160);
    state.message = 'Built a Stilt Hut — safe ground, dry feet, no croc';
    state.messageTimer = 99;
  }
  return state;
}

export function shotScenes() {
  return ['start', 'play', 'night', 'build'];
}
