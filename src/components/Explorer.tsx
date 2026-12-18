"use client";

import { scaleQuantize } from "d3-scale";
import { interpolateGreens, interpolateRdPu } from "d3-scale-chromatic";
import { useMemo, useState } from "react";
import { ALL, GENERA, genusLabel, titleCase } from "@/lib/genera";
import {
  areaKm2,
  areaStats,
  formatInt,
  formatMetric,
  genusMix,
  ordinal,
  type Metric,
  type TreeData,
} from "@/lib/trees";
import { TreeMap } from "./TreeMap";

const CLASSES = 5;

export function Explorer({ data }: { data: TreeData }) {
  const [genus, setGenus] = useState<string>(ALL);
  const [metric, setMetric] = useState<Metric>("count");
  const [selected, setSelected] = useState<string | null>(null);

  const areas = useMemo(
    () => Object.fromEntries(data.boundaries.features.map((f) => [f.properties.name, areaKm2(f)])),
    [data.boundaries],
  );

  const stats = useMemo(() => areaStats(data, genus, metric, areas), [data, genus, metric, areas]);
  const statMap = useMemo(() => new Map(stats.map((s) => [s.name, s])), [stats]);
  const valueOf = (s: (typeof stats)[number]) => (metric === "count" ? s.count : s.density);

  const max = Math.max(1, ...stats.map(valueOf));
  const interpolate = genus === "PRUNUS" || genus === "MAGNOLIA" || genus === "MALUS" ? interpolateRdPu : interpolateGreens;
  const palette = Array.from({ length: CLASSES }, (_, i) => interpolate(0.2 + (0.75 * i) / (CLASSES - 1)));
  const scale = scaleQuantize<string>().domain([0, max]).range(palette);

  const subject = genus === ALL ? "trees" : `${genusLabel(genus).toLowerCase()} trees`;
  const cityCount = stats.reduce((s, a) => s + a.count, 0);
  // City-wide total also counts trees with no neighbourhood recorded.
  const cityWide = data.rows.filter((r) => r.genus === genus).reduce((s, r) => s + r.count, 0);
  const sel = selected ? statMap.get(selected) : undefined;
  const mix = genusMix(data, selected).slice(0, 6);
  const mixTotal = selected ? (data.totals[selected] ?? 0) : data.total;
  const ranked = [...stats].sort((a, b) => a.rank - b.rank);
  const note = GENERA.find((g) => g.key === genus)?.note;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex flex-col gap-4">
        {/* Controls */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <fieldset>
            <legend className="text-sm font-semibold text-slate-800">Tree type</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {[ALL, ...GENERA.map((g) => g.key)].map((key) => {
                const active = genus === key;
                return (
                  <label
                    key={key}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-emerald-700 ${
                      active
                        ? "bg-emerald-800 text-white ring-emerald-800"
                        : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="genus"
                      value={key}
                      checked={active}
                      onChange={() => setGenus(key)}
                      className="sr-only"
                    />
                    {genusLabel(key)}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <legend className="sr-only">Measure</legend>
            <span aria-hidden="true" className="text-sm font-semibold text-slate-800">
              Measure
            </span>
            {(
              [
                ["count", "Number of trees"],
                ["density", "Trees per km²"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="radio"
                  name="metric"
                  value={key}
                  checked={metric === key}
                  onChange={() => setMetric(key)}
                  className="h-4 w-4 accent-emerald-700"
                />
                {label}
              </label>
            ))}
          </fieldset>
        </div>

        {/* Map */}
        <figure className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold text-slate-900">
              {genusLabel(genus)} by neighbourhood
              {metric === "density" ? " (per km²)" : ""}
            </span>
            <span className="text-sm text-slate-500">Select a neighbourhood for details</span>
          </figcaption>
          <div className="mt-3">
            <TreeMap
              boundaries={data.boundaries}
              stats={statMap}
              metric={metric}
              color={(v) => scale(v)}
              selected={selected}
              onSelect={setSelected}
              subject={subject}
            />
          </div>
          <Legend palette={palette} max={max} metric={metric} />
          {note && <p className="mt-3 text-sm text-slate-600">{note}</p>}
        </figure>
      </div>

      {/* Details panel */}
      <aside aria-labelledby="details-heading" className="flex flex-col gap-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-live="polite">
          <div className="flex items-start justify-between gap-2">
            <h2 id="details-heading" className="text-lg font-semibold text-slate-900">
              {sel ? sel.name : "All of Vancouver"}
            </h2>
            {sel && (
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-md px-2 py-1 text-sm font-medium text-emerald-800 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-700"
              >
                Show whole city
              </button>
            )}
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3">
            <Stat
              label={genus === ALL ? "Street trees" : genusLabel(genus)}
              value={formatInt(sel ? sel.count : genus === ALL ? data.total : cityWide)}
            />
            {sel ? (
              <>
                <Stat label="Per km²" value={formatInt(sel.density)} />
                <Stat label={`Rank by ${metric === "count" ? "number" : "density"}`} value={`${ordinal(sel.rank)} of ${stats.length}`} />
                <Stat
                  label="Share of city"
                  value={`${cityCount ? Math.round((sel.count / cityCount) * 100) : 0}%`}
                />
                {sel.avgHeight != null && genus !== ALL && (
                  <Stat label="Average height" value={`${sel.avgHeight.toFixed(1)} m`} />
                )}
              </>
            ) : (
              <>
                <Stat label="Neighbourhoods" value={String(stats.length)} />
                <Stat label="Top neighbourhood" value={ranked[0]?.name ?? "–"} small />
              </>
            )}
          </dl>
        </section>

        <section aria-labelledby="mix-heading" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 id="mix-heading" className="font-semibold text-slate-900">
            Most common trees{sel ? ` in ${sel.name}` : ""}
          </h2>
          <ol className="mt-3 space-y-2">
            {mix.map((m) => {
              const pct = mixTotal ? (m.count / mixTotal) * 100 : 0;
              return (
                <li key={m.genus} className="text-sm">
                  <div className="flex justify-between gap-2 text-slate-700">
                    <span>{genusLabel(m.genus)}</span>
                    <span className="tabular-nums text-slate-500">
                      {formatInt(m.count)} · {Math.round(pct)}%
                    </span>
                  </div>
                  <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-slate-100">
                    <div className="h-2 rounded-full bg-emerald-600" style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {genus === "PRUNUS" && data.cherryVarieties.length > 0 && (
          <section aria-labelledby="cherry-heading" className="rounded-2xl border border-pink-200 bg-pink-50 p-5">
            <h2 id="cherry-heading" className="font-semibold text-pink-950">
              Most planted cherry & plum varieties
            </h2>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-pink-950">
              {data.cherryVarieties.slice(0, 5).map((v) => (
                <li key={v.name}>
                  {titleCase(v.name)} <span className="text-pink-800/80">({formatInt(v.count)})</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </aside>

      {/* Accessible data table with the same numbers as the map */}
      <details className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-2">
        <summary className="cursor-pointer font-semibold text-slate-900">
          Show the numbers as a table
        </summary>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <caption className="sr-only">
              {genusLabel(genus)} by neighbourhood, ranked by {metric === "count" ? "number of trees" : "trees per km²"}
            </caption>
            <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="py-2 pr-4">Rank</th>
                <th scope="col" className="py-2 pr-4">Neighbourhood</th>
                <th scope="col" className="py-2 pr-4 text-right">Trees</th>
                <th scope="col" className="py-2 pr-4 text-right">Per km²</th>
                <th scope="col" className="py-2 text-right">Area (km²)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ranked.map((s) => (
                <tr key={s.name}>
                  <td className="py-2 pr-4 tabular-nums">{s.rank}</td>
                  <th scope="row" className="py-2 pr-4 font-medium text-slate-900">{s.name}</th>
                  <td className="py-2 pr-4 text-right tabular-nums">{formatInt(s.count)}</td>
                  <td className="py-2 pr-4 text-right tabular-nums">{formatInt(s.density)}</td>
                  <td className="py-2 text-right tabular-nums">{s.areaKm2.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function Stat({ label, value, small = false }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={`mt-0.5 font-semibold text-slate-900 ${small ? "text-base" : "text-xl"}`}>{value}</dd>
    </div>
  );
}

function Legend({ palette, max, metric }: { palette: string[]; max: number; metric: Metric }) {
  const step = max / palette.length;
  return (
    <div className="mt-3">
      <p id="legend-label" className="text-xs font-medium text-slate-600">
        {metric === "count" ? "Number of trees" : "Trees per km²"}
      </p>
      <ul aria-labelledby="legend-label" className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {palette.map((c, i) => (
          <li key={c} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-3 w-5 rounded-sm" style={{ background: c }} />
            {formatInt(i * step)}–{formatInt((i + 1) * step)}
          </li>
        ))}
      </ul>
      <span className="sr-only">{formatMetric(max, metric)} is the highest value shown.</span>
    </div>
  );
}
