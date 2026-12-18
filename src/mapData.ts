import { Container, Graphics } from "pixi.js";

export type MapRegion = "world" | "north-america" | "europe" | "asia";
type Position = [number, number];
type Geometry = { type: "Polygon" | "MultiPolygon"; coordinates: Position[][] | Position[][][] };
type Feature = { properties?: { ADMIN?: string; name?: string }; geometry: Geometry | null };
type FeatureCollection = { features: Feature[] };

const DATA_URL = "https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson";

function inRegion(lon: number, lat: number, region: MapRegion) {
  if (region === "north-america") return lon >= -170 && lon <= -50 && lat >= 5 && lat <= 85;
  if (region === "europe") return lon >= -25 && lon <= 60 && lat >= 30 && lat <= 75;
  if (region === "asia") return lon >= 25 && lon <= 180 && lat >= -15 && lat <= 80;
  return true;
}

function project([lon, lat]: Position): [number, number] {
  return [(lon + 180) / 360 * 1000, (90 - lat) / 180 * 520];
}

export async function addGeographicMap(layer: Container, region: MapRegion): Promise<number> {
  const response = await fetch(DATA_URL);
  if (!response.ok) throw new Error(`Map data request failed: ${response.status}`);
  const data = await response.json() as FeatureCollection;
  const outlines = new Graphics();
  let count = 0;

  for (const feature of data.features) {
    if (!feature.geometry) continue;
    const polygons = feature.geometry.type === "Polygon"
      ? [feature.geometry.coordinates as Position[][]]
      : feature.geometry.coordinates as Position[][][];
    let included = false;
    for (const polygon of polygons) {
      const ring = polygon[0];
      if (!ring || ring.length < 4) continue;
      const center = ring.reduce((acc, point) => [acc[0] + point[0] / ring.length, acc[1] + point[1] / ring.length], [0, 0]);
      if (!inRegion(center[0], center[1], region)) continue;
      included = true;
      const points = ring.map(project).flat();
      outlines.poly(points).fill({ color: 0x1d3448, alpha: 0.94 }).stroke({ color: 0x7893a5, width: 0.8, alpha: 0.75 });
      for (let i = 1; i < polygon.length; i++) {
        const hole = polygon[i];
        if (hole.length > 3) outlines.poly(hole.map(project).flat()).cut();
      }
    }
    if (included) count++;
  }
  layer.addChildAt(outlines, 0);
  return count;
}
