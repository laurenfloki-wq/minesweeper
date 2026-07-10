import Link from "next/link";
import {
  Bath, CookingPot, PaintRoller, Layers, HardHat, Rows3, Fence, Warehouse,
  Waves, House, Hammer, Expand, ArrowRight, ClipboardList, Calculator, Users,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { PROJECT_TYPES, PROJECT_TYPE_LABELS, type ProjectType } from "@/config/tradeCategories";

const TYPE_ICONS: Record<ProjectType, React.ComponentType<{ className?: string }>> = {
  bathroom: Bath,
  kitchen: CookingPot,
  painting: PaintRoller,
  flooring: Layers,
  roof: HardHat,
  deck: Rows3,
  fence: Fence,
  garage: Warehouse,
  pool: Waves,
  whole_house: House,
  new_build: Hammer,
  extension: Expand,
};

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-16">
      <header className="flex items-center justify-between py-6">
        <span className="font-mono text-lg font-bold tracking-tight">{BRAND.name}</span>
        <nav className="flex gap-4 text-sm">
          <Link href="/trades" className="hover:text-amber-600">Find trades</Link>
          <Link href="/suppliers" className="hover:text-amber-600">Suppliers</Link>
          <Link href="/list-your-business" className="hover:text-amber-600">List your business</Link>
        </nav>
      </header>

      <section className="py-12 text-center">
        <h1 className="mx-auto max-w-2xl text-4xl font-bold sm:text-5xl">{BRAND.tagline}</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-concrete">
          Go from idea to a trade-ready Scope of Works, an honest cost range, and quotes from
          verified local trades. Free to plan. No lead fees, ever.
        </p>
        <Link
          href="/plan"
          className="mt-8 inline-flex items-center gap-2 rounded bg-amber px-6 py-3 font-semibold text-navy hover:bg-amber-600"
        >
          Start planning <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </section>

      <section aria-label="Project types" className="py-8">
        <h2 className="text-center font-mono text-sm uppercase tracking-widest text-concrete">
          What are you renovating?
        </h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {PROJECT_TYPES.map((type) => {
            const Icon = TYPE_ICONS[type];
            return (
              <Link
                key={type}
                href={`/plan?type=${type}`}
                className="group flex flex-col items-center gap-2 rounded border border-concrete/30 bg-paper-50 p-5 transition-colors hover:border-amber"
              >
                <Icon className="h-7 w-7 text-navy transition-colors group-hover:text-amber-600" aria-hidden />
                <span className="text-sm font-medium">{PROJECT_TYPE_LABELS[type]}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="grid gap-6 py-12 sm:grid-cols-3">
        <div className="rounded border border-concrete/30 p-5">
          <ClipboardList className="h-6 w-6 text-amber-600" aria-hidden />
          <h3 className="mt-2 font-semibold">A real Scope of Works</h3>
          <p className="mt-1 text-sm text-concrete">
            Trades sequenced in the right order, hold points flagged, and the decisions you must make
            before each one - so nothing stalls your job.
          </p>
        </div>
        <div className="rounded border border-concrete/30 p-5">
          <Calculator className="h-6 w-6 text-amber-600" aria-hidden />
          <h3 className="mt-2 font-semibold">Honest ranges, not quotes</h3>
          <p className="mt-1 text-sm text-concrete">
            Estimates built from published benchmarks with every line item visible, a recommended
            contingency, and your region priced in.
          </p>
        </div>
        <div className="rounded border border-concrete/30 p-5">
          <Users className="h-6 w-6 text-amber-600" aria-hidden />
          <h3 className="mt-2 font-semibold">Exclusive briefs to trades</h3>
          <p className="mt-1 text-sm text-concrete">
            Your brief goes only to trades you choose - at most three - and they are never charged to
            receive it. Reviews are real and replies are public.
          </p>
        </div>
      </section>

      <footer className="border-t border-concrete/30 py-8 text-center text-xs text-concrete">
        <p>{BRAND.name} is an introduction service. Agreements for work are between you and the trade.</p>
        <p className="mt-2">
          <Link href="/legal/privacy" className="underline">Privacy</Link>
          {" - "}
          <Link href="/legal/terms" className="underline">Terms</Link>
          {" - "}
          <Link href="/legal/reviews-policy" className="underline">Reviews policy</Link>
        </p>
      </footer>
    </main>
  );
}
