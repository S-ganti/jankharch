import type { Ward } from "../data/types";

export interface Projection {
  width: number;
  height: number;
  toXY: (lon: number, lat: number) => [number, number];
}

/** Equirectangular projection scaled to a 1000-unit-wide box around the given wards. */
export function projectionFor(wards: Pick<Ward, "rings">[], width = 1000, pad = 16): Projection {
  let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
  for (const w of wards) for (const ring of w.rings) for (const [lon, lat] of ring) {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  if (!Number.isFinite(minLon)) return { width, height: width, toXY: () => [0, 0] };
  const k = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
  const spanX = (maxLon - minLon) * k || 1;
  const spanY = maxLat - minLat || 1;
  const scale = (width - pad * 2) / spanX;
  const height = Math.round(spanY * scale + pad * 2);
  return {
    width,
    height,
    toXY: (lon, lat) => [pad + (lon - minLon) * k * scale, pad + (maxLat - lat) * scale],
  };
}

export function pathFor(ward: Pick<Ward, "rings">, p: Projection): string {
  let d = "";
  for (const ring of ward.rings) {
    ring.forEach(([lon, lat], i) => {
      const [x, y] = p.toXY(lon, lat);
      d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    d += "Z";
  }
  return d;
}

export function centroid(ward: Pick<Ward, "rings">, p: Projection): [number, number] {
  let sx = 0, sy = 0, n = 0;
  for (const [lon, lat] of ward.rings[0] ?? []) {
    const [x, y] = p.toXY(lon, lat);
    sx += x; sy += y; n++;
  }
  return n ? [sx / n, sy / n] : [0, 0];
}

/** Even-odd point-in-polygon across all rings (handles holes). */
export function containsPoint(ward: Pick<Ward, "rings">, lon: number, lat: number): boolean {
  let inside = false;
  for (const ring of ward.rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}
