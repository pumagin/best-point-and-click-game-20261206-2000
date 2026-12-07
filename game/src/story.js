// The Last Lamp — story: hotspots, items, dialogue lines and the puzzle rules.
// One file, one job: everything the player can click, say or solve lives here.
// Bram remembers: his lines change once his lost compass is back in his hands.

import { addItem, hasItem, removeItem, say } from './state.js';

/** The objects the strip can hold. `icon` is the key render.js draws. */
export const ITEMS = {
  key: { name: 'Brass key', blurb: 'The key to the brass chest.' },
  oil: { name: 'Oil can', blurb: 'Lamp oil, heavy and full.' },
  compass: { name: "Bram's compass", blurb: 'Bram lost it last winter.' },
  flint: { name: 'Flint striker', blurb: 'One good strike makes a spark.' },
  wick: { name: 'Lamp wick', blurb: 'A fresh wick, cut to length.' },
};

/**
 * The clickable places in the lamp room. `rect` is the click area and the
 * glow outline; `walkX` is where Mara stops to use it.
 */
export const HOTSPOTS = [
  { id: 'window', label: 'Window — the sea', rect: { x: 50, y: 60, w: 250, h: 260 }, walkX: 180 },
  { id: 'lamp', label: 'The great lamp', rect: { x: 540, y: 40, w: 210, h: 330 }, walkX: 645 },
  { id: 'chest', label: 'Brass chest', rect: { x: 110, y: 420, w: 210, h: 110 }, walkX: 215 },
  { id: 'bram', label: 'Old Bram', rect: { x: 985, y: 290, w: 150, h: 240 }, walkX: 950 },
];

/** The hotspot whose rect holds (x, y), or null. */
export function hotspotAt(x, y) {
  for (const spot of HOTSPOTS) {
    const r = spot.rect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return spot;
  }
  return null;
}

/** The opening line, spoken when the game begins. */
export function openingLine(state) {
  say(state, 'Mara', 'The lamp is out, and a ship is coming for the rocks. I must relight it before dawn.');
}

/** Look at (or talk to) a hotspot with empty hands. */
export function examine(state, hotspotId) {
  const f = state.flags;
  if (hotspotId === 'lamp') {
    if (f.lampLit) say(state, 'Mara', 'The lamp burns bright. The beam is out over the sea — hold, light, hold.');
    else if (f.lampWicked) say(state, 'Mara', 'Oil in, wick fitted. It only needs a spark now.');
    else if (f.lampOiled) say(state, 'Mara', 'The lamp is oiled. It still needs a fresh wick.');
    else say(state, 'Mara', 'The great lamp is cold and dark. It needs oil, a fresh wick, and a spark — in that order, Bram always says.');
  } else if (hotspotId === 'chest') {
    if (f.chestOpen) say(state, 'Mara', 'The chest stands open. Only old charts and a smell of tar left.');
    else say(state, 'Mara', 'A brass chest, locked tight. The brass key on my belt should fit it.');
  } else if (hotspotId === 'window') {
    if (f.lampLit) say(state, 'Mara', 'Through the glass: the ship is turning away from the rocks. The light did it.');
    else say(state, 'Mara', "Rain hammers the glass. Out past the breakers, a ship's lantern bobs toward the rocks. No time to waste.");
  } else if (hotspotId === 'bram') {
    if (f.bramRemembers) {
      say(state, 'Bram', 'Oil first, wick second, spark last. And hurry, girl — that ship won’t wait for dawn.');
    } else {
      say(state, 'Bram', 'Cold night, Mara. The lamp’s out, and my compass is gone — I can’t read the sea without it. Find it, and maybe I’ll remember the priming rhyme.');
    }
  }
}

/**
 * Use an inventory item on a hotspot. Returns true when something happened.
 * The puzzles run in story order: key opens the chest, the compass wakes
 * Bram's memory, and the lamp takes oil, then wick, then spark.
 */
export function useItem(state, itemId, hotspotId) {
  const f = state.flags;

  if (hotspotId === 'chest' && itemId === 'key') {
    if (f.chestOpen) {
      say(state, 'Mara', 'The chest is already open.');
      return true;
    }
    f.chestOpen = true;
    addItem(state, 'compass');
    addItem(state, 'flint');
    say(state, 'Mara', 'The key turns with a clunk. Inside, wrapped in oilcloth: Bram’s lost compass — and a flint striker.');
    return true;
  }

  if (hotspotId === 'bram' && itemId === 'compass') {
    if (f.bramRemembers) {
      say(state, 'Bram', 'You already gave it back, girl. Now go — oil, wick, spark.');
      return true;
    }
    f.bramRemembers = true;
    removeItem(state, 'compass');
    addItem(state, 'wick');
    say(state, 'Bram', 'My compass! …Ah — now I remember the rhyme: “Oil first, wick second, spark last — then the light will hold till dawn.” Here, take the wick. Mind you fit it snug.');
    return true;
  }

  if (hotspotId === 'lamp' && itemId === 'oil') {
    if (f.lampLit) say(state, 'Mara', 'The lamp is already burning bright.');
    else if (f.lampOiled) say(state, 'Mara', 'The lamp is oiled already. It needs a wick now.');
    else {
      f.lampOiled = true;
      say(state, 'Mara', 'I pour the oil in slow. The lamp drinks it down, ready for the wick.');
    }
    return true;
  }

  if (hotspotId === 'lamp' && itemId === 'wick') {
    if (f.lampLit) say(state, 'Mara', 'The lamp is already burning bright.');
    else if (!f.lampOiled) say(state, 'Mara', 'A dry wick in a dry lamp will only smoke. Oil first.');
    else if (f.lampWicked) say(state, 'Mara', 'The wick is fitted already. One spark left.');
    else {
      f.lampWicked = true;
      removeItem(state, 'wick');
      say(state, 'Mara', 'I fit the new wick, snug as Bram said. One spark left.');
    }
    return true;
  }

  if (hotspotId === 'lamp' && itemId === 'flint') {
    if (f.lampLit) say(state, 'Mara', 'The lamp is already burning bright.');
    else if (!f.lampWicked) say(state, 'Mara', 'Nothing for the spark to catch yet. The wick comes first.');
    else {
      f.lampLit = true;
      state.endTimer = 0;
      say(state, 'Mara', 'I strike the flint — the wick catches — and the great lamp wakes.');
    }
    return true;
  }

  // A wrong pairing: a gentle refusal that still teaches the order.
  if (hotspotId === 'lamp' && itemId === 'key') say(state, 'Mara', 'The lamp has no keyhole. It needs oil, a wick, and a spark.');
  else if (hotspotId === 'bram' && itemId !== 'compass') say(state, 'Bram', 'That’s no use to an old sailor. My compass, girl — that’s what I lost.');
  else if (hotspotId === 'chest' && itemId !== 'key') say(state, 'Mara', 'That won’t open the chest. Only the brass key fits.');
  else if (hotspotId === 'window') say(state, 'Mara', 'The window won’t take that. The storm is outside; the work is in here.');
  else say(state, 'Mara', 'That doesn’t belong there.');
  return true;
}

/** Is the game won? */
export function isWon(state) {
  return state.flags.lampLit;
}

/** The ending lines, shown once the beam has swept and the ship has turned. */
export const ENDING = {
  title: 'The light is back.',
  body: 'The beam sweeps the sea, and the ship turns away from the rocks. Dawn is coming — and Mara is still the keeper of the lamp.',
  button: 'Play again',
};
