// World generation for Mirelight: a mushroom swamp of mud, shallow
// water channels, reed beds, glowshroom clusters and hollow trees.
import { clamp, intRange, mulberry32, range } from './rng.js';

export const TILE = 40;
export const WORLD_W = 64;
export const WORLD_H = 48;

export const TILE_MUD = 0;
export const TILE_WATER = 1;
export const TILE_REED = 2;
export const TILE_SHROOM = 3;
export const TILE_TREE = 4;

export function generateWorld(seed) {
  const rng = mulberry32(seed);
  const tiles = new Uint8Array(WORLD_W * WORLD_H);
  tiles.fill(TILE_MUD);

  // Meandering water channels carved across the swamp.
  for (let c = 0; c < 7; c++) {
    let x = intRange(rng, 4, WORLD_W - 5);
    let y = 0;
    const drift = range(rng, -0.35, 0.35);
    while (y < WORLD_H) {
      const w = intRange(rng, 2, 4);
      for (let dy = 0; dy < w; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const tx = clamp(Math.round(x) + dx, 0, WORLD_W - 1);
          const ty = clamp(y + dy, 0, WORLD_H - 1);
          tiles[ty * WORLD_W + tx] = TILE_WATER;
        }
      }
      x += drift + range(rng, -0.6, 0.6);
      x = clamp(x, 2, WORLD_W - 3);
      y += 1;
    }
  }
  // A wide bog pond in the south-east.
  const pondX = intRange(rng, 40, 50);
  const pondY = intRange(rng, 30, 38);
  const pondR = intRange(rng, 6, 9);
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const d = Math.hypot(x - pondX, y - pondY);
      if (d < pondR) tiles[y * WORLD_W + x] = TILE_WATER;
    }
  }

  // Reed beds hug the water; glowshrooms cluster on dry mud; trees dot the rest.
  const resources = [];
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const i = y * WORLD_W + x;
      if (tiles[i] !== TILE_MUD) continue;
      if (nearTile(tiles, x, y, TILE_WATER, 1) && rng() < 0.16) {
        tiles[i] = TILE_REED;
      } else if (rng() < 0.045) {
        tiles[i] = TILE_SHROOM;
      } else if (rng() < 0.02) {
        tiles[i] = TILE_TREE;
      }
    }
  }
  // Extra glowshroom clusters so the night is never empty.
  for (let c = 0; c < 10; c++) {
    const cx = intRange(rng, 3, WORLD_W - 4);
    const cy = intRange(rng, 3, WORLD_H - 4);
    for (let k = 0; k < 5; k++) {
      const x = clamp(cx + intRange(rng, -2, 2), 0, WORLD_W - 1);
      const y = clamp(cy + intRange(rng, -2, 2), 0, WORLD_H - 1);
      const i = y * WORLD_W + x;
      if (tiles[i] === TILE_MUD) tiles[i] = TILE_SHROOM;
    }
  }

  // Resources are the harvestable nodes the player gathers from.
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const t = tiles[y * WORLD_W + x];
      if (t === TILE_SHROOM) resources.push({ kind: 'shroom', x: x * TILE + TILE / 2, y: y * TILE + TILE / 2, amount: 3 });
      if (t === TILE_REED) resources.push({ kind: 'reed', x: x * TILE + TILE / 2, y: y * TILE + TILE / 2, amount: 3 });
      if (t === TILE_TREE) resources.push({ kind: 'wood', x: x * TILE + TILE / 2, y: y * TILE + TILE / 2, amount: 4 });
    }
  }

  // Spawn clearing: dry mud near the north-west, guaranteed resources.
  const spawn = { x: 8 * TILE + TILE / 2, y: 6 * TILE + TILE / 2 };
  for (let y = 4; y <= 8; y++) {
    for (let x = 6; x <= 10; x++) tiles[y * WORLD_W + x] = TILE_MUD;
  }
  resources.push(
    { kind: 'shroom', x: 9 * TILE + 20, y: 5 * TILE + 20, amount: 3 },
    { kind: 'shroom', x: 7 * TILE + 10, y: 7 * TILE + 20, amount: 3 },
    { kind: 'reed', x: 10 * TILE + 20, y: 8 * TILE + 10, amount: 3 },
    { kind: 'wood', x: 6 * TILE + 20, y: 5 * TILE + 10, amount: 4 },
  );

  return { tiles, resources, spawn, seed };
}

function nearTile(tiles, x, y, kind, radius) {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= WORLD_W || ny >= WORLD_H) continue;
      if (tiles[ny * WORLD_W + nx] === kind) return true;
    }
  }
  return false;
}

export function tileAt(world, px, py) {
  const x = Math.floor(px / TILE);
  const y = Math.floor(py / TILE);
  if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H) return TILE_TREE;
  return world.tiles[y * WORLD_W + x];
}

export function isWalkable(world, px, py) {
  const t = tileAt(world, px, py);
  return t !== TILE_TREE;
}

export function inWater(world, px, py) {
  return tileAt(world, px, py) === TILE_WATER;
}

export function worldPixelWidth() {
  return WORLD_W * TILE;
}

export function worldPixelHeight() {
  return WORLD_H * TILE;
}
