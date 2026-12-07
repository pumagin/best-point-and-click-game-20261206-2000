// The Last Lamp — boot and game loop.
// One file, one job: own the live state, run the frame loop, and answer the
// controller calls input.js makes (begin / playAgain / clickScene / selectSlot).

import { CANVAS_WIDTH, CANVAS_HEIGHT, WALK_SPEED, END_DELAY_SECONDS, clamp } from './config.js';
import { freshState } from './state.js';
import { examine, useItem, openingLine, hotspotAt } from './story.js';
import { render, END_BUTTON } from './render.js';
import { attachInput } from './input.js';
import { SoundEngine } from './audio.js';
import { stageShot, isShotName, checkShots } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

const audio = new SoundEngine();

/** The live game: the one object input.js, shots.js and the loop all share. */
const game = {
  state: freshState(seed),
  audio,
  reset() {
    this.state = freshState(seed);
  },
  begin() {
    this.state.screen = 'play';
    this.audio.ensure();
    this.audio.click();
    openingLine(this.state);
  },
  playAgain(x, y) {
    const b = END_BUTTON;
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      this.reset();
      this.state.screen = 'play';
      this.audio.click();
      openingLine(this.state);
    }
  },
  selectSlot(index) {
    const state = this.state;
    const itemId = state.inventory[index];
    if (!itemId) return;
    state.selected = state.selected === itemId ? null : itemId;
    this.audio.click();
  },
  toggleMute() {
    this.state.muted = !this.state.muted;
    this.audio.setMuted(this.state.muted);
  },
  /** Click on the scene (not the strip): walk to a hotspot and act, or just walk. */
  clickScene(x, y) {
    const state = this.state;
    const spot = hotspotAt(x, y);
    const mara = state.mara;
    if (spot) {
      mara.targetX = spot.walkX;
      mara.pending = { hotspotId: spot.id };
    } else {
      mara.targetX = clamp(x, 60, CANVAS_WIDTH - 60);
      mara.pending = null;
    }
    mara.walking = true;
    this.audio.click();
  },
};

/** Run the pending action once Mara has walked up to the hotspot. */
function arriveAtHotspot() {
  const state = game.state;
  const pending = state.mara.pending;
  state.mara.pending = null;
  if (!pending) return;
  const itemId = state.selected;
  if (itemId) {
    const wasLit = state.flags.lampLit;
    useItem(state, itemId, pending.hotspotId);
    if (state.flags.lampLit && !wasLit) audio.chime();
    else audio.success();
  } else {
    examine(state, pending.hotspotId);
    audio.click();
  }
}

/** Advance the world by `dt` seconds: Mara's walk, the beam, the ship. */
function update(dt) {
  const state = game.state;
  if (state.screen === 'title') {
    state.time += dt;
    return;
  }
  if (!state.shotMode) state.time += dt;
  const mara = state.mara;
  if (mara.walking && mara.targetX !== null) {
    const dx = mara.targetX - mara.x;
    const step = WALK_SPEED * dt;
    if (Math.abs(dx) <= step) {
      mara.x = mara.targetX;
      mara.walking = false;
      mara.targetX = null;
      arriveAtHotspot();
    } else {
      mara.facing = dx > 0 ? 1 : -1;
      mara.x += Math.sign(dx) * step;
      mara.walkPhase += dt * 11;
    }
  }
  if (state.flags.lampLit && state.screen === 'play') {
    state.endTimer += dt;
    state.shipTurn = clamp(state.endTimer / END_DELAY_SECONDS, 0, 1);
    state.beamAngle = Math.sin(state.time * 0.45);
    if (state.endTimer >= END_DELAY_SECONDS) state.screen = 'end';
  }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  update(dt);
  render(ctx, game.state);
  requestAnimationFrame(loop);
}

// A screenshot scene stages the real game, then the loop draws it frozen.
if (shot && isShotName(shot)) stageShot(shot, game);
attachInput(canvas, game);
requestAnimationFrame(loop);

// Test hooks for the browser console and for automated play-throughs:
// window.__lamp.state is the live state; window.__lamp.checkShots() stages
// and verifies every screenshot scene through the real story functions.
window.__lamp = { game, get state() { return game.state; }, checkShots: () => checkShots(game) };
