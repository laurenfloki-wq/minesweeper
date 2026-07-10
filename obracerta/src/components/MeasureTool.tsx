"use client";

import { useState } from "react";
import { Plus, Trash2, Ruler } from "lucide-react";
import type { MeasuredSection } from "@/lib/scope/schema";
import { totalAreaM2 } from "@/lib/scope/schema";

/**
 * Multi-rectangle area calculator (Section 6.1), metric only, mobile-first:
 * homeowners use this on-site with a tape measure. Named sections persist to
 * the project's measured_sections.
 */
export function MeasureTool({
  sections,
  onChange,
}: {
  sections: MeasuredSection[];
  onChange: (sections: MeasuredSection[]) => void;
}) {
  const [name, setName] = useState("");
  const [length, setLength] = useState("");
  const [width, setWidth] = useState("");

  const lengthNum = Number(length);
  const widthNum = Number(width);
  const valid =
    name.trim().length > 0 &&
    Number.isFinite(lengthNum) &&
    lengthNum > 0 &&
    Number.isFinite(widthNum) &&
    widthNum > 0;

  const add = () => {
    if (!valid) return;
    onChange([...sections, { name: name.trim(), length_m: lengthNum, width_m: widthNum }]);
    setName("");
    setLength("");
    setWidth("");
  };

  return (
    <section className="rounded border border-concrete/40 bg-paper-50 p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide">
        <Ruler className="h-4 w-4 text-amber-600" aria-hidden />
        Measure your space
      </h3>
      <p className="mt-1 text-sm text-concrete">
        Add each rectangular section with a name. Metres only. The total feeds your scope and estimate.
      </p>

      <ul className="mt-3 space-y-2">
        {sections.map((s, i) => (
          <li key={`${s.name}-${i}`} className="flex items-center justify-between rounded bg-paper px-3 py-2 text-sm">
            <span className="font-medium">{s.name}</span>
            <span className="font-mono text-concrete">
              {s.length_m} m x {s.width_m} m = {(s.length_m * s.width_m).toFixed(2)} m2
            </span>
            <button
              type="button"
              aria-label={`Remove ${s.name}`}
              onClick={() => onChange(sections.filter((_, j) => j !== i))}
              className="text-error hover:opacity-70"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
        <label className="sm:col-span-2 text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-concrete">Section name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Main floor"
            className="w-full rounded border border-concrete/50 bg-paper px-3 py-2"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-concrete">Length (m)</span>
          <input
            value={length}
            onChange={(e) => setLength(e.target.value)}
            inputMode="decimal"
            placeholder="3.2"
            className="w-full rounded border border-concrete/50 bg-paper px-3 py-2 font-mono"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-concrete">Width (m)</span>
          <input
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            inputMode="decimal"
            placeholder="2.4"
            className="w-full rounded border border-concrete/50 bg-paper px-3 py-2 font-mono"
          />
        </label>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <button
          type="button"
          onClick={add}
          disabled={!valid}
          className="inline-flex items-center gap-1.5 rounded bg-navy px-3 py-2 text-sm font-medium text-paper disabled:opacity-40"
        >
          <Plus className="h-4 w-4" aria-hidden /> Add section
        </button>
        <p className="font-mono text-sm">
          Total: <strong>{totalAreaM2(sections).toFixed(2)} m2</strong>
        </p>
      </div>
    </section>
  );
}
