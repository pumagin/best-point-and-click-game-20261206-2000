// The Last Lamp — render: paints the lamp room, the people, the hotspots,
// the dialogue bar and the inventory strip, all in canvas 2D, all art drawn
// in code. One file, one job: given a state and a time, it draws one frame.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, SCENE_HEIGHT, FLOOR_Y, DIALOGUE, INVENTORY,
  PALETTE, clamp,
} from './config.js';
import { HOTSPOTS, ITEMS, ENDING } from './story.js';
import { objectiveLine } from './state.js';

/** Where the "Play again" button sits on the ending screen (input.js reads it). */
export const END_BUTTON = { x: 540, y: 560, w: 200, h: 56 };

/** Rounded-rectangle path (no dependency on ctx.roundRect). */
function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** Wrap text into lines that fit `maxWidth` at the current font. */
function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

/** The one entry point: draw the whole frame for this state. */
export function render(ctx, state) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  if (state.screen === 'title') {
    drawTitle(ctx, state);
    return;
  }
  drawRoom(ctx, state);
  drawHotspotGlows(ctx, state);
  drawMara(ctx, state);
  drawDialogueBar(ctx, state);
  drawInventoryStrip(ctx, state);
  drawTooltip(ctx, state);
  if (state.screen === 'end') drawEnding(ctx, state);
}

// ---- the room -------------------------------------------------------------

function drawRoom(ctx, state) {
  const lit = state.flags.lampLit;
  // Night gradient walls.
  const wall = ctx.createLinearGradient(0, 0, 0, SCENE_HEIGHT);
  wall.addColorStop(0, PALETTE.nightTop);
  wall.addColorStop(1, PALETTE.wall);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, CANVAS_WIDTH, SCENE_HEIGHT);
  // Stone courses.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let y = 90; y < FLOOR_Y; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }
  // Wooden floor.
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, FLOOR_Y, CANVAS_WIDTH, SCENE_HEIGHT - FLOOR_Y);
  ctx.fillStyle = PALETTE.floorLight;
  for (let x = 0; x < CANVAS_WIDTH; x += 96) ctx.fillRect(x, FLOOR_Y, 3, SCENE_HEIGHT - FLOOR_Y);

  drawWindow(ctx, state);
  drawStove(ctx, state);
  drawChest(ctx, state);
  drawLamp(ctx, state);
  drawBram(ctx, state);

  // When the lamp burns, warm light floods the room.
  if (lit) {
    const glow = ctx.createRadialGradient(645, 190, 40, 645, 190, 620);
    glow.addColorStop(0, 'rgba(255, 214, 120, 0.28)');
    glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, CANVAS_WIDTH, SCENE_HEIGHT);
  }
}

