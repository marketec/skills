// app/api/accessibility-report/route.ts. From the accessibility-evaluation skill (MIT).
// Validates the report and emails it to a private inbox. Nothing is stored and nothing goes to a
// marketing list: reports can reveal a disability.
//
// Wire sendReport() to the email service the project already uses (Postmark, Resend, SES, ...).
// If the project has rate limiting or Turnstile on other forms, add them here the same way.

const LIMITS = { name: 100, email: 254, page: 300, message: 5000, tools: 300 } as const;
const MAX_BODY_BYTES = 12_000;

type Report = { name: string; email: string; page: string; message: string; tools: string };

function field(body: Record<string, unknown>, key: keyof typeof LIMITS): string {
  const v = body[key];
  return typeof v === "string" ? v.trim().slice(0, LIMITS[key]) : "";
}

async function sendReport(report: Report): Promise<void> {
  // Replace with the project's email sender. Keep the inbox address in a server-only env var.
  const to = process.env.ACCESSIBILITY_REPORT_TO;
  if (!to) throw new Error("ACCESSIBILITY_REPORT_TO is not set");
  console.info(`accessibility report from ${report.name} for ${to}`); // never log the message itself
  throw new Error("sendReport is not wired to an email service yet");
}

export async function POST(req: Request): Promise<Response> {
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return Response.json({ status: "error" }, { status: 413 });

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return Response.json({ status: "error" }, { status: 400 });
  }

  // Bots fill every field. Pretend it worked and send nothing.
  if (typeof body.website === "string" && body.website.length > 0) return Response.json({ status: "ok" });

  const report: Report = {
    name: field(body, "name").replace(/[\r\n]+/g, " "), // goes in the subject line
    email: field(body, "email").toLowerCase(),
    page: field(body, "page"),
    message: field(body, "message"),
    tools: field(body, "tools"),
  };
  if (!report.name || !report.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(report.email)) {
    return Response.json({ status: "error" }, { status: 400 });
  }

  try {
    await sendReport(report);
    return Response.json({ status: "ok" });
  } catch (err) {
    console.error("accessibility report: send failed", err instanceof Error ? err.message : "unknown");
    return Response.json({ status: "error" }, { status: 502 });
  }
}
