import { pump, pop, reset, STATES } from './state.js';
import { start as startAudio, playPop } from './audio.js';

// Wire all input events. `state` is the live state object; the state functions
// mutate it in place. `onChange` lets main trigger an immediate render after
// discrete events (pop/reset) instead of waiting for the loop.
export function bindInput(state, onChange) {
  let audioStarted = false;

  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space') return;
    e.preventDefault(); // stop page scroll
    if (!audioStarted) {
      startAudio(); // satisfy autoplay gesture requirement
      audioStarted = true;
    }
    pump(state);
    onChange();
  });

  const balloon = document.querySelector('#balloon');
  balloon.addEventListener('click', () => {
    if (state.state === STATES.INFLATING) {
      pop(state);
      playPop();
      onChange();
    }
  });

  const resetBtn = document.querySelector('#reset-btn');
  resetBtn.addEventListener('click', () => {
    reset(state);
    onChange();
  });
}
