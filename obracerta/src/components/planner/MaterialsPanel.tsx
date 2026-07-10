"use client";

import Link from "next/link";
import { ShoppingBasket } from "lucide-react";
import type { ProjectType } from "@/config/tradeCategories";
import type { WizardAnswers } from "@/config/wizards/types";
import { deriveShoppingList } from "@/lib/materials/shoppingList";

export function MaterialsPanel({
  projectType,
  area,
  answers,
}: {
  projectType: ProjectType;
  area: number | undefined;
  answers: WizardAnswers;
}) {
  const lengthLm = typeof answers["length_m"] === "number" ? answers["length_m"] : undefined;
  const items = deriveShoppingList(projectType, area, lengthLm);

  return (
    <section>
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <ShoppingBasket className="h-6 w-6 text-amber-600" aria-hidden /> Shopping list
      </h1>
      <p className="mt-2 text-sm text-concrete">
        Quantities are derived from your measurements with standard wastage allowances. Confirm final
        quantities with your trades before ordering. No prices are shown - suppliers quote directly.
      </p>
      <ul className="mt-4 divide-y divide-concrete/20 rounded border border-concrete/30 bg-paper-50">
        {items.map((item) => (
          <li key={item.name} className="flex items-start justify-between gap-3 px-4 py-3">
            <div>
              <p className="text-sm font-medium">{item.name}</p>
              <p className="text-xs text-concrete">{item.note}</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-sm">{item.quantity} {item.unit}</p>
              <Link
                href={`/suppliers?category=${item.supplier_category}`}
                className="text-xs text-amber-600 underline"
              >
                find suppliers
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
