// The Last Lamp — deterministic screenshot scenes behind ?shot=start|play|end.
// One file, one job: each scene plays the REAL game forward from a fresh
// state, using the same story functions a player triggers, then freezes the
// clock so the same seed always gives the same frame.
//
//   start — the cover: the lamp room, Mara, three-plus hotspots glowing,
//           a dialogue line, and the strip with its two starting objects.
//   play  — mid-puzzle: the chest open, compass and flint found, the oil
//           can in hand.
//   end   — the lamp lit, the beam sweeping, the ship turned, ending text.

import { useItem, openingLine } from './story.js';

/** Freeze the clock so rain, pulses and the beam hold still for the shot. */
function freeze(game, seconds) {
  game.state.shotMode = true;
  game.state.time = seconds;
}

/**
 * Set `game` (the live { state, audio, ... } from main.js) to the named scene
 * and return nothing — the main loop draws whatever state this leaves.
 */
export function stageShot(name, game) {
  const state = game.state;
  if (name === 'play') {
    state.screen = 'play';
    state.mara.x = 215;
    state.mara.facing = 1;
    // Play the real puzzle forward: key on the chest, exactly as a player does.
    state.selected = 'key';
    useItem(state, 'key', 'chest');
    state.selected = 'oil';
    state.hover = 'lamp';
    state.mouse = { x: 645, y: 200 };
    freeze(game, 6);
    return;
  }
  if (name === 'end') {
    state.screen = 'play';
    // The whole chain, in story order, through the same functions a player uses.
    state.selected = 'key';
    useItem(state, 'key', 'chest');
    state.selected = 'compass';
    useItem(state, 'compass', 'bram');
    state.selected = 'oil';
    useItem(state, 'oil', 'lamp');
    state.selected = 'wick';
    useItem(state, 'wick', 'lamp');
    state.selected = 'flint';
    useItem(state, 'flint', 'lamp');
    state.selected = null;
    state.mara.x = 645;
    state.mara.facing = -1;
    // Let the beam sweep and the ship turn, then show the ending.
    state.endTimer = 3.6;
    state.shipTurn = 1;
    state.screen = 'end';
    freeze(game, 6);
    return;
  }
  // start (and any unknown name): the opening moment.
  state.screen = 'play';
  state.mara.x = 640;
  state.mara.facing = -1;
  openingLine(state);
  state.hover = 'lamp';
  state.mouse = { x: 645, y: 200 };
  freeze(game, 6);
}

/** True when the staged scene is one of the real shot names. */
export function isShotName(name) {
  return name === 'start' || name === 'play' || name === 'end';
}

/** A tiny self-check the browser console can run: every shot stages cleanly. */
export function checkShots(game) {
  const results = {};
  for (const name of ['start', 'play', 'end']) {
    game.reset();
    stageShot(name, game);
    const s = game.state;
    results[name] = {
      screen: s.screen,
      inventory: [...s.inventory],
      chestOpen: s.flags.chestOpen,
      bramRemembers: s.flags.bramRemembers,
      lampLit: s.flags.lampLit,
      dialogue: s.dialogue.text !== '',
    };
  }
  // The end shot must really have won; the play shot must really have the
  // chest open with the compass and flint found.
  if (!results.end.lampLit || results.end.screen !== 'end') throw new Error('end shot did not win');
  if (!results.play.chestOpen || results.play.inventory.indexOf('compass') === -1) {
    throw new Error('play shot did not open the chest');
  }
  return results;
}
