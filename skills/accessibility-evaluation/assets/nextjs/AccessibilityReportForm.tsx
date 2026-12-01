"use client";

// "Report a problem" form for /accessibility. From the accessibility-evaluation skill (MIT).
// Accessible by construction: visible labels, required fields marked in text, errors tied to fields
// with aria-describedby and announced, a polite live region for the result, and a honeypot instead
// of a puzzle CAPTCHA. Restyle freely with Tailwind or the project's tokens; keep the structure.

import { useId, useRef, useState, type FormEvent } from "react";

type Field = "name" | "email" | "message";
type Errors = Partial<Record<Field, string>>;
type Status = "idle" | "sending" | "sent" | "failed";

const MESSAGES: Record<Field, string> = {
  name: "Enter your name.",
  email: "Enter an email address like name@example.com.",
  message: "Tell me what happened.",
};

export function AccessibilityReportForm({ endpoint = "/api/accessibility-report" }: { endpoint?: string }) {
  const id = useId();
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [sentTo, setSentTo] = useState("");
  const refs = {
    name: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    message: useRef<HTMLTextAreaElement>(null),
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget; // React clears currentTarget after the first await
    const data = new FormData(form);
    const value = (k: string) => String(data.get(k) ?? "").trim();

    const next: Errors = {};
    if (!value("name")) next.name = MESSAGES.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value("email"))) next.email = MESSAGES.email;
    if (!value("message")) next.message = MESSAGES.message;
    setErrors(next);

    const first = (Object.keys(next) as Field[])[0];
    if (first) {
      refs[first].current?.focus(); // move to the first problem so keyboard and screen-reader users land on it
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: value("name"),
          email: value("email"),
          page: value("page"),
          message: value("message"),
          tools: value("tools"),
          website: value("website"), // honeypot
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setSentTo(value("email"));
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("failed");
    }
  }

  const describedBy = (f: Field, hint?: string) => [hint, errors[f] ? `${id}-${f}-error` : undefined].filter(Boolean).join(" ") || undefined;

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Accessibility report" className="flex max-w-xl flex-col gap-4">
      <p>Fields marked (required) need an answer.</p>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-name`}>Name (required)</label>
        <input ref={refs.name} id={`${id}-name`} name="name" autoComplete="name" required aria-invalid={!!errors.name} aria-describedby={describedBy("name")} className="min-h-11 border px-2 text-base" />
        {errors.name && <p id={`${id}-name-error`} role="alert">{errors.name}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-email`}>Email (required)</label>
        <input ref={refs.email} id={`${id}-email`} name="email" type="email" autoComplete="email" required aria-invalid={!!errors.email} aria-describedby={describedBy("email")} className="min-h-11 border px-2 text-base" />
        {errors.email && <p id={`${id}-email-error`} role="alert">{errors.email}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-page`}>Which page?</label>
        <input id={`${id}-page`} name="page" className="min-h-11 border px-2 text-base" />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-message`}>What happened? (required)</label>
        <p id={`${id}-message-hint`}>What were you trying to do, and what went wrong?</p>
        <textarea ref={refs.message} id={`${id}-message`} name="message" rows={5} required aria-invalid={!!errors.message} aria-describedby={describedBy("message", `${id}-message-hint`)} className="border px-2 py-1 text-base" />
        {errors.message && <p id={`${id}-message-error`} role="alert">{errors.message}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-tools`}>What do you use?</label>
        <p id={`${id}-tools-hint`}>For example: iPhone with VoiceOver, keyboard only, 200% zoom.</p>
        <input id={`${id}-tools`} name="tools" aria-describedby={`${id}-tools-hint`} className="min-h-11 border px-2 text-base" />
      </div>

      {/* Honeypot: hidden from people and assistive tech, filled in by bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <button type="submit" disabled={status === "sending"} className="min-h-11 self-start border px-4">
        {status === "sending" ? "Sending…" : "Send report"}
      </button>

      <p role="status" aria-live="polite">
        {status === "sent" && `Got it. I'll reply to ${sentTo}.`}
        {status === "failed" && "That didn't send. Please try again, or use the contact details above."}
      </p>
    </form>
  );
}
