# Vancouver Street Trees

An interactive map of Vancouver's 184,000+ street trees by neighbourhood. Filter by tree type (cherry and plum, maple, oak and more), switch between total trees and trees per km², and select a neighbourhood to see its tree mix.

**Live:** https://vancouver-street-trees.vercel.app

![Cherry and plum trees by neighbourhood, with Kitsilano selected](docs/screenshot.jpg)

Built with **Next.js 15, React 19, TypeScript, D3 (d3-geo, d3-scale) and Tailwind CSS**, using the City of Vancouver's open data.

## Features

- **Choropleth map** of the 22 local areas, drawn as plain SVG with d3-geo: no map tiles or map library, so it's fast and fully stylable
- **Filters:** 10 tree types plus all trees, and a count vs. density (trees per km²) toggle; colour scales switch to pink for blossoming trees
- **Neighbourhood details:** count, density, rank, share of the city, average height and the most common trees
- **Cherry blossom view:** the most planted cherry and plum varieties
- **Accessible:** every neighbourhood is a keyboard-focusable button with a full text label (name, value, rank); radio-button filters; a polite live region for the details panel; and a ranked data table with the same numbers as the map. Lighthouse accessibility 100.

## How the data works

The city's dataset has one row per tree, which is too much to ship to a browser. Instead, the server asks the [City of Vancouver Open Data API](https://opendata.vancouver.ca/) (Opendatasoft Explore v2.1) to do the grouping:

| Query | Rows returned |
| --- | --- |
| Trees per neighbourhood | 23 |
| Trees and average height per neighbourhood × 10 tree types | ~230 (paged, 100 per request) |
| Most common genera city-wide | 12 |
| Most common cherry and plum varieties | 8 |
| Neighbourhood boundaries (GeoJSON) | 22 |

The page is statically generated and **revalidated once a day** (Next.js ISR), so visitors never wait on the city's API.

One gotcha worth knowing: GeoJSON rings wind counter-clockwise, but d3-geo works on a sphere and reads a counter-clockwise ring as "the whole globe except this shape". `rewind()` in `src/lib/trees.ts` fixes this before drawing or measuring area, and has its own tests.

## Project structure

```
src/
  app/page.tsx            server component: fetch, revalidate daily, error state
  components/Explorer.tsx filters, details panel, data table (client)
  components/TreeMap.tsx  SVG choropleth with d3-geo
  lib/opendata.ts         API queries and paging (server only)
  lib/trees.ts            pure logic: winding fix, area, ranking, formatting
  lib/sampleData.ts       offline sample for tests and local work
```

## Run it locally

```bash
npm install
npm run dev                       # live data from the city's API
TREES_SAMPLE_DATA=1 npm run dev   # offline sample (shapes and splits are not real)
```

| Command | What it does |
| --- | --- |
| `npm test` | 17 Jest + React Testing Library tests: geometry, stats, API paging, and the explorer UI |
| `npm run lint` / `npm run typecheck` | ESLint and TypeScript |
| `npm run build` | Production build (fetches live data) |

CI runs all of these on every push.

## Data licence

Contains information licensed under the [Open Government Licence – Vancouver](https://opendata.vancouver.ca/pages/licence/). Datasets: [Public trees](https://opendata.vancouver.ca/explore/dataset/public-trees/) and [Local area boundary](https://opendata.vancouver.ca/explore/dataset/local-area-boundary/).
