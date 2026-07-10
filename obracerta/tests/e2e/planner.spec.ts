import { test, expect } from "@playwright/test";

/**
 * Homeowner happy path (Section 13.6), planner-as-free-tool slice:
 * landing -> wizard -> measurements -> scope -> estimate -> materials.
 * The auth/brief/subscription e2e flows activate once a Supabase project is
 * configured (tracked in LAUNCH_BLOCKERS.md).
 */
test("homeowner plans a bathroom end to end", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Plan your renovation");

  await page.getByRole("link", { name: "Bathroom" }).click();
  await expect(page.getByRole("heading", { name: "Bathroom" })).toBeVisible();

  // wizard answers
  await page.getByLabel(/changing the layout/i).selectOption("no");
  await page.getByLabel(/Which of these are included/i).selectOption("shower_bath");
  await page.getByLabel(/level of finish/i).selectOption("standard");
  await page.getByLabel(/When do you want to start/i).selectOption("3_months");

  // measurement tool
  await page.getByPlaceholder("Main floor").fill("Main area");
  await page.getByPlaceholder("3.2").fill("3");
  await page.getByPlaceholder("2.4").fill("2.5");
  await page.getByRole("button", { name: "Add section" }).click();
  await expect(page.getByText("Total: 7.50 m2")).toBeVisible();

  // generate scope
  await page.getByRole("button", { name: "Generate my project" }).click();
  await expect(page.getByRole("heading", { name: "Scope of Works" })).toBeVisible();
  await expect(page.getByText("Hold point").first()).toBeVisible();
  await expect(page.getByText("Decisions you need to make", { exact: false })).toBeVisible();

  // checklist interaction
  const firstTask = page.getByRole("checkbox").first();
  await firstTask.click();
  await expect(firstTask).toHaveAttribute("aria-checked", "true");

  // estimate with verbatim disclaimer and contingency
  await page.getByRole("button", { name: "Estimate" }).click();
  await expect(page.getByText("Indicative range")).toBeVisible();
  await expect(
    page.getByText("This is an indicative planning range generated from published industry benchmarks", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(page.getByText("Contingency (recommended)")).toBeVisible();
  await page.getByRole("button", { name: "Why this number" }).click();
  await expect(page.getByText("waterproofing", { exact: false }).first()).toBeVisible();

  // materials
  await page.getByRole("button", { name: "Materials" }).click();
  await expect(page.getByText("Shopping list")).toBeVisible();
  await expect(page.getByText("Floor tiles")).toBeVisible();

  // trades stage links to the directory
  await page.getByRole("button", { name: "Trades" }).click();
  await page.getByRole("link", { name: "waterproofer" }).click();
  await expect(page.getByText("Example listing").first()).toBeVisible();
});

test("scope PDF export returns a PDF", async ({ request }) => {
  const scopeRes = await request.post("/api/scope", {
    // distinct client key so repeated local runs do not trip the 5/hour limit
    headers: { "x-forwarded-for": `e2e-${Date.now()}` },
    data: {
      projectType: "bathroom",
      answers: { layout_change: false, wet_area_items: "shower_only", finish_level: "standard", timeline: "asap" },
      sections: [{ name: "Main", length_m: 3, width_m: 2 }],
    },
  });
  expect(scopeRes.ok()).toBe(true);
  const { scope } = (await scopeRes.json()) as { scope: object };

  const pdfRes = await request.post("/api/scope/pdf", { data: scope });
  expect(pdfRes.ok()).toBe(true);
  expect(pdfRes.headers()["content-type"]).toContain("application/pdf");
  expect((await pdfRes.body()).subarray(0, 4).toString()).toBe("%PDF");
});
