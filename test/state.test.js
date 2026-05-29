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
