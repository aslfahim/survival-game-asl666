// Crafting: the answers to the swamp's dangers. A lantern's light keeps
// the wisps away; a stilt hut is safe ground the croc will not enter.
import { SLOT_HUTKIT, SLOT_LANTERN, SLOT_REED, SLOT_SHROOM, SLOT_WOOD } from './player.js';
import { distance } from './rng.js';

export const RECIPES = [
  {
    id: 'lantern',
    name: 'Mire Lantern',
    key: 'L',
    needs: [
      { slot: SLOT_REED, amount: 2, label: 'Reed' },
      { slot: SLOT_SHROOM, amount: 1, label: 'Glowshroom' },
    ],
    text: 'Light that holds the wisps back',
  },
  {
    id: 'hut',
    name: 'Stilt Hut',
    key: 'H',
    needs: [
      { slot: SLOT_WOOD, amount: 4, label: 'Wood' },
      { slot: SLOT_REED, amount: 2, label: 'Reed' },
    ],
    text: 'Safe ground the croc will not enter',
  },
];

export function canCraft(player, recipe) {
  return recipe.needs.every((n) => player.inventory[n.slot] >= n.amount);
}

export function craftLantern(player, onEvent) {
  const recipe = RECIPES[0];
  if (!canCraft(player, recipe)) {
    onEvent('Lantern needs 2 Reed + 1 Glowshroom');
    return false;
  }
  for (const n of recipe.needs) player.inventory[n.slot] -= n.amount;
  player.inventory[SLOT_LANTERN] += 1;
  player.lanternLit = true;
  player.built += 1;
  onEvent('Crafted a Mire Lantern — its glow pushes the dark back');
  return true;
}

export function craftHut(player, huts, onEvent) {
  const recipe = RECIPES[1];
  if (!canCraft(player, recipe)) {
    onEvent('Stilt Hut needs 4 Wood + 2 Reed');
    return false;
  }
  if (huts.some((h) => distance(player.x, player.y, h.x, h.y) < 120)) {
    onEvent('Too close to another hut — step away and try again');
    return false;
  }
  for (const n of recipe.needs) player.inventory[n.slot] -= n.amount;
  player.inventory[SLOT_HUTKIT] += 1;
  huts.push({ x: player.x, y: player.y, radius: 110 });
  player.built += 1;
  onEvent('Built a Stilt Hut — safe ground, dry feet, no croc');
  return true;
}

export function hutZones(huts) {
  return huts;
}
