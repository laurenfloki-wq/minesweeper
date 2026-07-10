import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BRAND } from "@/config/brand";

export function LegalPage({
  title,
  draft = false,
  children,
}: {
  title: string;
  draft?: boolean;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-16">
      <header className="py-4">
        <Link href="/" className="flex items-center gap-1.5 text-sm text-concrete hover:text-navy">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {BRAND.name}
        </Link>
      </header>
      <h1 className="text-2xl font-bold">
        {title}
        {draft && (
          <span className="ml-3 rounded bg-error px-2 py-0.5 align-middle text-xs font-semibold uppercase text-paper">
            Draft - not legal advice
          </span>
        )}
      </h1>
      <div className="prose-sm mt-4 space-y-3 text-sm [&_h2]:mt-5 [&_h2]:text-base [&_h2]:font-semibold">
        {children}
      </div>
    </main>
  );
}
