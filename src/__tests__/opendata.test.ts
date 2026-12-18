/**
 * @jest-environment node
 */
import { fetchTreeData } from "@/lib/opendata";

type Handler = (url: URL) => unknown;

function mockFetch(handler: Handler) {
  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    return { ok: true, status: 200, json: async () => handler(url) } as Response;
  }) as jest.Mock;
}

const square = {
  type: "Polygon",
  coordinates: [[[-123.1, 49.25], [-123.09, 49.25], [-123.09, 49.26], [-123.1, 49.26], [-123.1, 49.25]]],
};

describe("fetchTreeData", () => {
  it("pages through grouped results and shapes the data", async () => {
    // 150 genus rows -> needs two pages of 100
    const genusRows = Array.from({ length: 150 }, (_, i) => ({
      local_area: `Area ${i % 15}`,
      genus_name: i % 2 ? "ACER" : "PRUNUS",
      n: 10,
      h: 8,
    }));

    mockFetch((url) => {
      const p = url.searchParams;
      if (url.pathname.includes("local-area-boundary")) {
        return { results: [{ name: "Area 0", geom: { type: "Feature", geometry: square } }] };
      }
      if (p.get("limit") === "0") return { total_count: 184362, results: [] };
      if (p.get("group_by") === "local_area") {
        return { results: [{ local_area: "Area 0", n: 500 }, { local_area: null, n: 20 }] };
      }
      if (p.get("group_by") === "local_area,genus_name") {
        const offset = Number(p.get("offset"));
        return { results: genusRows.slice(offset, offset + 100) };
      }
      if (p.get("group_by") === "genus_name") return { results: [{ genus_name: "ACER", n: 42032 }] };
      if (p.get("group_by") === "common_name") return { results: [{ common_name: "KWANZAN FLOWERING CHERRY", n: 9 }] };
      throw new Error(`unexpected ${url}`);
    });

    const data = await fetchTreeData();

    expect(data.total).toBe(184362);
    expect(data.totals).toEqual({ "Area 0": 500 }); // trees with no neighbourhood are left out
    expect(data.rows).toHaveLength(150);
    expect(data.topGenera[0]).toEqual({ genus: "ACER", count: 42032 });
    expect(data.cherryVarieties[0].name).toBe("KWANZAN FLOWERING CHERRY");
    expect(data.boundaries.features[0].properties.name).toBe("Area 0");

    const genusCalls = (global.fetch as jest.Mock).mock.calls
      .map(([u]) => new URL(String(u)))
      .filter((u) => u.searchParams.get("group_by") === "local_area,genus_name");
    expect(genusCalls.map((u) => u.searchParams.get("offset"))).toEqual(["0", "100"]);
  });

  it("throws a helpful error when the API fails", async () => {
    global.fetch = jest.fn(async () => ({ ok: false, status: 503, json: async () => ({}) }) as Response) as jest.Mock;
    await expect(fetchTreeData()).rejects.toThrow("Open data request failed (503)");
  });
});
