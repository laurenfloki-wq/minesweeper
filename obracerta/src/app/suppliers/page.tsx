import Link from "next/link";
import { ArrowLeft, Store } from "lucide-react";
import { BRAND } from "@/config/brand";
import { getSupabaseServer } from "@/lib/supabase/server";
import { EXAMPLE_SUPPLIERS, type SupplierExample } from "@/lib/marketplace/examples";

export const metadata = { title: "Suppliers" };

async function loadSuppliers(category: string | undefined): Promise<{ listings: SupplierExample[]; live: boolean }> {
  const supabase = await getSupabaseServer();
  if (supabase !== null) {
    let query = supabase
      .from("supplier_listings")
      .select("id, store_name, categories, regions, price_band, description, is_example")
      .eq("visibility", true);
    if (category !== undefined) query = query.contains("categories", [category]);
    const { data, error } = await query.limit(50);
    if (error === null && data !== null && data.length > 0) {
      return { listings: data as SupplierExample[], live: true };
    }
  }
  const listings =
    category === undefined
      ? EXAMPLE_SUPPLIERS
      : EXAMPLE_SUPPLIERS.filter((s) => s.categories.includes(category));
  return { listings, live: false };
}

export default async function SuppliersPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const category = params.category !== undefined && /^[a-z_]+$/.test(params.category) ? params.category : undefined;
  const { listings, live } = await loadSuppliers(category);

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16">
      <header className="flex items-center justify-between py-4">
        <Link href="/" className="flex items-center gap-1.5 text-sm text-concrete hover:text-navy">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {BRAND.name}
        </Link>
        <Link href="/list-your-business" className="text-sm underline">List your store</Link>
      </header>

      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <Store className="h-6 w-6 text-amber-600" aria-hidden /> Suppliers
        {category !== undefined && <span className="text-base font-normal text-concrete">- {category.replace(/_/g, " ")}</span>}
      </h1>
      <p className="mt-1 text-sm text-concrete">
        Local stores matched to the items on your shopping list. No prices shown - suppliers quote directly.
      </p>

      <ul className="mt-6 space-y-3">
        {listings.map((s) => (
          <li key={s.id} className="rounded border border-concrete/30 bg-paper-50 p-4">
            <h2 className="font-semibold">
              {s.store_name}
              {s.is_example && (
                <span className="ml-2 rounded bg-concrete/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                  Example listing
                </span>
              )}
            </h2>
            <p className="mt-0.5 text-sm text-concrete">{s.description}</p>
            <p className="mt-2 text-xs text-concrete">
              {s.categories.map((c) => c.replace(/_/g, " ")).join(", ")} - {s.regions.join(", ")} -{" "}
              <span className="font-mono">{s.price_band}</span>
            </p>
          </li>
        ))}
      </ul>
      {listings.length === 0 && <p className="mt-6 text-sm text-concrete">No suppliers in this category yet.</p>}
      {!live && (
        <p className="mt-6 rounded border border-concrete/30 p-3 text-xs text-concrete">
          Example listings shown while the live supplier directory grows. Removed at launch.
        </p>
      )}
    </main>
  );
}
