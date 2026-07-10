"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { BRAND } from "@/config/brand";
import { AU_STATES, TRADE_CATEGORIES, type AuState } from "@/config/tradeCategories";
import { isValidAbn, formatAbn } from "@/lib/abn";
import { isValidLicenceFormat, licenceRegisterLink } from "@/lib/licence";
import { SUBSCRIPTION_TIERS } from "@/config/subscriptions";

/**
 * Trade onboarding (Module M1). ABN checksum and licence format validate
 * live here AND server-side/DB-side on submission - client checks are UX,
 * not security. Persisting the listing requires the platform backend.
 */
export default function ListYourBusinessPage() {
  const [abn, setAbn] = useState("");
  const [state, setState] = useState<AuState>("ACT");
  const [licence, setLicence] = useState("");

  const abnOk = abn !== "" ? isValidAbn(abn) : null;
  const licenceOk = licence !== "" ? isValidLicenceFormat(state, licence) : null;
  const register = licenceRegisterLink(state);

  return (
    <main className="mx-auto max-w-2xl px-4 pb-16">
      <header className="py-4">
        <Link href="/" className="flex items-center gap-1.5 text-sm text-concrete hover:text-navy">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {BRAND.name}
        </Link>
      </header>

      <h1 className="text-2xl font-bold">List your business</h1>
      <p className="mt-2 text-sm text-concrete">
        Flat subscription, exclusive briefs, and you are never charged per lead. Homeowners send you a
        full scope of works with measurements and a budget band - not a two-word job title.
      </p>

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        {SUBSCRIPTION_TIERS.map((tier) => (
          <div key={tier.id} className={`rounded border p-4 ${tier.id === "pro" ? "border-amber" : "border-concrete/30"}`}>
            <h2 className="font-semibold capitalize">{tier.name}</h2>
            <p className="mt-1 font-mono text-lg">{tier.priceLabel}</p>
            <ul className="mt-2 space-y-1 text-xs text-concrete">
              {tier.features.map((f) => <li key={f}>- {f}</li>)}
            </ul>
          </div>
        ))}
      </section>
      <p className="mt-2 text-xs text-concrete">
        Featured placement is always labelled as paid. Organic ranking is never for sale, and neither is
        review moderation.
      </p>

      <section className="mt-8 space-y-4 rounded border border-concrete/30 bg-paper-50 p-5">
        <h2 className="font-semibold">Check your details</h2>

        <label className="block text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-concrete">ABN</span>
          <input
            value={abn}
            onChange={(e) => setAbn(e.target.value)}
            inputMode="numeric"
            placeholder="51 824 753 556"
            className="w-full rounded border border-concrete/50 bg-paper px-3 py-2 font-mono"
          />
          {abnOk !== null && (
            <span className={`mt-1 flex items-center gap-1 text-xs ${abnOk ? "text-approval" : "text-error"}`}>
              {abnOk ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> : <XCircle className="h-3.5 w-3.5" aria-hidden />}
              {abnOk ? `Valid checksum: ${formatAbn(abn)}` : "ABN checksum failed - check the digits"}
            </span>
          )}
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-concrete">Licence state</span>
            <select
              value={state}
              onChange={(e) => setState(e.target.value as AuState)}
              className="w-full rounded border border-concrete/50 bg-paper px-3 py-2"
            >
              {AU_STATES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-concrete">Licence number</span>
            <input
              value={licence}
              onChange={(e) => setLicence(e.target.value)}
              className="w-full rounded border border-concrete/50 bg-paper px-3 py-2 font-mono"
            />
            {licenceOk !== null && (
              <span className={`mt-1 flex items-center gap-1 text-xs ${licenceOk ? "text-approval" : "text-error"}`}>
                {licenceOk ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> : <XCircle className="h-3.5 w-3.5" aria-hidden />}
                {licenceOk ? "Format looks right for this state" : "Format does not match this state's register"}
              </span>
            )}
          </label>
        </div>

        <p className="text-xs text-concrete">
          Licences are shown as self-declared until verified. Homeowners are linked to the{" "}
          <a href={register.url} target="_blank" rel="noopener noreferrer" className="underline">
            {register.name}
          </a>{" "}
          to check for themselves.
        </p>

        <div>
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-concrete">Trade categories</span>
          <p className="flex flex-wrap gap-1.5">
            {TRADE_CATEGORIES.map((c) => (
              <span key={c} className="rounded border border-concrete/40 px-2 py-0.5 text-xs">{c.replace(/_/g, " ")}</span>
            ))}
          </p>
        </div>

        <p className="rounded border border-concrete/30 p-3 text-xs text-concrete">
          Account creation and listing publication activate once the platform backend is configured for
          your region. Your details above are validated locally and are not sent anywhere from this page.
        </p>
      </section>
    </main>
  );
}
