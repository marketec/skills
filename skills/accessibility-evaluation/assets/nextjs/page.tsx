// app/accessibility/page.tsx. From the accessibility-evaluation skill (MIT).
// A plain statement page with real headings. Fill STATEMENT from the evaluation; every line must be true.
// If the project keeps copy in a content file (as marksarria.com does in content/accessibility.ts), move it there.

import type { Metadata } from "next";
import { AccessibilityReportForm } from "@/components/interactive/AccessibilityReportForm";

export const metadata: Metadata = {
  title: "Accessibility statement",
  description: "What this site does for accessibility, what still falls short, and how to report a problem.",
};

type Section = { heading: string; paragraphs?: readonly string[]; list?: readonly string[] };

const STATEMENT = {
  updated: "Last updated: {{Month D, YYYY}}",
  intro: "{{Intro from the statement template.}}",
  sections: [
    { heading: "My goal", paragraphs: ["{{...}}"] },
    { heading: "What's built in", list: ["{{...}}"] },
    { heading: "How I check it", list: ["{{...}}"] },
    { heading: "What still falls short", list: ["{{...}}"] },
  ] satisfies readonly Section[],
  report: [
    "{{Which page, what you were trying to do, what you use. Reply time.}}",
    "{{Second way to reach you if the form doesn't work.}}",
  ],
} as const;

export default function AccessibilityPage() {
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-12 leading-relaxed">
      <h1>Accessibility statement</h1>
      <p>{STATEMENT.updated}</p>
      <p>{STATEMENT.intro}</p>
      {STATEMENT.sections.map((s) => (
        <section key={s.heading} aria-labelledby={slug(s.heading)}>
          <h2 id={slug(s.heading)}>{s.heading}</h2>
          {"paragraphs" in s && s.paragraphs?.map((p) => <p key={p}>{p}</p>)}
          {"list" in s && s.list && (
            <ul>
              {s.list.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <section aria-labelledby="report">
        <h2 id="report">Report a problem</h2>
        {STATEMENT.report.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <AccessibilityReportForm />
      </section>
    </main>
  );
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
