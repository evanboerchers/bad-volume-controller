# Pump Visual + Drag-Input Redesign — Design Spec

**Date:** 2026-05-29
**Status:** Approved
**Supersedes:** the emoji balloon and Space-bar input from
`2026-05-29-balloon-volume-controller-design.md`. The state machine, audio,
volume mapping, danger/burst/locked behavior, and reset are unchanged.

## Goal

Replace the emoji balloon with hand-drawn SVG art (a glossy balloon connected
by a hose to a bike pump) and replace Space-bar pumping with a draggable pump
piston that the user works with the cursor.

## Art (hand-drawn SVG, no image files)

- **Balloon:** an SVG balloon — ellipse body filled with a radial gradient (red,
  classic look), a small triangular knot at the bottom, and a white elliptical
  highlight. It grows via the existing `scale()`-from-fill mapping.
- **Bike pump:** an SVG pump beside the balloon — a base, a cylinder, and a
  **piston rod + handle** on top. A curved **hose** runs from the pump nozzle to
  the balloon's knot.

## Input — drag the piston (Space removed)

- The user grabs the handle (`pointerdown`) and drags vertically; the handle
  follows the cursor within a fixed travel range, clamped to 0 (top) … 1 (bottom).
- A pump of air fires on each **completed down-stroke**: the piston must first
  reach the top threshold to become *charged*, then reach the bottom threshold
  while charged → fires `pump(state)` and clears the charge. The piston must be
  lifted to the top again before another pump can fire.
- The piston starts at the top, already charged, so the first down-stroke pumps.
- Unchanged behavior: the balloon slowly deflates when idle; **clicking the
  balloon** pops/locks the volume; the reset button restarts. The first
  `pointerdown` on the handle also starts the audio (autoplay gesture).

## New pure module: `src/pump-stroke.js`

Keeps stroke detection free of the DOM so it can be unit-tested like `state.js`.

```
STROKE_CONFIG = { TOP_THRESHOLD: 0.2, BOTTOM_THRESHOLD: 0.8 }
createStroke()            -> { y: 0, charged: true }
updateStroke(stroke, y)   -> boolean (true when a down-stroke completes)
```

`updateStroke` clamps `y` to 0..1 and stores it on `stroke.y`. If `y <=
TOP_THRESHOLD` it sets `charged = true`. If `y >= BOTTOM_THRESHOLD` and
`charged`, it clears `charged` and returns `true`; otherwise returns `false`.

## Wiring changes

- **`input.js`** (rewrite): pointer-based. On `pointerdown` of the handle, start
  audio (once) and begin dragging. On `pointermove` while dragging, map cursor Y
  to piston 0..1 over the handle's travel rect, call `updateStroke`; if it fires,
  call `pump(state)`. On `pointerup`/`pointercancel`, stop dragging. Balloon
  click → `pop` + `playPop`; reset button → `reset`. Space handling removed.
- **`render.js`**: in addition to scaling the balloon and the existing
  danger/burst/locked classes, it positions the piston handle from `pistonY`
  (translateY across the handle travel in px).
- **`main.js`**: owns the `stroke` object (from `createStroke`), passes it to
  `bindInput`, and includes `pistonY: stroke.y` in `view()`.
- **`state.js`**: tuning only — `PUMP_INCREMENT` 7 → 14, `DEFLATE_RATE` 12 → 8,
  so manual strokes out-pace deflation. API unchanged.
- **`index.html`** / **`style.css`**: replace the emoji with the balloon + pump
  + hose SVG; update the hint text to "drag the pump"; carry the
  danger/burst/locked visual treatments over to the SVG balloon; style the
  handle with a grab cursor.

## Tuning constants (adjust live)

- `PUMP_INCREMENT = 14`, `DEFLATE_RATE = 8`.
- `STROKE_CONFIG.TOP_THRESHOLD = 0.2`, `BOTTOM_THRESHOLD = 0.8`.

## Out of scope (unchanged from prior spec)

- No persistence, settings, mobile/touch tuning beyond what pointer events give
  for free, or real system-volume integration.
