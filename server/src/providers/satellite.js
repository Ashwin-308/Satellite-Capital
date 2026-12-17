import { centroid, areaHa } from '../core/geometry.js';
import { policy } from '../scoring/policy.js';

/**
 * SATELLITE PROVIDER INTERFACE
 *   getObservations({ polygon, crs, crop }) -> Promise<{ source: string, seasons: number[][] }>
 * seasons = monthly vegetation index values (0..1), one 12-value array per past season.
 *
 * This simulated provider is deterministic: the same plot always gives the same data.
 * To go live, write a provider with the same method that reads Sentinel-2 imagery
 * and computes NDVI inside the polygon, then return it from createSatelliteProvider().
 */
function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const simulated = {
  name: 'simulated',
  async getObservations({ polygon, crs = 'local', crop }) {
    const c = policy.crops[crop];
    const [cx, cy] = centroid(polygon);
    const r = rng(Math.floor(cx * 31 + cy * 17 + areaHa(polygon, crs) * 1000) + crop.length * 7);
    const plotQuality = 0.8 + r() * 0.25;
    const seasons = [0, 1, 2].map(() => {
      const seasonFactor = 0.85 + r() * 0.3;
      return Array.from({ length: 12 }, (_, m) => {
        const d = Math.min(Math.abs(m - c.peakMonth), 12 - Math.abs(m - c.peakMonth));
        const v = 0.18 + c.amplitude * plotQuality * seasonFactor * Math.exp((-d * d) / 9.68) + (r() - 0.5) * 0.04;
        return Number(Math.min(0.9, v).toFixed(2));
      });
    });
    return { source: 'simulated', seasons };
  },
};

export const createSatelliteProvider = () => simulated;
