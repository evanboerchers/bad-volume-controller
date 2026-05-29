# Balloon Volume Controller Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-screen web demo where a user pumps a balloon with the Space bar to set audio volume, can over-inflate it into a burst, and clicks the balloon to lock in the chosen volume.

**Architecture:** Vite + vanilla JS. A pure, framework-free state module owns all game logic (fill value, state machine, physics) and is unit-tested with Vitest. Thin browser-facing modules wrap Web Audio (audio), DOM view (render), and event bindings (input). `main.js` wires them together and runs a `requestAnimationFrame` loop that ticks state → pushes volume to audio → renders.

**Tech Stack:** Vite, vanilla JS (ES modules), Vitest, Web Audio API.

---

## File Structure

```
package.json          scripts + deps (vite, vitest)
vite.config.js        vite + vitest config
index.html            markup + balloon container (Vite entry)
src/main.js           entry; wires modules + rAF game loop
src/state.js          PURE logic: fill, state machine, physics — unit tested
src/audio.js          Web Audio: oscillator + gain; setVolume/start/stop
src/render.js         DOM view: scale balloon, volume readout, danger/pop styling
src/input.js          Space (pump), balloon click (pop), reset click bindings
src/style.css         layout + danger-zone + pop animations
test/state.test.js    Vitest unit tests for state.js
```

`state.js` is the only module with non-trivial logic and is fully TDD'd. `audio.js`, `render.js`, `input.js` are thin adapters over browser APIs/DOM and are verified by running the app in a browser (manual verification steps included).

---

### Task 1: Scaffold project

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `.gitignore`

- [ ] **Step 1: Initialize git**

```bash
cd /home/eboer/personal/repos/bad-volume-controller
git init
```

- [ ] **Step 2: Create `package.json`**

```json
{
  "name": "bad-volume-controller",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "vite": "^5.4.0",
    "vitest": "^2.1.0"
  }
}
```

- [ ] **Step 3: Create `vite.config.js`**

```js
import { defineConfig } from 'vite';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.js'],
  },
});
```

- [ ] **Step 4: Create `.gitignore`**

```
node_modules
dist
```

- [ ] **Step 5: Install dependencies**

Run: `npm install`
Expected: completes with no errors; `node_modules/` created.

- [ ] **Step 6: Commit**

```bash
git add package.json vite.config.js .gitignore docs/
git commit -m "chore: scaffold vite + vitest project"
```

---

### Task 2: State module (pure logic, TDD)

This module owns `fill` (0–120) and the state machine. It has no DOM or audio
dependencies so it is fully unit-testable.

**Files:**
- Create: `src/state.js`
- Test: `test/state.test.js`

- [ ] **Step 1: Write the failing tests**

Create `test/state.test.js`:

```js
import { describe, it, expect } from 'vitest';
import {
  STATES, CONFIG, createState, pump, tick, pop, reset, volume, isDanger,
} from '../src/state.js';

describe('createState', () => {
  it('starts empty and inflating', () => {
    const s = createState();
    expect(s.fill).toBe(0);
    expect(s.state).toBe(STATES.INFLATING);
  });
});

describe('pump', () => {
  it('adds PUMP_INCREMENT to fill while inflating', () => {
    const s = createState();
    pump(s);
    expect(s.fill).toBe(CONFIG.PUMP_INCREMENT);
  });

  it('bursts when fill reaches BURST_FILL', () => {
    const s = createState();
    s.fill = CONFIG.BURST_FILL - 1;
    pump(s);
    expect(s.state).toBe(STATES.BURST);
  });

  it('does nothing when not inflating', () => {
    const s = createState();
    s.state = STATES.LOCKED;
    s.fill = 50;
    pump(s);
    expect(s.fill).toBe(50);
  });
});

describe('tick', () => {
  it('deflates by DEFLATE_RATE * dt while inflating', () => {
    const s = createState();
    s.fill = 50;
    tick(s, 1); // 1 second
    expect(s.fill).toBeCloseTo(50 - CONFIG.DEFLATE_RATE);
  });

  it('never deflates below 0', () => {
    const s = createState();
    s.fill = 5;
    tick(s, 1);
    expect(s.fill).toBe(0);
  });

  it('does not deflate when locked', () => {
    const s = createState();
    s.state = STATES.LOCKED;
    s.fill = 50;
    tick(s, 1);
    expect(s.fill).toBe(50);
  });
});

describe('pop', () => {
  it('locks the current fill', () => {
    const s = createState();
    s.fill = 60;
    pop(s);
    expect(s.state).toBe(STATES.LOCKED);
    expect(s.fill).toBe(60);
  });

  it('only pops while inflating', () => {
    const s = createState();
    s.state = STATES.BURST;
    pop(s);
    expect(s.state).toBe(STATES.BURST);
  });
});

describe('reset', () => {
  it('returns to empty inflating state', () => {
    const s = createState();
    s.fill = 100;
    s.state = STATES.LOCKED;
    reset(s);
    expect(s.fill).toBe(0);
    expect(s.state).toBe(STATES.INFLATING);
  });
});

describe('volume', () => {
  it('maps fill to 0..1 capped at MAX_VOLUME_FILL', () => {
    const s = createState();
    s.fill = 50;
    expect(volume(s)).toBeCloseTo(0.5);
    s.fill = 110;
    expect(volume(s)).toBe(1);
  });

  it('is 0 during burst', () => {
    const s = createState();
    s.state = STATES.BURST;
    s.fill = 80;
    expect(volume(s)).toBe(0);
  });
});

describe('isDanger', () => {
  it('is true when inflating above DANGER_FILL', () => {
    const s = createState();
    s.fill = CONFIG.DANGER_FILL + 1;
    expect(isDanger(s)).toBe(true);
  });

  it('is false at or below DANGER_FILL', () => {
    const s = createState();
    s.fill = CONFIG.DANGER_FILL;
    expect(isDanger(s)).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — cannot resolve `../src/state.js` / exports undefined.

- [ ] **Step 3: Implement `src/state.js`**

```js
export const STATES = {
  INFLATING: 'inflating',
  BURST: 'burst',
  LOCKED: 'locked',
};

export const CONFIG = {
  MAX_VOLUME_FILL: 100, // fill that equals 100% volume
  BURST_FILL: 120,      // fill at/above which the balloon bursts
  DANGER_FILL: 90,      // fill above which danger styling applies
  PUMP_INCREMENT: 7,    // fill added per pump
  DEFLATE_RATE: 12,     // fill lost per second when idle
};

export function createState() {
  return { fill: 0, state: STATES.INFLATING };
}

export function pump(s) {
  if (s.state !== STATES.INFLATING) return s;
  s.fill += CONFIG.PUMP_INCREMENT;
  if (s.fill >= CONFIG.BURST_FILL) {
    s.fill = CONFIG.BURST_FILL;
    s.state = STATES.BURST;
  }
  return s;
}

export function tick(s, dt) {
  if (s.state !== STATES.INFLATING) return s;
  s.fill = Math.max(0, s.fill - CONFIG.DEFLATE_RATE * dt);
  return s;
}

export function pop(s) {
  if (s.state !== STATES.INFLATING) return s;
  s.state = STATES.LOCKED;
  return s;
}

export function reset(s) {
  s.fill = 0;
  s.state = STATES.INFLATING;
  return s;
}

export function volume(s) {
  if (s.state === STATES.BURST) return 0;
  return Math.min(s.fill, CONFIG.MAX_VOLUME_FILL) / CONFIG.MAX_VOLUME_FILL;
}