/** The window: night sea, rain on the glass, and the ship coming for the rocks. */
function drawWindow(ctx, state) {
  const win = HOTSPOTS[0].rect;
  ctx.save();
  // Frame.
  ctx.fillStyle = '#1d150c';
  ctx.fillRect(win.x - 10, win.y - 10, win.w + 20, win.h + 20);
  // Sea and sky, clipped to the pane.
  ctx.beginPath();
  ctx.rect(win.x, win.y, win.w, win.h);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, win.y, 0, win.y + win.h);
  sky.addColorStop(0, '#0a1424');
  sky.addColorStop(0.55, '#16283f');
  sky.addColorStop(0.56, PALETTE.sea);
  sky.addColorStop(1, '#0a1a28');
  ctx.fillStyle = sky;
  ctx.fillRect(win.x, win.y, win.w, win.h);
  // Moon, half-hidden by cloud.
  ctx.fillStyle = '#e8e2c8';
  ctx.beginPath();
  ctx.arc(win.x + 205, win.y + 42, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(22, 40, 63, 0.85)';
  ctx.beginPath();
  ctx.arc(win.x + 214, win.y + 36, 18, 0, Math.PI * 2);
  ctx.fill();
  // Waves.
  ctx.strokeStyle = PALETTE.seaLight;
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const wy = win.y + 165 + row * 22;
    ctx.beginPath();
    for (let x = win.x; x <= win.x + win.w; x += 12) {
      const wave = Math.sin(x * 0.05 + state.time * 1.6 + row * 1.7) * 4;
      if (x === win.x) ctx.moveTo(x, wy + wave);
      else ctx.lineTo(x, wy + wave);
    }
    ctx.stroke();
  }
  // The rocks, black teeth at the foot of the pane.
  ctx.fillStyle = '#05080d';
  ctx.beginPath();
  ctx.moveTo(win.x + 150, win.y + win.h);
  ctx.lineTo(win.x + 175, win.y + 205);
  ctx.lineTo(win.x + 200, win.y + win.h);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(win.x + 205, win.y + win.h);
  ctx.lineTo(win.x + 225, win.y + 220);
  ctx.lineTo(win.x + 248, win.y + win.h);
  ctx.closePath();
  ctx.fill();
  // The ship: bearing down on the rocks — until the lamp turns it away.
  const turn = state.shipTurn;
  const shipX = win.x + 55 + turn * 95;
  const shipY = win.y + 148 - turn * 14;
  const tilt = -0.06 + turn * 0.22;
  ctx.save();
  ctx.translate(shipX, shipY);
  ctx.rotate(tilt);
  ctx.fillStyle = '#05080d';
  ctx.beginPath();
  ctx.moveTo(-42, 0);
  ctx.lineTo(42, 0);
  ctx.lineTo(30, 14);
  ctx.lineTo(-30, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-3, -46, 4, 48);
  ctx.beginPath();
  ctx.moveTo(2, -44);
  ctx.lineTo(26, -22);
  ctx.lineTo(2, -22);
  ctx.closePath();
  ctx.fill();
  // The ship's lantern, a small worried light.
  ctx.fillStyle = state.flags.lampLit ? '#ffd97a' : '#e8b64c';
  ctx.beginPath();
  ctx.arc(-38, -8, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Rain streaks on the glass.
  ctx.strokeStyle = 'rgba(180, 205, 230, 0.45)';
  ctx.lineWidth = 1.5;
  for (const drop of state.rain) {
    const x = win.x + (drop.x % win.w);
    const y = win.y + ((drop.y + state.time * drop.speed) % win.h);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 3, y + drop.len * 0.5);
    ctx.stroke();
  }
  ctx.restore();
  // Mullions.
  ctx.strokeStyle = '#1d150c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(win.x + win.w / 2, win.y);
  ctx.lineTo(win.x + win.w / 2, win.y + win.h);
  ctx.moveTo(win.x, win.y + win.h / 2);
  ctx.lineTo(win.x + win.w, win.y + win.h / 2);
  ctx.stroke();
}

