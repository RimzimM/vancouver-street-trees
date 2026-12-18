import type { Metadata } from "next";
import "./globals.css";

const description =
  "Explore Vancouver's 184,000+ street trees by neighbourhood: where the cherry blossoms, maples and oaks are, and which areas have the most trees per square kilometre.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://vancouver-street-trees.vercel.app"),
  title: "Vancouver Street Trees – neighbourhood explorer",
  description,
  openGraph: {
    title: "Vancouver Street Trees",
    description,
    type: "website",
    locale: "en_CA",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-CA">
      <body className="min-h-screen bg-stone-50 text-slate-800 antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:shadow"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
