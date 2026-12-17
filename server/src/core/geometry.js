/** Polygons are arrays of [x, y]. crs 'local' = metres on a flat grid, 'wgs84' = [longitude, latitude]. */

function toMetres(polygon, crs) {
  if (crs !== 'wgs84') return polygon;
  const lat0 = polygon.reduce((s, p) => s + p[1], 0) / polygon.length;
  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180);
  return polygon.map(([lon, lat]) => [lon * kx, lat * 110540]);
}

export function areaHa(polygon, crs = 'local') {
  const p = toMetres(polygon, crs);
  let sum = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2 / 10000;
}

export const centroid = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];

export function pointInPolygon(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const ccw = (a, b, c) => (c[1] - a[1]) * (b[0] - a[0]) > (b[1] - a[1]) * (c[0] - a[0]);
const segmentsCross = (a, b, c, d) => ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);

/** True if the two polygons share any area (edges cross, or one contains the other). */
export function polygonsOverlap(a, b) {
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      if (segmentsCross(a[i], a[(i + 1) % a.length], b[j], b[(j + 1) % b.length])) return true;
    }
  }
  return pointInPolygon(a[0], b) || pointInPolygon(b[0], a) || pointInPolygon(centroid(a), b) || pointInPolygon(centroid(b), a);
}

export function validPolygon(polygon) {
  return (
    Array.isArray(polygon) && polygon.length >= 3 && polygon.length <= 200 &&
    polygon.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isFinite(n)))
  );
}
