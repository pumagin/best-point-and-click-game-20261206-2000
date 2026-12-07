// The Last Lamp — game state: inventory, flags, where Mara is, what is showing.
// One file, one job: freshState() is the only way a game begins; every other
// module reads or mutates this one plain object, never its own copy.

import { MARA_START_X, mulberry32 } from './config.js';

/** A brand-new game: title screen, two objects in the strip, nothing solved yet. */
export function freshState(seed) {
  const rng = mulberry32(seed || 1);
  const rain = [];
  for (let i = 0; i < 110; i += 1) {
    rain.push({
      x: rng() * 1280,
      y: rng() * 600,
      len: 14 + rng() * 22,
      speed: 260 + rng() * 320,
      drift: -30 - rng() * 40,
    });
  }
  return {
    seed: seed || 1,
    screen: 'title', // 'title' | 'play' | 'end'
    time: 0, // seconds since the game started; frozen in screenshot mode
    shotMode: false,
    rain,
    mara: {
      x: MARA_START_X,
      targetX: null,
      walking: false,
      facing: 1,
      walkPhase: 0,
      pending: null, // { hotspotId } — the action to run when Mara arrives
    },
    inventory: ['key', 'oil'],
    selected: null, // id of the inventory item in hand, or null
    flags: {
      chestOpen: false,
      bramRemembers: false,
      lampOiled: false,
      lampWicked: false,
      lampLit: false,
    },
    dialogue: { speaker: '', text: '' },
    hover: null, // hotspot id under the mouse, or null
    hoverSlot: -1, // inventory slot under the mouse, or -1
    mouse: { x: 0, y: 0 },
    muted: false,
    endTimer: 0, // counts up once the lamp is lit
    beamAngle: 0,
    shipTurn: 0, // 0 = bearing down on the rocks, 1 = turned away
  };
}

/** Does the strip hold this item? */
export function hasItem(state, id) {
  return state.inventory.indexOf(id) !== -1;
}

/** Add an item to the strip (once). */
export function addItem(state, id) {
  if (!hasItem(state, id)) state.inventory.push(id);
}

/** Take an item out of the strip; unselect it if it was in hand. */
export function removeItem(state, id) {
  state.inventory = state.inventory.filter((item) => item !== id);
  if (state.selected === id) state.selected = null;
}

/** Show a line in the dialogue bar. */
export function say(state, speaker, text) {
  state.dialogue = { speaker, text };
}

/** The objective shown when no dialogue line is up. */
export function objectiveLine(state) {
  if (state.flags.lampLit) return 'The lamp is lit. Watch the ship — and the dawn.';
  if (state.flags.bramRemembers) return 'Bram remembers: oil first, wick second, spark last.';
  if (state.flags.chestOpen) return 'Bram lost his compass. It belongs with him.';
  return 'Relight the great lamp before dawn.';
}
