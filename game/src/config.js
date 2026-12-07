// The Last Lamp — fixed numbers: canvas size, layout, colours and tuning.
// One file, one job: every other module reads its numbers from here.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// The painted scene fills the top of the canvas; the dialogue bar and the
// inventory strip sit below it so both are always visible.
export const SCENE_HEIGHT = 600;
export const FLOOR_Y = 520;

export const DIALOGUE = { x: 40, y: 612, width: 1200, height: 88 };
export const INVENTORY = { x: 40, y: 712, width: 1200, height: 76, slot: 64, gap: 12, pad: 16 };

export const WALK_SPEED = 520; // pixels per second: Mara answers at once, never dawdles
export const MARA_START_X = 640;
export const MARA_FLOOR_Y = FLOOR_Y;

export const PALETTE = {
  nightTop: '#0a1424',
  nightBottom: '#1a2f47',
  sea: '#0d2233',
  seaLight: '#274b63',
  wall: '#33291d',
  wallDark: '#241c13',
  floor: '#4a3423',
  floorLight: '#5d422c',
  brass: '#b08d3e',
  brassLight: '#e8b64c',
  brassDark: '#6e5620',
  lampGlassDark: '#16283a',
  lampGlow: '#ffd97a',
  stoveGlow: '#ff7b2f',
  parchment: '#f2e3c2',
  parchmentDark: '#d9c49a',
  ink: '#2b2118',
  maraCloak: '#2e5a6b',
  maraScarf: '#c0392b',
  bramCoat: '#26344d',
  bramBeard: '#cfc8b8',
  gold: '#e8b64c',
  dim: '#8a7a5c',
};

export const END_DELAY_SECONDS = 3.5; // beam sweeps, the ship turns, then the ending

/** Small deterministic PRNG (mulberry32): the same seed always paints the same rain. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clamp a number into [lo, hi]. */
export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}
