// Pure stroke detection for the bike-pump piston. No DOM — `y` is a normalized
// piston position (0 = fully up/top, 1 = fully down/bottom). A pump fires on a
// completed down-stroke: the piston must charge at the top, then reach the
// bottom to release one pump of air.
export const STROKE_CONFIG = {
  TOP_THRESHOLD: 0.2,    // at/below this y, the piston recharges
  BOTTOM_THRESHOLD: 0.8, // at/above this y (while charged), a pump fires
};

export function createStroke() {
  return { y: 0, charged: true };
}

// Returns true exactly once per completed down-stroke.
export function updateStroke(stroke, y) {
  stroke.y = Math.max(0, Math.min(1, y));

  if (stroke.y <= STROKE_CONFIG.TOP_THRESHOLD) {
    stroke.charged = true;
  }

  if (stroke.y >= STROKE_CONFIG.BOTTOM_THRESHOLD && stroke.charged) {
    stroke.charged = false;
    return true;
  }

  return false;
}
