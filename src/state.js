export const STATES = {
  INFLATING: 'inflating',
  BURST: 'burst',
  LOCKED: 'locked',
};

export const CONFIG = {
  MAX_VOLUME_FILL: 100, // fill that equals 100% volume
  BURST_FILL: 120,      // fill at/above which the balloon bursts
  DANGER_FILL: 90,      // fill above which danger styling applies
  PUMP_INCREMENT: 14,   // fill added per completed pump stroke
  DEFLATE_RATE: 8,      // fill lost per second when idle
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
