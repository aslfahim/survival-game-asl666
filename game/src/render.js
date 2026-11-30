// All drawing for Mirelight: the swamp, its creatures, the night light
// and fog, and the HUD in the same moss-and-glow art as the world.
import { TILE, TILE_MUD, TILE_REED, TILE_SHROOM, TILE_TREE, TILE_WATER, WORLD_H, WORLD_W } from './world.js';
import { SLOT_NAMES } from './player.js';
import { RECIPES, canCraft } from './crafting.js';
import { clamp } from './rng.js';

const VIEW_W = 1280;
const VIEW_H = 800;

export function cameraFor(player) {
  return {
    x: clamp(player.x - VIEW_W / 2, 0, WORLD_W * TILE - VIEW_W),
    y: clamp(player.y - VIEW_H / 2, 0, WORLD_H * TILE - VIEW_H),
  };
}

function tileColor(kind, x, y, time) {
  const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
  const shade = (hash % 11) - 5;
  if (kind === TILE_WATER) {
    const shimmer = Math.sin(time * 1.4 + x * 0.7 + y * 0.9) * 6;
    return `rgb(${34 + shimmer},${86 + shimmer},${92 + shade})`;
  }
  if (kind === TILE_REED) return `rgb(${74 + shade},${104 + shade},${52})`;
  if (kind === TILE_SHROOM) return `rgb(${58 + shade},${82 + shade},${44})`;
  if (kind === TILE_TREE) return `rgb(${52 + shade},${76 + shade},${40})`;
  return `rgb(${96 + shade},${110 + shade},${62})`;
}

export function drawWorld(ctx, world, cam, time, isNight) {
  const x0 = Math.max(0, Math.floor(cam.x / TILE));
  const y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(WORLD_W - 1, Math.ceil((cam.x + VIEW_W) / TILE));
  const y1 = Math.min(WORLD_H - 1, Math.ceil((cam.y + VIEW_H) / TILE));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const kind = world.tiles[y * WORLD_W + x];
      const sx = x * TILE - cam.x;
      const sy = y * TILE - cam.y;
      ctx.fillStyle = tileColor(kind, x, y, time);
      ctx.fillRect(sx, sy, TILE, TILE);
      if (kind === TILE_WATER) {
        ctx.strokeStyle = 'rgba(180,220,220,0.25)';
        ctx.beginPath();
        ctx.moveTo(sx + 6, sy + 12 + Math.sin(time + x) * 2);
        ctx.lineTo(sx + 34, sy + 12 + Math.sin(time + x) * 2);
        ctx.moveTo(sx + 4, sy + 28 + Math.cos(time * 0.8 + y) * 2);
        ctx.lineTo(sx + 30, sy + 28 + Math.cos(time * 0.8 + y) * 2);
        ctx.stroke();
      }
    }
  }
}

