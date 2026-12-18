import "server-only";
import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";
import { GENUS_KEYS } from "./genera";
import { rewind, type AreaFeature, type CountRow, type TreeData } from "./trees";

/**
 * City of Vancouver Open Data Portal (Opendatasoft Explore API v2.1).
 * All heavy lifting (grouping and counting 184k trees) happens on their
 * side; we only ever download a few hundred aggregated rows.
 */
const API = "https://opendata.vancouver.ca/api/explore/v2.1/catalog/datasets";
const TREES = `${API}/public-trees/records`;
const AREAS = `${API}/local-area-boundary/records`;
const PAGE = 100; // the API's maximum page size

/** Data refreshes at most once a day. */
const REVALIDATE_SECONDS = 60 * 60 * 24;

type Params = Record<string, string | number>;

async function get<T>(base: string, params: Params): Promise<T> {
  const url = new URL(base);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, { next: { revalidate: REVALIDATE_SECONDS } });
  if (!res.ok) throw new Error(`Open data request failed (${res.status}): ${url.pathname}`);
  return res.json() as Promise<T>;
}

/** Fetches every page of a grouped query. */
async function getAll<T>(base: string, params: Params): Promise<T[]> {
  const out: T[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const page = await get<{ results: T[] }>(base, { ...params, limit: PAGE, offset });
    out.push(...page.results);
    if (page.results.length < PAGE) return out;
  }
}

export async function fetchTreeData(): Promise<TreeData> {
  const inList = GENUS_KEYS.map((g) => `"${g}"`).join(",");

  const [totalsRows, genusRows, topGenera, cherry, areas, total] = await Promise.all([
    getAll<{ local_area: string | null; n: number }>(TREES, {
      select: "local_area,count(*) as n",
      group_by: "local_area",
    }),
    getAll<{ local_area: string | null; genus_name: string; n: number; h: number | null }>(TREES, {
      select: "local_area,genus_name,count(*) as n,avg(height_m) as h",
      where: `genus_name in (${inList})`,
      group_by: "local_area,genus_name",
    }),
    get<{ results: Array<{ genus_name: string; n: number }> }>(TREES, {
      select: "genus_name,count(*) as n",
      group_by: "genus_name",
      order_by: "n desc",
      limit: 12,
    }),
    get<{ results: Array<{ common_name: string; n: number }> }>(TREES, {
      select: "common_name,count(*) as n",
      where: 'genus_name="PRUNUS"',
      group_by: "common_name",
      order_by: "n desc",
      limit: 8,
    }),
    getAll<{ name: string; geom: { geometry: Polygon | MultiPolygon } }>(AREAS, {
      select: "name,geom",
    }),
    get<{ total_count: number }>(TREES, { limit: 0 }),
  ]);

  const totals: Record<string, number> = {};
  for (const r of totalsRows) if (r.local_area) totals[r.local_area] = r.n;

  const rows: CountRow[] = genusRows.map((r) => ({
    area: r.local_area,
    genus: r.genus_name,
    count: r.n,
    avgHeight: r.h,
  }));

  const boundaries: FeatureCollection<Polygon | MultiPolygon, { name: string }> = {
    type: "FeatureCollection",
    features: areas
      .map(
        (a): AreaFeature => ({
          type: "Feature",
          properties: { name: a.name },
          geometry: a.geom.geometry,
        }),
      )
      .map(rewind)
      .sort((a, b) => a.properties.name.localeCompare(b.properties.name)),
  };

  return {
    total: total.total_count,
    totals,
    rows,
    topGenera: topGenera.results.map((r) => ({ genus: r.genus_name, count: r.n })),
    cherryVarieties: cherry.results.map((r) => ({ name: r.common_name, count: r.n })),
    boundaries,
    fetchedAt: new Date().toISOString(),
  };
}
