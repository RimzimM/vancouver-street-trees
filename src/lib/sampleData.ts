import type { MultiPolygon, Polygon } from "geojson";
import { GENERA } from "./genera";
import { rewind, type AreaFeature, type TreeData } from "./trees";

/**
 * Offline sample for tests and for running without network access
 * (TREES_SAMPLE_DATA=1). Neighbourhood totals match the real dataset in
 * Dec 2026; per-genus splits and the rectangular "map" are synthetic.
 */
const TOTALS: Record<string, number> = {
  "Arbutus Ridge": 6284,
  Downtown: 7130,
  "Dunbar-Southlands": 9719,
  Fairview: 4604,
  "Grandview-Woodland": 7038,
  "Hastings-Sunrise": 13656,
  "Kensington-Cedar Cottage": 13027,
  Kerrisdale: 9790,
  Killarney: 8474,
  Kitsilano: 9507,
  Marpole: 7769,
  "Mount Pleasant": 6488,
  Oakridge: 7109,
  "Renfrew-Collingwood": 13073,
  "Riley Park": 10100,
  Shaughnessy: 9422,
  "South Cambie": 3903,
  Strathcona: 3890,
  Sunset: 9902,
  "Victoria-Fraserview": 9099,
  "West End": 3943,
  "West Point Grey": 6535,
};

const SHARES = [0.23, 0.16, 0.05, 0.043, 0.037, 0.037, 0.034, 0.033, 0.025, 0.024];

function rect(col: number, row: number): Polygon {
  const w = 0.03;
  const h = 0.02;
  const x0 = -123.22 + col * w;
  const y0 = 49.29 - row * h;
  return {
    type: "Polygon",
    coordinates: [[[x0, y0], [x0, y0 - h], [x0 + w, y0 - h], [x0 + w, y0], [x0, y0]]],
  };
}

export function sampleTreeData(): TreeData {
  const names = Object.keys(TOTALS);
  const features: AreaFeature[] = names.map((name, i) =>
    rewind({
      type: "Feature",
      properties: { name },
      geometry: rect(i % 6, Math.floor(i / 6)) as Polygon | MultiPolygon,
    }),
  );

  const rows = names.flatMap((area, i) =>
    GENERA.map((g, j) => ({
      area,
      genus: g.key,
      // Vary the mix a little per neighbourhood so the maps differ.
      count: Math.round(TOTALS[area] * SHARES[j] * (0.6 + ((i * 7 + j * 3) % 9) / 10)),
      avgHeight: 6 + ((i + j * 2) % 10),
    })),
  );

  return {
    total: 184362,
    totals: TOTALS,
    rows,
    topGenera: [
      { genus: "ACER", count: 42032 },
      { genus: "PRUNUS", count: 29787 },
      { genus: "QUERCUS", count: 8986 },
      { genus: "FRAXINUS", count: 7936 },
      { genus: "CARPINUS", count: 6784 },
      { genus: "TILIA", count: 6753 },
      { genus: "THUJA", count: 6266 },
      { genus: "FAGUS", count: 6162 },
      { genus: "MAGNOLIA", count: 4613 },
      { genus: "MALUS", count: 4345 },
      { genus: "CRATAEGUS", count: 3957 },
      { genus: "ULMUS", count: 3628 },
    ],
    cherryVarieties: [
      { name: "KWANZAN FLOWERING CHERRY", count: 6000 },
      { name: "PISSARD PLUM", count: 5000 },
      { name: "AKEBONO FLOWERING CHERRY", count: 3000 },
    ],
    boundaries: { type: "FeatureCollection", features },
    fetchedAt: "2026-12-18T00:00:00.000Z",
  };
}
