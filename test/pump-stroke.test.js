import { describe, it, expect } from 'vitest';
import { STROKE_CONFIG, createStroke, updateStroke } from '../src/pump-stroke.js';

describe('createStroke', () => {
  it('starts at the top, charged and ready', () => {
    const st = createStroke();
    expect(st.y).toBe(0);
    expect(st.charged).toBe(true);
  });
});

describe('updateStroke', () => {
  it('stores the clamped piston position', () => {
    const st = createStroke();
    updateStroke(st, 0.5);
    expect(st.y).toBe(0.5);
    updateStroke(st, 1.7);
    expect(st.y).toBe(1);
    updateStroke(st, -0.4);
    expect(st.y).toBe(0);
  });

  it('fires once when a charged piston reaches the bottom', () => {
    const st = createStroke(); // starts charged
    expect(updateStroke(st, STROKE_CONFIG.BOTTOM_THRESHOLD)).toBe(true);
  });

  it('does not fire again without recharging at the top', () => {
    const st = createStroke();
    updateStroke(st, 1); // fires, clears charge
    expect(updateStroke(st, 0.9)).toBe(false); // still down, not recharged
    expect(updateStroke(st, 1)).toBe(false);
  });

  it('recharges at the top and can fire a second stroke', () => {
    const st = createStroke();
    expect(updateStroke(st, 1)).toBe(true); // first pump
    updateStroke(st, STROKE_CONFIG.TOP_THRESHOLD); // recharge
    expect(updateStroke(st, 1)).toBe(true); // second pump
  });

  it('does not fire on a partial down-stroke', () => {
    const st = createStroke();
    expect(updateStroke(st, 0.5)).toBe(false);
  });
});