function drawResource(ctx, r, cam, time, isNight) {
  const sx = r.x - cam.x;
  const sy = r.y - cam.y;
  if (r.amount <= 0) return;
  if (r.kind === 'shroom') {
    const pulse = isNight ? 0.75 + Math.sin(time * 2 + r.x) * 0.25 : 0.25;
    const glow = ctx.createRadialGradient(sx, sy - 6, 2, sx, sy - 6, 30);
    glow.addColorStop(0, `rgba(150,255,190,${0.55 * pulse + 0.2})`);
    glow.addColorStop(1, 'rgba(150,255,190,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 30, sy - 36, 60, 60);
    ctx.fillStyle = '#e8f5d8';
    ctx.fillRect(sx - 2, sy - 8, 4, 12);
    ctx.fillStyle = '#7fe3a0';
    ctx.beginPath();
    ctx.arc(sx, sy - 8, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#d8ffe8';
    ctx.beginPath();
    ctx.arc(sx - 4, sy - 12, 2, 0, Math.PI * 2);
    ctx.arc(sx + 4, sy - 14, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (r.kind === 'reed') {
    ctx.strokeStyle = '#8fb84f';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 7, sy + 10);
      ctx.quadraticCurveTo(sx + i * 7 + Math.sin(time + i) * 3, sy - 8, sx + i * 8, sy - 18);
      ctx.stroke();
    }
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(sx - 2, sy - 24, 4, 8);
  } else {
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(sx - 4, sy - 6, 8, 16);
    ctx.fillStyle = '#3f6b2f';
    ctx.beginPath();
    ctx.arc(sx, sy - 16, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a8a3f';
    ctx.beginPath();
    ctx.arc(sx - 7, sy - 22, 9, 0, Math.PI * 2);
    ctx.arc(sx + 8, sy - 20, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  if (r.amount < 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '11px sans-serif';
    ctx.fillText(`${r.amount}`, sx + 12, sy - 12);
  }
}

function drawHut(ctx, hut, cam, time) {
  const sx = hut.x - cam.x;
  const sy = hut.y - cam.y;
  ctx.fillStyle = 'rgba(255,220,130,0.10)';
  ctx.beginPath();
  ctx.arc(sx, sy, hut.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,130,0.45)';
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(sx, sy, hut.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 4;
  for (const [ox, oy] of [[-18, 12], [18, 12], [-18, -8], [18, -8]]) {
    ctx.beginPath();
    ctx.moveTo(sx + ox, sy + oy);
    ctx.lineTo(sx + ox, sy + 26);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(sx - 26, sy - 14, 52, 30);
  ctx.fillStyle = '#a87f4e';
  ctx.beginPath();
  ctx.moveTo(sx - 32, sy - 12);
  ctx.lineTo(sx, sy - 34);
  ctx.lineTo(sx + 32, sy - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2c18';
  ctx.fillRect(sx - 6, sy + 2, 12, 14);
  const flicker = 0.7 + Math.sin(time * 7) * 0.15;
  ctx.fillStyle = `rgba(255,200,90,${flicker})`;
  ctx.beginPath();
  ctx.arc(sx + 18, sy - 4, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, player, cam, time) {
  const sx = player.x - cam.x;
  const sy = player.y - cam.y;
  const bob = player.moving ? Math.sin(player.walkPhase) * 2 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 14, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak
  ctx.fillStyle = '#4a6b8a';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 16 + bob);
  ctx.lineTo(sx - 12, sy + 12);
  ctx.lineTo(sx + 12, sy + 12);
  ctx.closePath();
  ctx.fill();
  // Hood and face
  ctx.fillStyle = '#3a5470';
  ctx.beginPath();
  ctx.arc(sx, sy - 14 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d8a8';
  ctx.beginPath();
  ctx.arc(sx + player.facing * 3, sy - 13 + bob, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // Staff
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx + player.facing * 10, sy + 12);
  ctx.lineTo(sx + player.facing * 12, sy - 20 + bob);
  ctx.stroke();
  if (player.lanternLit) {
    const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 150);
    glow.addColorStop(0, 'rgba(255,210,110,0.28)');
    glow.addColorStop(1, 'rgba(255,210,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 150, sy - 150, 300, 300);
    ctx.fillStyle = '#ffd66e';
    ctx.beginPath();
    ctx.arc(sx + player.facing * 12, sy - 22 + bob, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (player.hurtCooldown > 0.4) {
    ctx.fillStyle = 'rgba(255,60,60,0.35)';
    ctx.beginPath();
    ctx.arc(sx, sy, 18, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCroc(ctx, croc, cam, time) {
  const sx = croc.x - cam.x;
  const sy = croc.y - cam.y;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 10, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(croc.angle);
  ctx.fillStyle = '#4d6b35';
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d7d40';
  ctx.beginPath();
  ctx.ellipse(26, 0, 14, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e0c0';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(30 + i * 3, -6);
    ctx.lineTo(32 + i * 3, -2);
    ctx.lineTo(34 + i * 3, -6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(14, -7, 3, 0, Math.PI * 2);
  ctx.arc(14, 7, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(15, -7, 1.4, 0, Math.PI * 2);
  ctx.arc(15, 7, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (croc.state === 'hunt') {
    ctx.fillStyle = '#ff5a4a';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('!', sx - 3, sy - 26);
  }
}

function drawWisp(ctx, wisp, cam, time) {
  const sx = wisp.x - cam.x;
  const sy = wisp.y - cam.y + Math.sin(wisp.phase) * 4;
  const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, 34);
  glow.addColorStop(0, 'rgba(190,140,255,0.8)');
  glow.addColorStop(1, 'rgba(190,140,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 34, sy - 34, 68, 68);
  ctx.fillStyle = '#d9b8ff';
  ctx.beginPath();
  ctx.arc(sx, sy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1a44';
  ctx.beginPath();
  ctx.arc(sx - 3, sy - 1, 1.6, 0, Math.PI * 2);
  ctx.arc(sx + 3, sy - 1, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawNight(ctx, player, huts, isNight, nightAlpha, time) {
  if (!isNight && nightAlpha <= 0) return;
  const a = clamp(nightAlpha, 0, 0.78);
  ctx.save();
  ctx.fillStyle = `rgba(8,12,34,${a})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.globalCompositeOperation = 'destination-out';
  const lights = [{ x: player.x, y: player.y, r: player.lanternLit ? 200 : 110 }];
  for (const h of huts) lights.push({ x: h.x, y: h.y, r: 130 });
  for (const l of lights) {
    const sx = l.x - cameraFor(player).x;
    const sy = l.y - cameraFor(player).y;
    const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, l.r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, l.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // The lantern's warm glow sits on top of the dark so the survivor and
  // the light itself always read, even at the darkest hour.
  if (player.lanternLit) {
    const cam = cameraFor(player);
    const sx = player.x - cam.x;
    const sy = player.y - cam.y;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
    glow.addColorStop(0, 'rgba(255,205,100,0.30)');
    glow.addColorStop(1, 'rgba(255,205,100,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 190, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Fog drifts across the bog at night.
  if (isNight) {
    ctx.fillStyle = 'rgba(200,210,230,0.04)';
    for (let i = 0; i < 5; i++) {
      const fx = ((time * 12 + i * 260) % (VIEW_W + 300)) - 150;
      const fy = 120 + i * 130;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 220, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(10,16,10,0.65)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#2a2a22';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.fillStyle = '#f5f0dc';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(label, x + 6, y + h - 4);
}

export function drawHud(ctx, state) {
  const p = state.player;
  ctx.fillStyle = 'rgba(12,20,12,0.72)';
  ctx.fillRect(0, 0, VIEW_W, 34);
  ctx.fillStyle = '#e8f0d8';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('MIRELIGHT', 14, 22);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#b8d8a0';
  ctx.fillText(`Day ${state.day}`, 150, 22);
  ctx.fillStyle = state.isNight ? '#c9b8ff' : '#ffd66e';
  ctx.fillText(state.isNight ? '☾ Night — wisps hunt' : '☀ Day — gather while you can', 230, 22);
  ctx.fillStyle = '#e8f0d8';
  ctx.fillText(`Score ${state.score}`, 560, 22);

  bar(ctx, 700, 8, 150, 18, p.health / p.maxHealth, '#d94f3d', `♥ ${Math.ceil(p.health)}`);
  bar(ctx, 880, 8, 150, 18, p.hunger / p.maxHunger, '#e8a83d', `🍖 ${Math.ceil(p.hunger)}`);

  // Inventory: five slots along the bottom.
  const slotW = 92;
  const slotH = 52;
  const startX = (VIEW_W - slotW * 5 - 12 * 4) / 2;
  const startY = VIEW_H - slotH - 14;
  for (let i = 0; i < 5; i++) {
    const x = startX + i * (slotW + 12);
    ctx.fillStyle = p.selectedSlot === i ? 'rgba(255,220,130,0.85)' : 'rgba(12,20,12,0.75)';
    ctx.fillRect(x, startY, slotW, slotH);
    ctx.strokeStyle = p.selectedSlot === i ? '#ffd66e' : 'rgba(232,240,216,0.4)';
    ctx.lineWidth = p.selectedSlot === i ? 3 : 1;
    ctx.strokeRect(x, startY, slotW, slotH);
    ctx.fillStyle = '#e8f0d8';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`${i + 1} ${SLOT_NAMES[i]}`, x + 6, startY + 16);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`× ${p.inventory[i]}`, x + 6, startY + 40);
  }

  // Crafting panel, top right under the bars.
  const px = VIEW_W - 300;
  const py = 44;
  ctx.fillStyle = 'rgba(12,20,12,0.72)';
  ctx.fillRect(px, py, 288, 104);
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('CRAFT — gather, then build against danger', px + 10, py + 18);
  RECIPES.forEach((r, i) => {
    const ok = canCraft(p, r);
    ctx.fillStyle = ok ? '#b8f0a0' : '#9a9a8a';
    ctx.font = '13px sans-serif';
    const needs = r.needs.map((n) => `${n.amount} ${n.label}`).join(' + ');
    ctx.fillText(`[${r.key}] ${r.name} — ${needs}`, px + 10, py + 42 + i * 36);
    ctx.fillStyle = '#c9c9b8';
    ctx.font = '12px sans-serif';
    ctx.fillText(r.text, px + 10, py + 58 + i * 36);
  });
  ctx.fillStyle = '#c9c9b8';
  ctx.font = '12px sans-serif';
  ctx.fillText('WASD move · Click/E gather · F eat shroom · Space shove croc · R restart', 14, VIEW_H - 84);
  ctx.fillText('Lantern light repels wisps · Stilt hut is safe from the croc', 14, VIEW_H - 66);

  // Message toast.
  if (state.message && state.messageTimer > 0) {
    ctx.fillStyle = 'rgba(12,20,12,0.8)';
    const w = Math.min(560, 20 + state.message.length * 7);
    ctx.fillRect((VIEW_W - w) / 2, 44, w, 28);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '13px sans-serif';
    ctx.fillText(state.message, (VIEW_W - w) / 2 + 10, 63);
  }

  if (state.gameOver) {
    ctx.fillStyle = 'rgba(8,10,8,0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffd66e';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('The bog claims another', 330, 330);
    ctx.fillStyle = '#e8f0d8';
    ctx.font = '20px sans-serif';
    ctx.fillText(`You survived ${state.day} day${state.day === 1 ? '' : 's'} — ${state.player.gathered} gathered, ${state.player.built} built.`, 380, 380);
    ctx.fillText('Press R to wander the mire again', 430, 420);
  }
}

export function render(ctx, state) {
  const cam = cameraFor(state.player);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawWorld(ctx, state.world, cam, state.time, state.isNight);
  for (const r of state.world.resources) drawResource(ctx, r, cam, state.time, state.isNight);
  for (const h of state.huts) drawHut(ctx, h, cam, state.time);
  drawCroc(ctx, state.croc, cam, state.time);
  for (const w of state.wisps) drawWisp(ctx, w, cam, state.time);
  drawPlayer(ctx, state.player, cam, state.time);
  drawNight(ctx, state.player, state.huts, state.isNight, state.nightAlpha, state.time);
  drawHud(ctx, state);
}
