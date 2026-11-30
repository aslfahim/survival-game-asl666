// The survivor: movement, health, hunger and the five-slot inventory.
import { clamp, distance } from './rng.js';
import { inWater, isWalkable } from './world.js';

export const SLOT_SHROOM = 0;
export const SLOT_REED = 1;
export const SLOT_WOOD = 2;
export const SLOT_LANTERN = 3;
export const SLOT_HUTKIT = 4;

export const SLOT_NAMES = ['Glowshroom', 'Reed', 'Wood', 'Lantern', 'Hut Kit'];
export const SLOT_KEYS = ['1', '2', '3', '4', '5'];

export function createPlayer(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    radius: 14,
    speed: 165,
    facing: 1,
    moving: false,
    walkPhase: 0,
    health: 100,
    maxHealth: 100,
    hunger: 100,
    maxHunger: 100,
    inventory: [2, 1, 0, 0, 0],
    selectedSlot: SLOT_SHROOM,
    lanternLit: false,
    gatherCooldown: 0,
    hurtCooldown: 0,
    shoveCooldown: 0,
    gathered: 0,
    built: 0,
  };
}

export function movePlayer(player, world, input, dt) {
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  const len = Math.hypot(dx, dy);
  player.moving = len > 0;
  if (!len) return;
  dx /= len;
  dy /= len;
  if (dx !== 0) player.facing = dx > 0 ? 1 : -1;
  let speed = player.speed;
  if (inWater(world, player.x, player.y)) speed *= 0.55;
  const nx = player.x + dx * speed * dt;
  const ny = player.y + dy * speed * dt;
  if (isWalkable(world, nx, player.y)) player.x = nx;
  if (isWalkable(world, player.x, ny)) player.y = ny;
  player.walkPhase += dt * 10;
}

export function nearestResource(player, resources, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const r of resources) {
    if (r.amount <= 0) continue;
    const d = distance(player.x, player.y, r.x, r.y);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

export function gather(player, resources, onEvent) {
  if (player.gatherCooldown > 0) return false;
  const target = nearestResource(player, resources, 56);
  if (!target) return false;
  player.gatherCooldown = 0.45;
  target.amount -= 1;
  player.gathered += 1;
  if (target.kind === 'shroom') {
    player.inventory[SLOT_SHROOM] += 1;
    onEvent(`+1 Glowshroom — it hums faintly in your palm`);
  } else if (target.kind === 'reed') {
    player.inventory[SLOT_REED] += 1;
    onEvent(`+1 Reed — dry and straight, good for building`);
  } else {
    player.inventory[SLOT_WOOD] += 1;
    onEvent(`+1 Wood — the hollow tree gives up a plank`);
  }
  return true;
}

export function eatShroom(player, onEvent) {
  if (player.inventory[SLOT_SHROOM] <= 0) {
    onEvent('No glowshrooms to eat — gather some first');
    return false;
  }
  player.inventory[SLOT_SHROOM] -= 1;
  player.hunger = clamp(player.hunger + 30, 0, player.maxHunger);
  player.health = clamp(player.health + 6, 0, player.maxHealth);
  onEvent('Ate a glowshroom — sweet, warm, faintly glowing');
  return true;
}

export function drainNeeds(player, dt, isNight) {
  player.hunger = clamp(player.hunger - dt * (isNight ? 1.6 : 1.1), 0, player.maxHunger);
  if (player.hunger <= 0) {
    player.health = clamp(player.health - dt * 2.5, 0, player.maxHealth);
  }
  player.gatherCooldown = Math.max(0, player.gatherCooldown - dt);
  player.hurtCooldown = Math.max(0, player.hurtCooldown - dt);
  player.shoveCooldown = Math.max(0, player.shoveCooldown - dt);
}

export function hurtPlayer(player, amount, onEvent) {
  if (player.hurtCooldown > 0) return false;
  player.hurtCooldown = 0.8;
  player.health = clamp(player.health - amount, 0, player.maxHealth);
  if (onEvent) onEvent(`Ouch! -${amount} health`);
  return true;
}
