# Bad Volume Controller — Design Spec

**Date:** 2026-05-29
**Status:** Approved

## Concept

A single-screen balloon minigame that doubles as a volume controller. The user
presses **Space** to pump a balloon bigger; it slowly deflates when idle. The
balloon's size **is** the volume (0–100%), and a looping Web Audio tone plays
continuously at that live volume so the user hears it rise and fall. Pumping too
hard pushes the balloon into a danger zone where it can **burst**, resetting the
volume to 0. **Clicking the balloon pops it on purpose**, locking in the current
volume. A reset icon restarts the game.

## Size ↔ Volume Mapping

- Balloon `fill` ranges `0 → 120`.
- `volume% = min(fill, 100)` — 100% volume is reachable.
- `fill > 90` → **danger zone**: balloon turns red, wobbles/strains, warning glow.
- `fill ≥ 120` → **burst**: pop animation + sound, volume resets to 0, fresh balloon.

Reaching max volume requires flirting with the burst threshold; idle deflation
gives the user room to back off.

## Tuning Parameters (tweakable constants)

- **Pump increment:** ~+7 fill per Space press (key-repeat throttled so holding
  Space ≈ steady pumping).
- **Deflate rate:** ~12 fill/second when idle.

## State Machine

- `INFLATING` — pumping/deflating; audio live at current volume.
- `BURST` — auto-pop triggered by `fill ≥ 120`; transitions back to `INFLATING`
  at fill 0.
- `LOCKED` — user clicked the balloon: volume frozen, audio holds at the locked
  level, balloon shows a "selected" state, reset icon appears.
- **Reset** (icon click) → `INFLATING` at fill 0.

## Tech & Structure

Vite + vanilla JS (no framework).

```
index.html          markup + balloon container
src/main.js         entry; wires modules + the game loop (requestAnimationFrame)
src/state.js        fill value, state machine, physics (pump/deflate/burst)
src/audio.js        Web Audio: oscillator + gain; setVolume(0..1), start/stop
src/input.js        Space keydown (pump) + balloon click (pop) + reset click
src/render.js       scales balloon (CSS transform), volume readout, danger styling
src/style.css
```

### Module responsibilities

- **state.js** — owns `fill` and the current state. Exposes `pump()`,
  `tick(dt)` (applies deflation, checks burst), `pop()` (→ LOCKED), `reset()`,
  and getters for `fill`, `volume` (0–1), and `state`. No DOM, no audio.
- **audio.js** — wraps Web Audio API. A single oscillator (or small chord)
  through a gain node. `start()` (lazily resumes the AudioContext on first user
  gesture — browser autoplay policy), `setVolume(0..1)`, `stop()`.
- **input.js** — binds Space (pump, with key-repeat handling), balloon click
  (pop), and reset-icon click. Calls into state/audio. Triggers audio start on
  the first Space press to satisfy the autoplay gesture requirement.
- **render.js** — pure view. Given `{fill, volume, state}`, scales the balloon
  via CSS `transform: scale()`, updates the volume readout, applies danger-zone
  styling, and plays burst/pop flourishes.
- **main.js** — creates the modules, runs the `requestAnimationFrame` loop:
  each frame `state.tick(dt)`, push volume to audio, render.

## Rendering

- Balloon as a scalable SVG sized via CSS `transform: scale()` derived from
  `fill`.
- Volume readout (number + bar).
- Danger-zone treatment: red color shift, shake/wobble, warning glow when
  `fill > 90`.
- Pop flourish (e.g., confetti / burst graphic + sound) on both burst and
  deliberate pop.

## Out of Scope (YAGNI)

- No persistence, settings, or multiple audio tracks.
- No mobile/touch pump control (desktop keyboard demo).
- No real system-volume integration — the demo controls its own audio.
