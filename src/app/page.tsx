import { Explorer } from "@/components/Explorer";
import { fetchTreeData } from "@/lib/opendata";
import { sampleTreeData } from "@/lib/sampleData";
import { formatInt, type TreeData } from "@/lib/trees";

/** Re-fetch from the city's API at most once a day. */
export const revalidate = 86400;

async function loadData(): Promise<{ data: TreeData | null; sample: boolean }> {
  if (process.env.TREES_SAMPLE_DATA === "1") return { data: sampleTreeData(), sample: true };
  try {
    return { data: await fetchTreeData(), sample: false };
  } catch (err) {
    console.error(err);
    return { data: null, sample: false };
  }
}

export default async function Home() {
  const { data, sample } = await loadData();

  return (
    <>
      <header className="border-b border-emerald-900/10 bg-emerald-900 text-white">
        <div className="mx-auto max-w-6xl px-5 py-10">
          <p className="text-sm font-semibold uppercase tracking-wider text-emerald-200">
            City of Vancouver open data
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Vancouver Street Trees</h1>
          <p className="mt-3 max-w-2xl text-emerald-50">
            {data ? `${formatInt(data.total)} trees` : "Every tree"} line Vancouver&apos;s streets. See
            which neighbourhoods have the most, where the cherry blossoms are, and how tree cover
            compares once you account for each area&apos;s size.
          </p>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-5 py-8">
        {sample && (
          <p className="mb-4 rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
            Showing offline sample data. Neighbourhood shapes and tree-type splits are not real.
          </p>
        )}
        {data ? (
          <Explorer data={data} />
        ) : (
          <div role="alert" className="rounded-2xl bg-rose-50 p-6 text-rose-900 ring-1 ring-rose-200">
            <h2 className="font-semibold">The city&apos;s data service isn&apos;t responding right now.</h2>
            <p className="mt-1 text-sm">Please try again in a few minutes.</p>
          </div>
        )}
      </main>

      <footer className="mx-auto max-w-6xl px-5 pb-10 text-sm text-slate-600">
        <p>
          Data:{" "}
          <a
            className="underline underline-offset-2 hover:text-slate-900"
            href="https://opendata.vancouver.ca/explore/dataset/public-trees/"
          >
            Public trees
          </a>{" "}
          and{" "}
          <a
            className="underline underline-offset-2 hover:text-slate-900"
            href="https://opendata.vancouver.ca/explore/dataset/local-area-boundary/"
          >
            Local area boundary
          </a>
          , City of Vancouver. Contains information licensed under the{" "}
          <a
            className="underline underline-offset-2 hover:text-slate-900"
            href="https://opendata.vancouver.ca/pages/licence/"
          >
            Open Government Licence – Vancouver
          </a>
          .
          {data && !sample && (
            <> Updated {new Date(data.fetchedAt).toLocaleDateString("en-CA", { dateStyle: "medium" })}.</>
          )}
        </p>
        <p className="mt-2">
          Built by{" "}
          <a className="underline underline-offset-2 hover:text-slate-900" href="https://rimzim-dev.vercel.app">
            Rimzim Maliwal
          </a>{" "}
          ·{" "}
          <a
            className="underline underline-offset-2 hover:text-slate-900"
            href="https://github.com/RimzimM/vancouver-street-trees"
          >
            Source on GitHub
          </a>
        </p>
      </footer>
    </>
  );
}
