import './style.css';
import {
  createState, tick, reset, volume, isDanger, STATES,
} from './state.js';
import { setVolume, playPop } from './audio.js';
import { createRenderer } from './render.js';
import { bindInput } from './input.js';
import { createStroke } from './pump-stroke.js';

const BURST_FLOURISH_MS = 700;

const state = createState();
const stroke = createStroke();
const render = createRenderer();

function view() {
  return {
    fill: state.fill,
    volume: volume(state),
    state: state.state,
    danger: isDanger(state),
    pistonY: stroke.y,
  };
}

bindInput(state, stroke, () => render(view()));

let burstAt = null;
let last = performance.now();

function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.1); // clamp dt on tab refocus
  last = now;

  tick(state, dt);

  // After a burst, play the pop sound once, show the flourish, then reset.
  if (state.state === STATES.BURST && burstAt === null) {
    burstAt = now;
    playPop();
  }
  if (burstAt !== null && now - burstAt >= BURST_FLOURISH_MS) {
    reset(state);
    burstAt = null;
  }

  setVolume(volume(state));
  render(view());
  requestAnimationFrame(loop);
}

render(view());
requestAnimationFrame(loop);
