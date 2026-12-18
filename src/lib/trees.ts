import { geoArea } from "d3-geo";
import type { Feature, FeatureCollection, Polygon, MultiPolygon } from "geojson";
import { ALL } from "./genera";

/* ---------- Shapes of the data the page passes to the explorer ---------- */

export type AreaFeature = Feature<Polygon | MultiPolygon, { name: string }>;

export interface CountRow {
  area: string | null;
  genus: string;
  count: number;
  avgHeight: number | null;
}

export interface TreeData {
  /** Total trees in the dataset, including those with no neighbourhood. */
  total: number;
  /** Trees per neighbourhood, all types. */
  totals: Record<string, number>;
  /** Count and average height per neighbourhood and genus, for the genera we track. */
  rows: CountRow[];
  /** Most common genera city-wide. */
  topGenera: Array<{ genus: string; count: number }>;
  /** Most common cherry and plum varieties. */
  cherryVarieties: Array<{ name: string; count: number }>;
  boundaries: FeatureCollection<Polygon | MultiPolygon, { name: string }>;
  fetchedAt: string;
}

export type Metric = "count" | "density";

/* ---------- Geometry ---------- */

const EARTH_RADIUS_KM = 6371.0088;

/**
 * GeoJSON polygons wind counter-clockwise, but d3-geo works on the sphere and
 * expects clockwise rings; a counter-clockwise ring means "everything except
 * this shape". Reverse any ring whose area is more than half the sphere.
 */
export function rewind<T extends AreaFeature>(feature: T): T {
  const fix = (rings: number[][][]) => {
    const poly = { type: "Polygon" as const, coordinates: rings };
    if (geoArea(poly) > 2 * Math.PI) {
      return rings.map((r) => [...r].reverse());
    }
    return rings;
  };
  const g = feature.geometry;
  const geometry =
    g.type === "Polygon"
      ? { ...g, coordinates: fix(g.coordinates) }
      : { ...g, coordinates: g.coordinates.map(fix) };
  return { ...feature, geometry } as T;
}

/** Area of a (correctly wound) feature in square kilometres. */
export function areaKm2(feature: AreaFeature): number {
  return geoArea(feature) * EARTH_RADIUS_KM * EARTH_RADIUS_KM;
}

/* ---------- Statistics ---------- */

export interface AreaStat {
  name: string;
  count: number;
  areaKm2: number;
  density: number;
  /** 1 = highest value for the current metric. */
  rank: number;
  avgHeight: number | null;
}

/** Count for one neighbourhood and genus selection. */
export function countFor(data: TreeData, area: string, genus: string): number {
  if (genus === ALL) return data.totals[area] ?? 0;
  return data.rows.find((r) => r.area === area && r.genus === genus)?.count ?? 0;
}

export function avgHeightFor(data: TreeData, area: string, genus: string): number | null {
  const rows = data.rows.filter(
    (r) => r.area === area && (genus === ALL || r.genus === genus) && r.avgHeight != null,
  );
  const n = rows.reduce((s, r) => s + r.count, 0);
  if (!n) return null;
  return rows.reduce((s, r) => s + (r.avgHeight ?? 0) * r.count, 0) / n;
}

/** One row per neighbourhood for the selected genus, ranked by the metric. */
export function areaStats(
  data: TreeData,
  genus: string,
  metric: Metric,
  areas: Record<string, number>,
): AreaStat[] {
  const stats = Object.entries(areas).map(([name, km2]) => {
    const count = countFor(data, name, genus);
    return {
      name,
      count,
      areaKm2: km2,
      density: km2 > 0 ? count / km2 : 0,
      rank: 0,
      avgHeight: avgHeightFor(data, name, genus),
    };
  });
  const value = (s: AreaStat) => (metric === "count" ? s.count : s.density);
  [...stats]
    .sort((a, b) => value(b) - value(a) || a.name.localeCompare(b.name))
    .forEach((s, i) => (s.rank = i + 1));
  return stats;
}

/** Genus mix for one neighbourhood (or the whole city when area is null). */
export function genusMix(data: TreeData, area: string | null): Array<{ genus: string; count: number }> {
  if (area == null) return data.topGenera;
  const byGenus = new Map<string, number>();
  for (const r of data.rows) {
    if (r.area === area) byGenus.set(r.genus, (byGenus.get(r.genus) ?? 0) + r.count);
  }
  return [...byGenus.entries()]
    .map(([genus, count]) => ({ genus, count }))
    .sort((a, b) => b.count - a.count);
}

/* ---------- Formatting ---------- */

const nf = new Intl.NumberFormat("en-CA");
export const formatInt = (n: number) => nf.format(Math.round(n));

export function formatMetric(value: number, metric: Metric): string {
  return metric === "count" ? formatInt(value) : `${formatInt(value)} per km²`;
}

/** "1,369 cherry & plum trees" or "283 cherry & plum trees per km²". */
export function describeValue(value: number, metric: Metric, subject: string): string {
  return metric === "count" ? `${formatInt(value)} ${subject}` : `${formatInt(value)} ${subject} per km²`;
}

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
