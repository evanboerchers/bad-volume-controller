import { STATES, CONFIG } from './state.js';

// Map fill (0..BURST_FILL) to a CSS scale. Empty balloon is small but visible.
const MIN_SCALE = 0.3;
const MAX_SCALE = 1.6;

function fillToScale(fill) {
  const t = fill / CONFIG.BURST_FILL;
  return MIN_SCALE + (MAX_SCALE - MIN_SCALE) * t;
}

export function createRenderer() {
  const stage = document.querySelector('#stage');
  const balloon = document.querySelector('#balloon');
  const readout = document.querySelector('#volume-readout');
  const barFill = document.querySelector('#volume-bar-fill');
  const resetBtn = document.querySelector('#reset-btn');

  return function render(view) {
    const { fill, volume, state, danger } = view;

    balloon.style.transform = `scale(${fillToScale(fill).toFixed(3)})`;
    readout.textContent = `${Math.round(volume * 100)}%`;
    barFill.style.width = `${Math.round(volume * 100)}%`;

    stage.classList.toggle('danger', danger);
    stage.classList.toggle('burst', state === STATES.BURST);
    stage.classList.toggle('locked', state === STATES.LOCKED);

    resetBtn.hidden = state !== STATES.LOCKED;
  };
}
