import { NextResponse } from "next/server";
import React from "react";
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { ScopeSchema, type Scope } from "@/lib/scope/schema";
import { BRAND } from "@/config/brand";
import { ESTIMATE_DISCLAIMER } from "@/config/compliance/disclaimers";

export const runtime = "nodejs";

/**
 * Branded Scope of Works PDF (Section 6.2): the artefact the homeowner hands
 * to trades. The footer URL is the growth loop. Server-side rendering keeps
 * output consistent across devices.
 */
const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, color: "#16233A" },
  title: { fontSize: 18, marginBottom: 4 },
  summary: { fontSize: 10, color: "#5C6B73", marginBottom: 12 },
  phase: { marginBottom: 10 },
  phaseName: { fontSize: 12, marginBottom: 3, fontWeight: "bold" },
  task: { flexDirection: "row", marginBottom: 3 },
  taskBody: { flex: 1, paddingRight: 8 },
  taskTitle: { fontSize: 10, fontWeight: "bold" },
  taskDesc: { fontSize: 9, color: "#5C6B73" },
  tag: { fontSize: 8, color: "#16233A" },
  hold: { fontSize: 8, color: "#B84A3E", fontWeight: "bold" },
  sectionHead: { fontSize: 11, marginTop: 10, marginBottom: 3, fontWeight: "bold" },
  listItem: { fontSize: 9, marginBottom: 2 },
  disclaimer: { fontSize: 8, color: "#5C6B73", marginTop: 16, borderTop: 1, borderColor: "#5C6B73", paddingTop: 8 },
  footer: {
    position: "absolute", bottom: 20, left: 36, right: 36,
    fontSize: 8, color: "#5C6B73", textAlign: "center",
    borderTop: 1, borderColor: "#C9AA45", paddingTop: 6,
  },
});

function ScopePdf({ scope }: { scope: Scope }) {
  return React.createElement(
    Document,
    { title: scope.title, author: BRAND.name },
    React.createElement(
      Page,
      { size: "A4", style: styles.page },
      React.createElement(Text, { style: styles.title }, scope.title),
      React.createElement(Text, { style: styles.summary }, scope.summary),
      ...[...scope.phases]
        .sort((a, b) => a.order - b.order)
        .map((phase) =>
          React.createElement(
            View,
            { key: phase.id, style: styles.phase },
            React.createElement(Text, { style: styles.phaseName }, `${phase.order}. ${phase.name}`),
            ...phase.tasks.map((task) =>
              React.createElement(
                View,
                { key: task.id, style: styles.task },
                React.createElement(
                  View,
                  { style: styles.taskBody },
                  React.createElement(
                    Text,
                    { style: styles.taskTitle },
                    task.title + (task.hold_point ? "  [HOLD POINT]" : ""),
                  ),
                  React.createElement(Text, { style: styles.taskDesc }, task.description),
                ),
                React.createElement(Text, { style: styles.tag }, task.trade_tag.replace(/_/g, " ")),
              ),
            ),
          ),
        ),
      React.createElement(Text, { style: styles.sectionHead }, "Decisions required, in order"),
      ...scope.homeowner_decisions_required.map((d, i) =>
        React.createElement(Text, { key: i, style: styles.listItem }, `${i + 1}. ${d.decision} - ${d.deadline_note}`),
      ),
      React.createElement(Text, { style: styles.sectionHead }, "Inclusions"),
      ...scope.inclusions.map((s, i) => React.createElement(Text, { key: i, style: styles.listItem }, `- ${s}`)),
      React.createElement(Text, { style: styles.sectionHead }, "Exclusions"),
      ...scope.exclusions.map((s, i) => React.createElement(Text, { key: i, style: styles.listItem }, `- ${s}`)),
      React.createElement(Text, { style: styles.sectionHead }, "Assumptions"),
      ...scope.assumptions.map((s, i) => React.createElement(Text, { key: i, style: styles.listItem }, `- ${s}`)),
      React.createElement(Text, { style: styles.disclaimer }, ESTIMATE_DISCLAIMER),
      React.createElement(
        Text,
        { style: styles.footer, fixed: true },
        `Prepared with ${BRAND.name} - ${BRAND.url}`,
      ),
    ),
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const parsed = ScopeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid scope.", issues: parsed.error.issues }, { status: 400 });
  }
  const element = React.createElement(ScopePdf, { scope: parsed.data }) as React.ReactElement<
    import("@react-pdf/renderer").DocumentProps
  >;
  const buffer = await renderToBuffer(element);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="scope-of-works.pdf"`,
    },
  });
}
