// The Last Lamp — input: mouse hover and clicks, keyboard shortcuts.
// One file, one job: translate browser events into the controller's plain
// calls (onMove / onClick / onKey) and nothing else.

import { INVENTORY } from './config.js';
import { hotspotAt } from './story.js';

/** The inventory slot index at (x, y), or -1. */
export function slotAt(state, x, y) {
  const inv = INVENTORY;
  if (y < inv.y || y > inv.y + inv.height) return -1;
  for (let i = 0; i < state.inventory.length; i += 1) {
    const sx = inv.x + inv.pad + 120 + i * (inv.slot + inv.gap);
    if (x >= sx && x <= sx + inv.slot && y >= inv.y + 6 && y <= inv.y + 6 + inv.slot) return i;
  }
  return -1;
}

/**
 * Wire the canvas and keyboard to `controller`, which owns the game:
 * begin(), playAgain(), clickScene(x, y), selectSlot(i), toggleMute(),
 * and the live `state`. The controller is main.js's game object.
 */
export function attachInput(canvas, controller) {
  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toCanvas(event);
    const state = controller.state;
    state.mouse = { x, y };
    const spot = state.screen === 'play' ? hotspotAt(x, y) : null;
    state.hover = spot ? spot.id : null;
    state.hoverSlot = state.screen === 'play' ? slotAt(state, x, y) : -1;
    canvas.style.cursor = spot !== null || state.hoverSlot !== -1 ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (event) => {
    const { x, y } = toCanvas(event);
    const state = controller.state;
    if (state.screen === 'title') {
      controller.begin();
      return;
    }
    if (state.screen === 'end') {
      controller.playAgain(x, y);
      return;
    }
    const slot = slotAt(state, x, y);
    if (slot !== -1) {
      controller.selectSlot(slot);
      return;
    }
    controller.clickScene(x, y);
  });

  window.addEventListener('keydown', (event) => {
    const state = controller.state;
    if (event.key === 'm' || event.key === 'M') {
      controller.toggleMute();
      return;
    }
    if (state.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      controller.begin();
      return;
    }
    if (state.screen !== 'play') return;
    if (event.key === 'Escape') {
      state.selected = null;
      return;
    }
    const digit = Number(event.key);
    if (digit >= 1 && digit <= state.inventory.length) controller.selectSlot(digit - 1);
  });
}
