import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Explorer } from "@/components/Explorer";
import { sampleTreeData } from "@/lib/sampleData";

describe("Explorer", () => {
  beforeEach(() => render(<Explorer data={sampleTreeData()} />));

  it("draws one focusable map shape per neighbourhood with a full text label", () => {
    const map = screen.getByRole("group", { name: /map of vancouver neighbourhoods/i });
    const shapes = within(map).getAllByRole("button");
    expect(shapes).toHaveLength(22);
    expect(within(map).getByRole("button", { name: /^Hastings-Sunrise: 13,656 trees, 1st of 22$/ })).toBeInTheDocument();
  });

  it("switches tree type and measure", async () => {
    await userEvent.click(screen.getByRole("radio", { name: "Cherry & plum" }));
    await userEvent.click(screen.getByRole("radio", { name: "Trees per km²" }));

    expect(screen.getByText("Cherry & plum by neighbourhood (per km²)")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /cherry & plum varieties/i })).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /cherry & plum trees per km²/ }).length,
    ).toBe(22);
  });

  it("selects a neighbourhood with the keyboard and can go back to the whole city", async () => {
    const kits = screen.getByRole("button", { name: /^Kitsilano:/ });
    kits.focus();
    await userEvent.keyboard("{Enter}");

    expect(kits).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { level: 2, name: "Kitsilano" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Most common trees in Kitsilano" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Show whole city" }));
    expect(screen.getByRole("heading", { level: 2, name: "All of Vancouver" })).toBeInTheDocument();
  });

  it("offers the same numbers as a ranked table", () => {
    const table = screen.getByRole("table", { name: /all trees by neighbourhood/i });
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(23); // header + 22
    expect(within(rows[1]).getByRole("rowheader")).toHaveTextContent("Hastings-Sunrise");
  });
});

describe("Explorer city totals", () => {
  it("includes trees with no neighbourhood in the city-wide count", async () => {
    const data = sampleTreeData();
    data.rows.push({ area: null, genus: "PRUNUS", count: 238, avgHeight: 10 });
    render(<Explorer data={data} />);
    await userEvent.click(screen.getByRole("radio", { name: "Cherry & plum" }));
    const expected = data.rows.filter((r) => r.genus === "PRUNUS").reduce((s, r) => s + r.count, 0);
    expect(screen.getByText(new Intl.NumberFormat("en-CA").format(expected))).toBeInTheDocument();
  });
});
