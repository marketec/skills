// Accessibility gate: axe checks every listed page against WCAG 2.2 A + AA (which includes 2.0 and 2.1).
// Any violation fails the test, so CI blocks the merge. Plus a 320px reflow check (WCAG 1.4.10).
// From the accessibility-evaluation skill (MIT). Modeled on marksarria.com's tests/a11y.spec.ts.
//
// Setup:  pnpm add -D @playwright/test @axe-core/playwright   (or npm i -D)
//         npx playwright install chromium
// Run:    npx playwright test tests/a11y.spec.ts
//
// Edit PAGES to cover every template and every state that changes what's on screen
// (open menus, dialogs, form errors, success messages). Add states as their own tests below.

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

const PAGES: readonly string[] = [
  "/",
  "/accessibility",
  // "/contact",
  // "/privacy",
];

async function expectNoViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const lines = results.violations.map(
    (v) => `[${label}] ${v.id} (${v.impact ?? "unknown"}): ${v.help}\n    ${v.nodes.slice(0, 5).map((n) => n.target.join(" ")).join("\n    ")}`,
  );
  expect(lines, lines.join("\n")).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

for (const path of PAGES) {
  test(`axe: ${path}`, async ({ page }) => {
    await page.goto(path);
    await expectNoViolations(page, path);
  });
}

// Example of a state test: the report form after an empty submit shows its errors.
test("axe: accessibility report form errors", async ({ page }) => {
  await page.goto("/accessibility");
  await page.getByRole("button", { name: /send/i }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expectNoViolations(page, "/accessibility (form errors)");
});

test("reflow: no sideways scrolling at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of PAGES) {
    await page.goto(path);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width, `${path} is ${width}px wide at a 320px viewport`).toBeLessThanOrEqual(320);
  }
});
