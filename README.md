# Claude skills for websites and small businesses

Free skills from the [Builder Lab](https://marksarria.com) workshops. Each one takes a job builders or business owners skip or pay for, and lets Claude do it with you.

**First up: find out if your website works for everyone.** Scan any site for accessibility problems, get a plain-language report you can hand a client, and publish an honest accessibility statement.

By [Mark Sarria](https://marksarria.com), San Fernando Valley. MIT licensed: use them, change them, use them for client work.

## Skills

| Skill | What it does |
|---|---|
| [accessibility-evaluation](skills/accessibility-evaluation/) | Scans any website against WCAG 2.2 AA with axe, walks you through the checks a robot can't do, produces a client-ready HTML evaluation report, writes an honest accessibility statement, and builds the statement page and "report a problem" form for Next.js, WordPress, Elementor, Framer, Webflow, Squarespace, Wix or Shopify. Code projects also get a test that blocks a release when a page fails. |
| [cold-outreach-strategist](skills/cold-outreach-strategist/) | Interviews you about the buyer and offer, develops a messaging strategy, writes permission-first emails and follow-ups, and diagnoses underperforming outreach without inventing results. |

More coming.

## Install

### Ask your AI to help (recommended for beginners)

You do not need to know where skill folders live. Open the skill you want from the table above, copy its GitHub page URL, and send this message to your AI assistant:

```text
Please review and install this skill: [paste link here]

Include the full SKILL.md and supporting files. If you cannot install it directly, walk me through the simplest upload or installation method for my AI platform and help me confirm it is installed.
```

Not every assistant or account supports direct installation. The skill's own README and the options below explain the manual route.

### Claude Code

```
/plugin marketplace add marketec/skills
/plugin install marksarria-skills@marksarria
```

Then ask for a skill in plain words ("check my site's accessibility" or "help me plan a cold email sequence") or call it directly with `/accessibility-evaluation` or `/cold-outreach-strategist`.

To update later: `/plugin marketplace update marksarria`.

### Claude desktop app or claude.ai

For the accessibility skill:

1. Download `accessibility-evaluation.zip` from the [latest release](https://github.com/marketec/skills/releases/latest).
2. In Claude, open **Settings**, find **Skills**, and upload the zip.
3. Turn on code execution if Claude asks, so the scanner can run.

For the outreach skill, package its folder as a ZIP and upload it as a skill; no code execution is required by its workflow.

### By hand

Copy the desired skill folder (`skills/accessibility-evaluation/` or `skills/cold-outreach-strategist/`) into `~/.claude/skills/` (all your projects) or `.claude/skills/` inside one project.

## What the accessibility skill needs

- **Node.js 20 or newer** on the machine that runs the scan (Claude Code on your computer, or Claude's own sandbox).
- **A public URL.** Staging sites behind a password and builder preview links that need a login can't be scanned.
- About **20 minutes** of your time for the by-a-person checks (mainly a screen-reader walkthrough and reading what the scripts flagged). Skip them and the report says "not tested", never "passed".

The scanner installs its packages in a temporary folder, not in your project.

## What to expect

An accessibility evaluation is three kinds of checks. The skill does the first two on its own and walks you through the third:

| How | What it covers |
|---|---|
| **Automated scan** (axe) | WCAG rules a program can read from the page: missing labels and alt text, contrast, headings, page language, sideways scrolling at 320px |
| **Scripted** (Playwright) | A browser robot uses the site like a keyboard, zoom or motion-sensitive visitor: Tabs through everything, finds traps and invisible focus, zooms to 200% and 400%, watches for motion after 5 seconds, checks for captions, submits forms empty (with sending blocked), and previews what a screen reader announces |
| **By a person** (you, about 20 minutes) | Judgment: does the Tab order make sense, does alt text describe the image, are errors and captions accurate, does the main task work with a real screen reader |

The report labels every row with how it was checked, and anything not done says "not tested", never "passed". Together the first two catch a lot more than a scan alone, but no tool can tell you a site is fully accessible. Only the third, and real users, get you closer.

## The client report

Every evaluation ends with a single HTML file you can email, print to PDF or host: a plain-language summary, what was checked, each problem with who it affects and how to fix it in your builder, technical details for developers, what wasn't covered, and next steps. It's an evaluation, not a quote: it never includes pricing. The report passes its own accessibility scan.

Agencies: run it on a prospect's existing site before you scope the work, then write your own proposal from its fix-first list. "Here's what we found and what we'd fix" is a better pitch than "we build accessible sites". If you host a report, use an unlisted or password-protected link: a public list of a client's accessibility failures helps the wrong people.

## What it will and won't say

An automated scan finds roughly a third to half of real accessibility problems. This skill is built to be honest about that:

- It calls its work an **evaluation**, not a certification or a full audit.
- It never writes "fully compliant" or "ADA compliant".
- Every statement it writes includes what still falls short.
- It recommends against accessibility overlay widgets.

It is not legal advice. If you have a legal question about accessibility, talk to a lawyer.

## Where this came from

[marksarria.com](https://marksarria.com) runs axe on 57 screens on every change and won't publish if anything fails. Its [accessibility statement](https://marksarria.com/accessibility) says what's built in, how it's checked, what still falls short, and how to report a problem. This skill packages that setup so it works on any site, including the ones you build in a page builder.

## Contributing

Found a problem or a wrong step for your builder? [Open an issue](https://github.com/marketec/skills/issues). Menu names in site builders change often, so corrections are welcome.

## License

[MIT](LICENSE) © 2026 Mark Sarria
