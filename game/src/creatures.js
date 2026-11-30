// The swamp's threats: the Mire Croc that hunts from the water and the
// wisps that drift in at night and drain the unwary.
import { clamp, distance, intRange, mulberry32, range } from './rng.js';
import { inWater, worldPixelHeight, worldPixelWidth } from './world.js';
import { hurtPlayer } from './player.js';

export function createCroc(x, y) {
  return {
    kind: 'croc',
    x,
    y,
    radius: 22,
    speed: 95,
    state: 'lurk',
    biteCooldown: 0,
    lurkTimer: 2,
    angle: 0,
  };
}

export function createWisp(x, y) {
  return {
    kind: 'wisp',
    x,
    y,
    radius: 12,
    speed: 55,
    phase: Math.random() * Math.PI * 2,
    drainCooldown: 0,
  };
}

export function updateCroc(croc, player, world, dt, isNight, hutZones) {
  croc.biteCooldown = Math.max(0, croc.biteCooldown - dt);
  croc.lurkTimer -= dt;
  const d = distance(croc.x, croc.y, player.x, player.y);
  const inHut = hutZones.some((h) => distance(player.x, player.y, h.x, h.y) < h.radius);
  const aggroRange = isNight ? 420 : 300;
  if (croc.state === 'lurk') {
    if (d < aggroRange && !inHut) croc.state = 'hunt';
    else if (croc.lurkTimer <= 0) {
      // Drift lazily through the water.
      croc.angle += dt * 0.6;
      croc.x += Math.cos(croc.angle) * 30 * dt;
      croc.y += Math.sin(croc.angle) * 30 * dt;
      croc.x = clamp(croc.x, 40, worldPixelWidth() - 40);
      croc.y = clamp(croc.y, 40, worldPixelHeight() - 40);
      if (croc.lurkTimer < -4) croc.lurkTimer = 2;
    }
  } else {
    const speed = croc.speed * (isNight ? 1.35 : 1) * (inWater(world, croc.x, croc.y) ? 1.25 : 0.8);
    const dx = (player.x - croc.x) / (d || 1);
    const dy = (player.y - croc.y) / (d || 1);
    croc.x += dx * speed * dt;
    croc.y += dy * speed * dt;
    croc.angle = Math.atan2(dy, dx);
    if (d > aggroRange * 1.4 || inHut) croc.state = 'lurk';
    if (d < croc.radius + player.radius + 4 && croc.biteCooldown <= 0) {
      croc.biteCooldown = 1.2;
      hurtPlayer(player, 12, null);
      return 'bite';
    }
  }
  return null;
}

export function updateWisp(wisp, player, dt, lanternLit, hutZones) {
  wisp.phase += dt * 2;
  wisp.drainCooldown = Math.max(0, wisp.drainCooldown - dt);
  const d = distance(wisp.x, wisp.y, player.x, player.y);
  const lanternRadius = lanternLit ? 190 : 0;
  const inHut = hutZones.some((h) => distance(player.x, player.y, h.x, h.y) < h.radius);
  if (inHut || (lanternLit && d < lanternRadius)) {
    // Repelled: drift away from the player.
    const dx = (wisp.x - player.x) / (d || 1);
    const dy = (wisp.y - player.y) / (d || 1);
    wisp.x += dx * wisp.speed * 1.4 * dt;
    wisp.y += dy * wisp.speed * 1.4 * dt;
    return null;
  }
  const dx = (player.x - wisp.x) / (d || 1);
  const dy = (player.y - wisp.y) / (d || 1);
  wisp.x += dx * wisp.speed * dt + Math.cos(wisp.phase) * 12 * dt;
  wisp.y += dy * wisp.speed * dt + Math.sin(wisp.phase) * 12 * dt;
  if (d < wisp.radius + player.radius + 2 && wisp.drainCooldown <= 0) {
    wisp.drainCooldown = 1.0;
    hurtPlayer(player, 6, null);
    return 'drain';
  }
  return null;
}

export function spawnNightThreats(state, rng) {
  // One wisp per night, plus a second from night two on.
  const count = state.day >= 2 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const angle = range(rng, 0, Math.PI * 2);
    const dist = range(rng, 320, 480);
    state.wisps.push(
      createWisp(
        clamp(state.player.x + Math.cos(angle) * dist, 40, worldPixelWidth() - 40),
        clamp(state.player.y + Math.sin(angle) * dist, 40, worldPixelHeight() - 40),
      ),
    );
  }
}

export function shoveCroc(player, croc, onEvent) {
  if (player.shoveCooldown > 0) return false;
  const d = distance(player.x, player.y, croc.x, croc.y);
  if (d > 90) return false;
  player.shoveCooldown = 1.0;
  const dx = (croc.x - player.x) / (d || 1);
  const dy = (croc.y - player.y) / (d || 1);
  croc.x += dx * 130;
  croc.y += dy * 130;
  croc.state = 'lurk';
  croc.lurkTimer = 3;
  if (onEvent) onEvent('You shove the croc back with your staff!');
  return true;
}
