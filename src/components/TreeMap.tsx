"use client";

import { geoMercator, geoPath } from "d3-geo";
import { useMemo, useState } from "react";
import type { AreaStat, Metric, TreeData } from "@/lib/trees";
import { describeValue, ordinal } from "@/lib/trees";

const WIDTH = 640;
const HEIGHT = 440;

interface Props {
  boundaries: TreeData["boundaries"];
  stats: Map<string, AreaStat>;
  metric: Metric;
  color: (value: number) => string;
  selected: string | null;
  onSelect: (name: string | null) => void;
  subject: string;
}

/**
 * Choropleth drawn as plain SVG with d3-geo (no map tiles, no map library).
 * Each neighbourhood is a keyboard-focusable button with a full text label,
 * so the map works with a keyboard and a screen reader.
 */
export function TreeMap({ boundaries, stats, metric, color, selected, onSelect, subject }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);

  const paths = useMemo(() => {
    const projection = geoMercator().fitExtent(
      [
        [8, 8],
        [WIDTH - 8, HEIGHT - 8],
      ],
      boundaries,
    );
    const path = geoPath(projection);
    return boundaries.features.map((f) => ({
      name: f.properties.name,
      d: path(f) ?? "",
      centroid: path.centroid(f),
    }));
  }, [boundaries]);

  const active = hovered ?? selected;
  const activeStat = active ? stats.get(active) : undefined;
  const value = (s: AreaStat) => (metric === "count" ? s.count : s.density);

  return (
    <div>
      {/* Hover/focus readout sits above the map so it never covers a neighbourhood. */}
      <p aria-hidden="true" className="min-h-6 text-sm text-slate-600">
        {activeStat ? (
          <>
            <span className="font-semibold text-slate-900">{activeStat.name}</span>
            {" · "}
            {describeValue(value(activeStat), metric, subject)}
            {" · "}
            {ordinal(activeStat.rank)} of {stats.size}
          </>
        ) : (
          "Hover over or tab to a neighbourhood"
        )}
      </p>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="mt-2 h-auto w-full"
        role="group"
        aria-label={`Map of Vancouver neighbourhoods shaded by ${subject}`}
      >
        {paths.map((p) => {
          const s = stats.get(p.name);
          if (!s) return null;
          const isSelected = selected === p.name;
          const label = `${p.name}: ${describeValue(value(s), metric, subject)}, ${ordinal(s.rank)} of ${stats.size}`;
          return (
            <path
              key={p.name}
              d={p.d}
              fill={color(value(s))}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={label}
              data-name={p.name}
              onClick={() => onSelect(isSelected ? null : p.name)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(isSelected ? null : p.name);
                }
              }}
              onMouseEnter={() => setHovered(p.name)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(p.name)}
              onBlur={() => setHovered(null)}
              className={`cursor-pointer outline-none transition-[stroke-width] ${
                isSelected
                  ? "stroke-slate-900 [stroke-width:3]"
                  : "stroke-white [stroke-width:1] hover:[stroke-width:2.5] focus-visible:stroke-slate-900 focus-visible:[stroke-width:3]"
              }`}
            />
          );
        })}
        {/* Draw the selected outline on top so neighbours don't cover it. */}
        {selected && (
          <path
            d={paths.find((p) => p.name === selected)?.d}
            fill="none"
            className="pointer-events-none stroke-slate-900 [stroke-width:3]"
            aria-hidden="true"
          />
        )}
      </svg>

    </div>
  );
}