/** The iron stove by Bram, its fire flickering. */
function drawStove(ctx, state) {
  const flicker = 0.75 + Math.sin(state.time * 7) * 0.12 + Math.sin(state.time * 13.7) * 0.08;
  ctx.fillStyle = '#14100b';
  ctx.fillRect(990, 350, 130, 170);
  ctx.fillRect(1040, 300, 30, 55);
  ctx.fillStyle = `rgba(255, 123, 47, ${0.85 * flicker})`;
  rr(ctx, 1012, 420, 86, 60, 8);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 214, 120, ${0.9 * flicker})`;
  rr(ctx, 1026, 436, 58, 34, 6);
  ctx.fill();
  // Warm pool of light on the floor.
  const glow = ctx.createRadialGradient(1055, 470, 10, 1055, 470, 150);
  glow.addColorStop(0, 'rgba(255, 123, 47, 0.20)');
  glow.addColorStop(1, 'rgba(255, 123, 47, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(900, 330, 320, 270);
}

/** The brass chest, locked — or standing open, glowing faintly. */
function drawChest(ctx, state) {
  const open = state.flags.chestOpen;
  ctx.fillStyle = '#4a2f16';
  rr(ctx, 120, 460, 190, 60, 8);
  ctx.fill();
  ctx.fillStyle = '#5d3d1e';
  rr(ctx, 120, 430, 190, 40, 10);
  ctx.fill();
  // Brass bands and lock.
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(135, 430, 12, 90);
  ctx.fillRect(283, 430, 12, 90);
  ctx.fillRect(205, 430, 20, 90);
  if (open) {
    // Lid flipped open on its back hinge, gold light spilling out.
    ctx.fillStyle = '#5d3d1e';
    ctx.beginPath();
    ctx.moveTo(120, 432);
    ctx.lineTo(310, 432);
    ctx.lineTo(298, 388);
    ctx.lineTo(132, 388);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(132, 388, 12, 44);
    ctx.fillRect(286, 388, 12, 44);
    const glow = ctx.createRadialGradient(215, 445, 5, 215, 445, 90);
    glow.addColorStop(0, 'rgba(255, 214, 120, 0.55)');
    glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(120, 360, 190, 160);
  } else {
    ctx.fillStyle = PALETTE.brassDark;
    rr(ctx, 208, 462, 14, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath();
    ctx.arc(215, 471, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The great lamp: dark glass while it is out, a burning lens once it is lit. */
function drawLamp(ctx, state) {
  const lit = state.flags.lampLit;
  // Pedestal.
  ctx.fillStyle = '#241c13';
  ctx.fillRect(600, 380, 90, 140);
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(585, 370, 120, 16);
  ctx.fillRect(575, 512, 140, 10);
  // Brass frame.
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(588, 90, 114, 14);
  ctx.fillRect(588, 330, 114, 14);
  ctx.fillRect(588, 90, 12, 254);
  ctx.fillRect(690, 90, 12, 254);
  // The lens: cold and dark, or burning.
  const cx = 645;
  const cy = 217;
  if (lit) {
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 190);
    glow.addColorStop(0, 'rgba(255, 217, 122, 0.95)');
    glow.addColorStop(0.4, 'rgba(255, 190, 80, 0.45)');
    glow.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 190, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    // The beam sweeps out over the sea.
    const angle = -0.55 + Math.sin(state.time * 0.45) * 0.35;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const beam = ctx.createLinearGradient(0, 0, -560, 0);
    beam.addColorStop(0, 'rgba(255, 224, 140, 0.55)');
    beam.addColorStop(1, 'rgba(255, 224, 140, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-560, -95);
    ctx.lineTo(-560, 95);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    const glass = ctx.createRadialGradient(cx - 18, cy - 22, 8, cx, cy, 66);
    glass.addColorStop(0, '#2c4a63');
    glass.addColorStop(1, PALETTE.lampGlassDark);
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.fill();
    // A faint, dead reflection — the lamp is out.
    ctx.strokeStyle = 'rgba(180, 205, 230, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 44, Math.PI * 1.15, Math.PI * 1.55);
    ctx.stroke();
  }
  // Lens rings.
  ctx.strokeStyle = lit ? 'rgba(120, 80, 20, 0.7)' : 'rgba(176, 141, 62, 0.8)';
  ctx.lineWidth = 2;
  for (const r of [30, 48, 62]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Cap and finial.
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.moveTo(600, 90);
  ctx.lineTo(690, 90);
  ctx.lineTo(645, 52);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(645, 48, 7, 0, Math.PI * 2);
  ctx.fill();
}

/** Old Bram by the stove: tall, grey-bearded, readable by silhouette. */
function drawBram(ctx, state) {
  const x = 1055;
  const feet = FLOOR_Y;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, feet + 4, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Peacoat.
  ctx.fillStyle = PALETTE.bramCoat;
  ctx.beginPath();
  ctx.moveTo(x - 34, feet);
  ctx.lineTo(x - 26, feet - 130);
  ctx.lineTo(x + 26, feet - 130);
  ctx.lineTo(x + 34, feet);
  ctx.closePath();
  ctx.fill();
  // Arms, one leaning on a stick.
  ctx.strokeStyle = PALETTE.bramCoat;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(x + 22, feet - 118);
  ctx.lineTo(x + 44, feet - 52);
  ctx.stroke();
  ctx.strokeStyle = '#6e5620';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 46, feet - 58);
  ctx.lineTo(x + 46, feet);
  ctx.stroke();
  // Head, cap and beard.
  ctx.fillStyle = '#d9b48f';
  ctx.beginPath();
  ctx.arc(x, feet - 152, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.bramBeard;
  ctx.beginPath();
  ctx.moveTo(x - 18, feet - 146);
  ctx.lineTo(x + 18, feet - 146);
  ctx.lineTo(x, feet - 112);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d2b42';
  ctx.beginPath();
  ctx.arc(x, feet - 158, 21, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 22, feet - 160, 44, 6);
  // A remembered glint in his eye once the compass is home.
  if (state.flags.bramRemembers) {
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(x - 7, feet - 154, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- Mara -----------------------------------------------------------------

function drawMara(ctx, state) {
  const m = state.mara;
  const x = m.x;
  const feet = FLOOR_Y;
  const bob = m.walking ? Math.abs(Math.sin(m.walkPhase)) * 3 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, feet + 4, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = PALETTE.maraCloak;
  ctx.beginPath();
  ctx.moveTo(x - 26, feet);
  ctx.lineTo(x - 18, feet - 96 + bob);
  ctx.lineTo(x + 18, feet - 96 + bob);
  ctx.lineTo(x + 26, feet);
  ctx.closePath();
  ctx.fill();
  // Boots, stepping while she walks.
  ctx.fillStyle = '#241a10';
  const step = m.walking ? Math.sin(m.walkPhase) * 7 : 0;
  ctx.fillRect(x - 16 + step, feet - 10, 12, 10);
  ctx.fillRect(x + 4 - step, feet - 10, 12, 10);
  // Head and hair bun.
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(x, feet - 112 + bob, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1d12';
  ctx.beginPath();
  ctx.arc(x, feet - 116 + bob, 16, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 4, feet - 130 + bob, 7, 0, Math.PI * 2);
  ctx.fill();
  // Red scarf — Mara, readable at a glance.
  ctx.fillStyle = PALETTE.maraScarf;
  ctx.fillRect(x - 14, feet - 100 + bob, 28, 8);
  ctx.save();
  ctx.translate(x + m.facing * 14, feet - 96 + bob);
  ctx.rotate(m.facing * 0.5);
  ctx.fillRect(0, 0, 4, 26);
  ctx.restore();
  // Her little lantern, always lit.
  const lx = x + m.facing * 26;
  const ly = feet - 58 + bob;
  const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, 46);
  halo.addColorStop(0, 'rgba(255, 200, 110, 0.5)');
  halo.addColorStop(1, 'rgba(255, 200, 110, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(lx, ly, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a12';
  ctx.fillRect(lx - 6, ly - 10, 12, 20);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(lx - 4, ly - 7, 8, 14);
}

// ---- hotspots ---------------------------------------------------------------

function drawHotspotGlows(ctx, state) {
  HOTSPOTS.forEach((spot, i) => {
    const r = spot.rect;
    const pulse = 0.16 + 0.1 * Math.sin(state.time * 2.4 + i * 1.3);
    const hovered = state.hover === spot.id;
    ctx.strokeStyle = `rgba(232, 182, 76, ${hovered ? 0.95 : pulse})`;
    ctx.lineWidth = hovered ? 3 : 2;
    ctx.setLineDash(hovered ? [] : [8, 7]);
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    // A small gold diamond marks each usable spot, even before the mouse finds it.
    const dx = r.x + r.w / 2;
    const dy = r.y - 8;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = `rgba(232, 182, 76, ${hovered ? 1 : 0.55 + 0.25 * Math.sin(state.time * 2.4 + i)})`;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
    if (hovered) {
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillStyle = PALETTE.gold;
      ctx.textAlign = 'center';
      ctx.fillText(spot.label, dx, r.y - 20);
    }
  });
}

// ---- dialogue bar and inventory --------------------------------------------

function drawDialogueBar(ctx, state) {
  const bar = DIALOGUE;
  ctx.fillStyle = PALETTE.parchment;
  rr(ctx, bar.x, bar.y, bar.width, bar.height, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 2;
  rr(ctx, bar.x, bar.y, bar.width, bar.height, 10);
  ctx.stroke();
  const speaker = state.dialogue.speaker;
  const text = state.dialogue.text === '' ? objectiveLine(state) : state.dialogue.text;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  if (speaker !== '' && state.dialogue.text !== '') {
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(`${speaker}:`, bar.x + 24, bar.y + 28);
    ctx.font = '19px Georgia, serif';
    const lines = wrapText(ctx, text, bar.width - 48);
    lines.slice(0, 2).forEach((line, i) => ctx.fillText(line, bar.x + 24, bar.y + 56 + i * 24));
  } else {
    ctx.font = 'italic 19px Georgia, serif';
    const lines = wrapText(ctx, text, bar.width - 48);
    lines.slice(0, 2).forEach((line, i) => ctx.fillText(line, bar.x + 24, bar.y + 36 + i * 26));
  }
}

function drawInventoryStrip(ctx, state) {
  const inv = INVENTORY;
  ctx.fillStyle = '#241c13';
  rr(ctx, inv.x, inv.y, inv.width, inv.height, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 2;
  rr(ctx, inv.x, inv.y, inv.width, inv.height, 10);
  ctx.stroke();
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.textAlign = 'left';
  ctx.fillText('BELONGINGS', inv.x + 16, inv.y + 20);
  state.inventory.forEach((itemId, i) => {
    const sx = inv.x + inv.pad + 120 + i * (inv.slot + inv.gap);
    const sy = inv.y + 6;
    const selected = state.selected === itemId;
    const hovered = state.hoverSlot === i;
    ctx.fillStyle = selected ? '#3d2f1a' : hovered ? '#2e2416' : '#1d150c';
    rr(ctx, sx, sy, inv.slot, inv.slot, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : PALETTE.brassDark;
    ctx.lineWidth = selected ? 3 : 1.5;
    rr(ctx, sx, sy, inv.slot, inv.slot, 8);
    ctx.stroke();
    drawItemIcon(ctx, itemId, sx + inv.slot / 2, sy + inv.slot / 2 - 2, selected);
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = selected ? PALETTE.gold : '#c9b48a';
    ctx.textAlign = 'center';
    ctx.fillText(ITEMS[itemId].name, sx + inv.slot / 2, sy + inv.slot - 6);
  });
  // Hint on the right: what is in hand, or what to do.
  const hint = state.selected
    ? `${ITEMS[state.selected].name} in hand — click a hotspot to use it.`
    : 'Click an object to pick it up, then click where it belongs.';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = '#c9b48a';
  ctx.textAlign = 'right';
  ctx.fillText(hint, inv.x + inv.width - 18, inv.y + inv.height / 2 + 5);
}

/** Each inventory object, drawn in code at (cx, cy). */
function drawItemIcon(ctx, id, cx, cy, selected) {
  ctx.save();
  ctx.translate(cx, cy);
  if (id === 'key') {
    ctx.strokeStyle = PALETTE.brassLight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-10, 0, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1, 0);
    ctx.lineTo(20, 0);
    ctx.moveTo(14, 0);
    ctx.lineTo(14, 8);
    ctx.moveTo(20, 0);
    ctx.lineTo(20, 8);
    ctx.stroke();
  } else if (id === 'oil') {
    ctx.fillStyle = '#7a6a4a';
    rr(ctx, -14, -8, 26, 26, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassLight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(12, -4);
    ctx.lineTo(24, -14);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-2, -12, 8, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brassLight;
    ctx.fillRect(-4, -20, 8, 6);
  } else if (id === 'compass') {
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2e3c2';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(4, 0);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath();
    ctx.moveTo(0, 11);
    ctx.lineTo(4, 0);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'flint') {
    ctx.fillStyle = '#8a8f96';
    ctx.beginPath();
    ctx.moveTo(-16, 8);
    ctx.lineTo(-6, -12);
    ctx.lineTo(10, -10);
    ctx.lineTo(16, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d9d9d9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(6, -14);
    ctx.lineTo(18, -18);
    ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(20, -20, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'wick') {
    ctx.strokeStyle = '#d9c49a';
    ctx.lineWidth = 4;
    for (const r of [5, 11, 17]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(17, 0);
    ctx.quadraticCurveTo(24, -8, 22, -16);
    ctx.stroke();
  }
  ctx.restore();
}

/** The label that follows the mouse over a hotspot. */
function drawTooltip(ctx, state) {
  const spot = HOTSPOTS.find((s) => s.id === state.hover);
  if (!spot) return;
  const label = spot.label;
  ctx.font = 'bold 15px Georgia, serif';
  const w = ctx.measureText(label).width + 24;
  const x = clamp(state.mouse.x + 16, 8, CANVAS_WIDTH - w - 8);
  const y = clamp(state.mouse.y + 18, 8, CANVAS_HEIGHT - 34);
  ctx.fillStyle = 'rgba(20, 14, 8, 0.92)';
  rr(ctx, x, y, w, 28, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 12, y + 19);
}

// ---- title and ending -------------------------------------------------------

function drawTitle(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, '#070d18');
  sky.addColorStop(0.6, '#12233a');
  sky.addColorStop(1, '#0a1424');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Sea.
  ctx.fillStyle = '#0d2233';
  ctx.fillRect(0, 640, CANVAS_WIDTH, 160);
  ctx.strokeStyle = PALETTE.seaLight;
  ctx.lineWidth = 2;
  for (let row = 0; row < 3; row += 1) {
    const wy = 680 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= CANVAS_WIDTH; x += 14) {
      const wave = Math.sin(x * 0.04 + state.time * 1.2 + row * 2) * 5;
      if (x === 0) ctx.moveTo(x, wy + wave);
      else ctx.lineTo(x, wy + wave);
    }
    ctx.stroke();
  }
  // The lighthouse, dark against the night, its beam sweeping.
  ctx.fillStyle = '#05080d';
  ctx.beginPath();
  ctx.moveTo(560, 640);
  ctx.lineTo(590, 180);
  ctx.lineTo(690, 180);
  ctx.lineTo(720, 640);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(575, 150, 130, 34);
  ctx.beginPath();
  ctx.moveTo(575, 150);
  ctx.lineTo(640, 118);
  ctx.lineTo(705, 150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(640, 166, 12, 0, Math.PI * 2);
  ctx.fill();
  const angle = -0.35 + Math.sin(state.time * 0.4) * 0.3;
  ctx.save();
  ctx.translate(640, 166);
  ctx.rotate(angle);
  const beam = ctx.createLinearGradient(0, 0, -560, 0);
  beam.addColorStop(0, 'rgba(255, 224, 140, 0.5)');
  beam.addColorStop(1, 'rgba(255, 224, 140, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(-560, -70);
  ctx.lineTo(-560, 70);
  ctx.lineTo(0, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Title.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2e3c2';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('THE LAST LAMP', 640, 330);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('A point-and-click tale of one stormy night', 640, 378);
  ctx.fillStyle = '#c9b48a';
  ctx.font = '19px Georgia, serif';
  ctx.fillText('The great lamp is out, and a ship is coming for the rocks.', 640, 440);
  ctx.fillText('Mara, apprentice keeper, must relight it before dawn.', 640, 470);
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 2.5);
  ctx.fillStyle = `rgba(232, 182, 76, ${pulse})`;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('— Click to begin —', 640, 540);
  ctx.fillStyle = '#8a7a5c';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Click to walk and act · Click an object, then a hotspot, to use it · M mutes the sound', 640, 590);
}

function drawEnding(ctx, state) {
  ctx.fillStyle = 'rgba(5, 8, 13, 0.35)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // A low, narrow panel: the lit lamp and its beam stay visible above it.
  ctx.fillStyle = PALETTE.parchment;
  rr(ctx, 340, 330, 600, 290, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 3;
  rr(ctx, 340, 330, 600, 290, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 48px Georgia, serif';
  ctx.fillText(ENDING.title, 640, 408);
  ctx.font = '20px Georgia, serif';
  const lines = wrapText(ctx, ENDING.body, 520);
  lines.forEach((line, i) => ctx.fillText(line, 640, 448 + i * 30));
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#6e5620';
  ctx.fillText('Mara relit the lamp. The sea is safe tonight.', 640, 528);
  const b = END_BUTTON;
  const hovered = state.mouse.x >= b.x && state.mouse.x <= b.x + b.w && state.mouse.y >= b.y && state.mouse.y <= b.y + b.h;
  ctx.fillStyle = hovered ? '#f0c65e' : PALETTE.gold;
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 2;
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.stroke();
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(ENDING.button, 640, b.y + 36);
}
