import { STATES, CONFIG } from './state.js';

// Balloon scale range (multiplies the SVG balloon group).
const MIN_SCALE = 0.35;
const MAX_SCALE = 1.35;

// Where the balloon knot sits in the SVG, and how far the piston travels (SVG
// user units). These match index.html's scene geometry.
const KNOT_X = 255;
const KNOT_Y = 232;
export const PISTON_TRAVEL = 70;

function fillToScale(fill) {
  const t = fill / CONFIG.BURST_FILL;
  return MIN_SCALE + (MAX_SCALE - MIN_SCALE) * t;
}

export function createRenderer() {
  const stage = document.querySelector('#stage');
  const balloon = document.querySelector('#balloon');
  const piston = document.querySelector('#piston');
  const readout = document.querySelector('#volume-readout');
  const barFill = document.querySelector('#volume-bar-fill');
  const resetBtn = document.querySelector('#reset-btn');

  return function render(view) {
    const { fill, volume, state, danger, pistonY } = view;

    const s = fillToScale(fill).toFixed(3);
    balloon.setAttribute('transform', `translate(${KNOT_X} ${KNOT_Y}) scale(${s})`);

    const ty = (pistonY * PISTON_TRAVEL).toFixed(2);
    piston.setAttribute('transform', `translate(0 ${ty})`);

    readout.textContent = `${Math.round(volume * 100)}%`;
    barFill.style.width = `${Math.round(volume * 100)}%`;

    stage.classList.toggle('danger', danger);
    stage.classList.toggle('burst', state === STATES.BURST);
    stage.classList.toggle('locked', state === STATES.LOCKED);

    resetBtn.hidden = state !== STATES.LOCKED;
  };
}