export function isDanger(s) {
  return s.state === STATES.INFLATING && s.fill > CONFIG.DANGER_FILL;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS — all tests green.

- [ ] **Step 5: Commit**

```bash
git add src/state.js test/state.test.js
git commit -m "feat: add pure balloon state machine with tests"
```

---

### Task 3: Audio module

Wraps the Web Audio API. A single oscillator through a gain node. The
`AudioContext` must be created/resumed from a user gesture (browser autoplay
policy), so `start()` is called on the first Space press from `input.js`.

**Files:**
- Create: `src/audio.js`

- [ ] **Step 1: Implement `src/audio.js`**

```js
// Web Audio wrapper: a single oscillator routed through a gain node.
// volume is 0..1; we scale it down so full volume is comfortable, not painful.
const MAX_GAIN = 0.2;
const FREQUENCY = 220; // A3, a calm tone

let ctx = null;
let osc = null;
let gain = null;

export function start() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  osc = ctx.createOscillator();
  gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = FREQUENCY;
  gain.gain.value = 0;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
}

export function setVolume(v) {
  if (!gain || !ctx) return;
  // Smooth the change slightly to avoid clicks.
  const target = Math.max(0, Math.min(1, v)) * MAX_GAIN;
  gain.gain.setTargetAtTime(target, ctx.currentTime, 0.02);
}

export function stop() {
  if (ctx) ctx.suspend();
}

// A short decaying white-noise burst — used for both the deliberate pop and
// the over-inflation burst. No-op if the audio context hasn't started yet.
export function playPop() {
  if (!ctx) return;
  const dur = 0.12;
  const bufferSize = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize); // decaying noise
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const popGain = ctx.createGain();
  popGain.gain.value = 0.5;
  noise.connect(popGain);
  popGain.connect(ctx.destination);
  noise.start();
}
```

- [ ] **Step 2: Commit**

```bash
git add src/audio.js
git commit -m "feat: add web audio oscillator wrapper with pop sound"
```

> Verified in browser during Task 7 (tone audible and tracks balloon size).

---

### Task 4: Render module

Pure view. Given `{ fill, volume, state, danger }` it updates the DOM. No game
logic here. It expects these elements to exist (created in Task 7):
`#balloon`, `#volume-readout`, `#volume-bar-fill`, `#reset-btn`, `#stage`.

**Files:**
- Create: `src/render.js`

- [ ] **Step 1: Implement `src/render.js`**

```js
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
```

- [ ] **Step 2: Commit**

```bash
git add src/render.js
git commit -m "feat: add dom renderer for balloon view"
```

---

### Task 5: Input module

Binds keyboard and click events to state/audio actions. Holding Space fires
repeated `keydown` events (OS key-repeat) which naturally produces steady
pumping; we ignore the auto-repeat flag intentionally so holding pumps.

**Files:**
- Create: `src/input.js`

- [ ] **Step 1: Implement `src/input.js`**

```js
import { pump, pop, reset, STATES } from './state.js';
import { start as startAudio, playPop } from './audio.js';

// Wire all input events. `getState` returns the live state object; `state`
// functions mutate it in place. `onChange` lets main trigger an immediate
// render after discrete events (pop/reset) instead of waiting for the loop.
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
```

- [ ] **Step 2: Commit**

```bash
git add src/input.js
git commit -m "feat: add keyboard and click input bindings"
```

---

### Task 6: Main wiring + game loop

Creates state, renderer, binds input, and runs the `requestAnimationFrame`
loop. Each frame: compute `dt`, `tick` state, push volume to audio, render.
Handles the BURST → reset transition after a short flourish delay.

**Files:**
- Create: `src/main.js`

- [ ] **Step 1: Implement `src/main.js`**

```js
import './style.css';
import {
  createState, tick, reset, volume, isDanger, STATES,
} from './state.js';
import { setVolume, playPop } from './audio.js';
import { createRenderer } from './render.js';
import { bindInput } from './input.js';

const BURST_FLOURISH_MS = 700;

const state = createState();
const render = createRenderer();

function view() {
  return {
    fill: state.fill,
    volume: volume(state),
    state: state.state,
    danger: isDanger(state),
  };
}

bindInput(state, () => render(view()));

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
```

- [ ] **Step 2: Commit**

```bash
git add src/main.js
git commit -m "feat: wire modules and game loop"
```

---

### Task 7: Markup, styles, and browser verification

Creates the HTML entry and styling, then runs the app to verify the full
experience end-to-end.

**Files:**
- Create: `index.html`
- Create: `src/style.css`

- [ ] **Step 1: Create `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Bad Volume Controller</title>
  </head>
  <body>
    <main id="stage">
      <h1>Pump it up</h1>
      <p class="hint">
        Hold <kbd>Space</kbd> to pump &middot; click the balloon to lock the volume
      </p>

      <div class="balloon-area">
        <div id="balloon" role="button" tabindex="0" aria-label="Balloon — click to lock volume">
          🎈
        </div>
      </div>

      <div class="volume">
        <div class="volume-bar"><div id="volume-bar-fill"></div></div>
        <span id="volume-readout">0%</span>
      </div>

      <button id="reset-btn" hidden aria-label="Reset">↻ Reset</button>
    </main>

    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

- [ ] **Step 2: Create `src/style.css`**

```css
:root {
  --bg: #0f1020;
  --fg: #f4f4ff;
  --accent: #5ad1ff;
  --danger: #ff4d5e;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  background: radial-gradient(circle at 50% 20%, #1b1d3a, var(--bg));
  color: var(--fg);
  min-height: 100vh;
}

#stage {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  transition: background 0.2s;
}

