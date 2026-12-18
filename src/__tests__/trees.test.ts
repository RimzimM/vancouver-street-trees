import type { Polygon } from "geojson";
import { geoArea } from "d3-geo";
import { sampleTreeData } from "@/lib/sampleData";
import {
  areaKm2,
  areaStats,
  avgHeightFor,
  countFor,
  describeValue,
  genusMix,
  ordinal,
  rewind,
  type AreaFeature,
} from "@/lib/trees";

// A ~1.1 km x 1.1 km square near Vancouver, wound counter-clockwise (GeoJSON style).
const ccwSquare: AreaFeature = {
  type: "Feature",
  properties: { name: "Square" },
  geometry: {
    type: "Polygon",
    coordinates: [[[-123.1, 49.25], [-123.085, 49.25], [-123.085, 49.26], [-123.1, 49.26], [-123.1, 49.25]]],
  } as Polygon,
};

describe("rewind and areaKm2", () => {
  it("fixes counter-clockwise rings that d3 would read as the whole globe", () => {
    expect(geoArea(ccwSquare)).toBeGreaterThan(2 * Math.PI);
    expect(geoArea(rewind(ccwSquare))).toBeLessThan(0.001);
  });

  it("leaves correctly wound rings alone", () => {
    const once = rewind(ccwSquare);
    expect(rewind(once).geometry).toEqual(once.geometry);
  });

  it("measures area in square kilometres", () => {
    // 0.015° lon x 0.01° lat at 49.25°N ≈ 1.09 km x 1.11 km
    expect(areaKm2(rewind(ccwSquare))).toBeCloseTo(1.21, 1);
  });
});

describe("statistics", () => {
  const data = sampleTreeData();
  const areas = Object.fromEntries(data.boundaries.features.map((f) => [f.properties.name, areaKm2(f)]));

  it("counts all trees or one genus per neighbourhood", () => {
    expect(countFor(data, "Kitsilano", "ALL")).toBe(9507);
    expect(countFor(data, "Kitsilano", "PRUNUS")).toBeGreaterThan(0);
    expect(countFor(data, "Nowhere", "ALL")).toBe(0);
  });

  it("ranks neighbourhoods 1..n by the chosen measure", () => {
    const stats = areaStats(data, "ALL", "count", areas);
    expect(stats).toHaveLength(22);
    const top = stats.find((s) => s.rank === 1)!;
    expect(top.name).toBe("Hastings-Sunrise");
    expect(new Set(stats.map((s) => s.rank)).size).toBe(22);
  });

  it("computes density from count and area", () => {
    const s = areaStats(data, "ALL", "density", areas).find((x) => x.name === "West End")!;
    expect(s.density).toBeCloseTo(s.count / s.areaKm2);
  });

  it("weights average height by tree count", () => {
    const d = {
      ...data,
      rows: [
        { area: "A", genus: "ACER", count: 1, avgHeight: 10 },
        { area: "A", genus: "PRUNUS", count: 3, avgHeight: 6 },
      ],
    };
    expect(avgHeightFor(d, "A", "ALL")).toBeCloseTo(7);
    expect(avgHeightFor(d, "A", "ACER")).toBe(10);
    expect(avgHeightFor(d, "B", "ALL")).toBeNull();
  });

  it("returns the genus mix for a neighbourhood, largest first", () => {
    const mix = genusMix(data, "Kitsilano");
    expect(mix[0].count).toBeGreaterThanOrEqual(mix[1].count);
    expect(genusMix(data, null)).toBe(data.topGenera);
  });
});

describe("formatting", () => {
  it("writes ordinals", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual([
      "1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd",
    ]);
  });

  it("describes values in natural word order", () => {
    expect(describeValue(1369, "count", "cherry & plum trees")).toBe("1,369 cherry & plum trees");
    expect(describeValue(283.4, "density", "trees")).toBe("283 trees per km²");
  });
});
