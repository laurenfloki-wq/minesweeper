import Link from "next/link";
import { ArrowLeft, BadgeCheck, Star } from "lucide-react";
import { BRAND } from "@/config/brand";
import { TRADE_CATEGORIES } from "@/config/tradeCategories";
import { getSupabaseServer } from "@/lib/supabase/server";
import { EXAMPLE_TRADES, type DirectoryListing } from "@/lib/marketplace/examples";

export const metadata = { title: "Find trades" };

const LICENCE_LABEL: Record<DirectoryListing["licence_status"], string> = {
  unverified: "Licence not provided",
  self_declared: "Licence self-declared",
  verified: "Licence verified",
};

async function loadListings(category: string | undefined): Promise<{ listings: DirectoryListing[]; live: boolean }> {
  const supabase = await getSupabaseServer();
  if (supabase !== null) {
    // Filters use PostgREST builder methods only - never string-interpolated
    // filter expressions (Non-Negotiable 5).
    let query = supabase
      .from("trade_businesses")
      .select(
        "id, business_name, trade_categories, service_regions, price_band, licence_status, description, subscription_tier, is_example",
      )
      .eq("visibility", true)
      .order("subscription_tier", { ascending: false });
    if (category !== undefined) {
      query = query.contains("trade_categories", [category]);
    }
    const { data, error } = await query.limit(50);
    if (error === null && data !== null && data.length > 0) {
      return {
        live: true,
        listings: data.map((d) => ({ ...d, rating: null, review_count: 0 })) as DirectoryListing[],
      };
    }
  }
  const listings =
    category === undefined
      ? EXAMPLE_TRADES
      : EXAMPLE_TRADES.filter((t) => (t.trade_categories as string[]).includes(category));
  return { listings, live: false };
}

export default async function TradesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const category = (TRADE_CATEGORIES as readonly string[]).includes(params.category ?? "")
    ? params.category
    : undefined;
  const { listings, live } = await loadListings(category);

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16">
      <header className="flex items-center justify-between py-4">
        <Link href="/" className="flex items-center gap-1.5 text-sm text-concrete hover:text-navy">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {BRAND.name}
        </Link>
        <Link href="/list-your-business" className="text-sm underline">List your business</Link>
      </header>

      <h1 className="text-2xl font-bold">Find trades</h1>
      <p className="mt-1 text-sm text-concrete">
        Exclusive briefs, no lead fees. Reviews are from platform-verified engagements and negative
        reviews are never hidden for payment.
      </p>

      <nav aria-label="Trade categories" className="mt-4 flex flex-wrap gap-1.5">
        <Link
          href="/trades"
          className={`rounded px-2.5 py-1 text-xs ${category === undefined ? "bg-navy text-paper" : "border border-concrete/40"}`}
        >
          all
        </Link>
        {TRADE_CATEGORIES.map((c) => (
          <Link
            key={c}
            href={`/trades?category=${c}`}
            className={`rounded px-2.5 py-1 text-xs ${category === c ? "bg-navy text-paper" : "border border-concrete/40"}`}
          >
            {c.replace(/_/g, " ")}
          </Link>
        ))}
      </nav>

      <ul className="mt-6 space-y-3">
        {listings.map((t) => (
          <li key={t.id} className="rounded border border-concrete/30 bg-paper-50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold">
                  {t.business_name}
                  {t.subscription_tier === "featured" && (
                    <span className="ml-2 rounded bg-amber px-1.5 py-0.5 text-[10px] font-semibold uppercase text-navy">
                      Featured (paid placement)
                    </span>
                  )}
                  {t.is_example && (
                    <span className="ml-2 rounded bg-concrete/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                      Example listing
                    </span>
                  )}
                </h2>
                <p className="mt-0.5 text-sm text-concrete">{t.description}</p>
              </div>
              <div className="text-right text-xs">
                {t.rating !== null && (
                  <p className="flex items-center justify-end gap-1 font-mono">
                    <Star className="h-3.5 w-3.5 text-amber-600" aria-hidden />
                    {t.rating.toFixed(1)} ({t.review_count})
                  </p>
                )}
                <p className="mt-1 font-mono">{t.price_band}</p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-concrete">
              <span className="inline-flex items-center gap-1">
                <BadgeCheck
                  className={`h-3.5 w-3.5 ${t.licence_status === "unverified" ? "text-concrete" : "text-approval"}`}
                  aria-hidden
                />
                {LICENCE_LABEL[t.licence_status]}
              </span>
              <span>Regions: {t.service_regions.join(", ")}</span>
              <span>{t.trade_categories.map((c) => c.replace(/_/g, " ")).join(", ")}</span>
            </div>
          </li>
        ))}
      </ul>
      {listings.length === 0 && <p className="mt-6 text-sm text-concrete">No listings in this category yet.</p>}

      {!live && (
        <p className="mt-6 rounded border border-concrete/30 p-3 text-xs text-concrete">
          These are example listings shown while the live directory for your region is growing. They are
          removed at launch.
        </p>
      )}
    </main>
  );
}