h1 { margin: 0; font-size: 2rem; }
.hint { margin: 0; opacity: 0.7; }
kbd {
  background: #2a2c50;
  border-radius: 4px;
  padding: 0.1em 0.4em;
  font-family: inherit;
}

.balloon-area {
  height: 320px;
  display: flex;
  align-items: center;
  justify-content: center;
}

#balloon {
  font-size: 120px;
  line-height: 1;
  cursor: pointer;
  user-select: none;
  transform-origin: center bottom;
  transition: transform 0.08s ease-out, filter 0.2s;
}

/* Danger zone: balloon strains and the stage flashes red. */
#stage.danger { background: radial-gradient(circle at 50% 20%, #3a1b22, var(--bg)); }
#stage.danger #balloon {
  filter: hue-rotate(-40deg) saturate(1.6) drop-shadow(0 0 18px var(--danger));
  animation: wobble 0.18s infinite;
}

@keyframes wobble {
  0%, 100% { rotate: -3deg; }
  50% { rotate: 3deg; }
}

/* Burst: balloon vanishes with a flash. */
#stage.burst #balloon { animation: burst 0.3s forwards; }
@keyframes burst {
  0% { transform: scale(1.6); filter: brightness(2); }
  100% { transform: scale(0); opacity: 0; }
}

/* Locked: balloon dims and gets a selected glow. */
#stage.locked #balloon {
  filter: drop-shadow(0 0 24px var(--accent));
  cursor: default;
}

.volume {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: min(320px, 80vw);
}
.volume-bar {
  flex: 1;
  height: 12px;
  background: #2a2c50;
  border-radius: 999px;
  overflow: hidden;
}
#volume-bar-fill {
  height: 100%;
  width: 0%;
  background: linear-gradient(90deg, var(--accent), var(--danger));
  transition: width 0.08s linear;
}
#volume-readout { font-variant-numeric: tabular-nums; min-width: 3ch; }

#reset-btn {
  background: var(--accent);
  color: #05202c;
  border: 0;
  border-radius: 999px;
  padding: 0.6rem 1.4rem;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
}
```

- [ ] **Step 3: Run the dev server**

Run: `npm run dev`
Expected: Vite prints a local URL (e.g. `http://localhost:5173`).

- [ ] **Step 4: Manual verification in browser**

Open the URL and confirm:
1. A balloon emoji is visible; volume reads `0%`.
2. Holding **Space** grows the balloon, the volume % and bar rise, and a tone
   becomes audible and gets louder as it grows.
3. Releasing Space → balloon slowly shrinks and the tone quiets.
4. Pumping past ~90% → stage flashes red and the balloon wobbles (danger zone).
5. Continuing to pump → balloon bursts with a pop sound, volume snaps to 0%,
   the tone cuts, then a fresh balloon appears.
6. Clicking the balloon (while inflating) → a pop sound plays, volume locks,
   balloon gets a glow, the tone holds steady, and a **↻ Reset** button appears.
7. Clicking **Reset** → balloon empties to 0% and becomes pumpable again.

- [ ] **Step 5: Commit**

```bash
git add index.html src/style.css
git commit -m "feat: add markup, styling, and pop/danger animations"
```

---

## Notes for the implementer

- **Why `dt` is clamped** in the loop: switching tabs pauses rAF; on return the
  first frame's `dt` would be huge and deflate the balloon instantly. Clamping
  to 0.1s avoids that.
- **Autoplay policy:** the tone cannot start until a user gesture. The first
  Space press calls `startAudio()`. This is intentional — do not call it on page
  load.
- **Holding Space:** we rely on OS key-repeat for continuous pumping and do not
  filter `event.repeat`. If pumping feels too fast/slow, tune `PUMP_INCREMENT`
  in `src/state.js`.
