import { pump, pop, reset, STATES } from './state.js';
import { updateStroke } from './pump-stroke.js';
import { start as startAudio, playPop } from './audio.js';
import { PISTON_TRAVEL } from './render.js';

// Must match the scene viewBox height in index.html, so we can convert the
// piston's SVG travel into on-screen pixels regardless of how the SVG is sized.
const VIEWBOX_H = 360;

// Wire all input. `state` and `stroke` are live objects mutated in place;
// `onChange` triggers an immediate render after discrete events.
export function bindInput(state, stroke, onChange) {
  let audioStarted = false;
  let dragging = false;
  let startClientY = 0;
  let startPistonY = 0;
  let travelPx = 1;

  const scene = document.querySelector('#scene');
  const handle = document.querySelector('#handle');
  const balloon = document.querySelector('#balloon');
  const resetBtn = document.querySelector('#reset-btn');

  handle.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!audioStarted) {
      startAudio(); // satisfy autoplay gesture requirement
      audioStarted = true;
    }
    dragging = true;
    startClientY = e.clientY;
    startPistonY = stroke.y;
    const rect = scene.getBoundingClientRect();
    travelPx = (rect.height * PISTON_TRAVEL) / VIEWBOX_H;
    handle.setPointerCapture(e.pointerId);
  });

  handle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const deltaNorm = (e.clientY - startClientY) / travelPx;
    const fired = updateStroke(stroke, startPistonY + deltaNorm);
    if (fired) pump(state);
    onChange();
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    if (handle.hasPointerCapture(e.pointerId)) {
      handle.releasePointerCapture(e.pointerId);
    }
  }
  handle.addEventListener('pointerup', endDrag);
  handle.addEventListener('pointercancel', endDrag);

  balloon.addEventListener('click', () => {
    if (state.state === STATES.INFLATING) {
      pop(state);
      playPop();
      onChange();
    }
  });

  resetBtn.addEventListener('click', () => {
    reset(state);
    onChange();
  });
}
