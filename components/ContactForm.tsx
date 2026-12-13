"use client";

import { useState, type FormEvent } from "react";
import { CircleCheck } from "lucide-react";
import { EMAIL, FormAlert, Spinner, field, label, primaryButton } from "@/components/AuthControls";
import { TextField } from "@/components/CompanyFields";

// The /contact form. Posts to /api/contact, which checks everything again
// and emails the message.

type Field = "name" | "email" | "topic" | "message";
type Errors = Partial<Record<Field, string>>;

const MIN_MESSAGE = 10;
const MAX_MESSAGE = 5000;

export function ContactForm({
  topics,
  initialTopic,
  fallbackEmail,
}: {
  topics: readonly { value: string; label: string }[];
  initialTopic?: string;
  // Shown if sending fails, so the visitor still has a way to reach us.
  fallbackEmail: string;
}) {
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [length, setLength] = useState(0);

  const clear = (name: Field) => () =>
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;

    const next: Errors = {};
    if (!data.name?.trim()) next.name = "Enter your name";
    if (!EMAIL.test(data.email?.trim() ?? "")) next.email = "Enter a valid email address";
    if (!data.topic) next.topic = "Choose a topic";
    const message = data.message?.trim() ?? "";
    if (message.length < MIN_MESSAGE) next.message = `Write at least ${MIN_MESSAGE} characters`;
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body: { errors?: Errors; error?: string } = await res.json().catch(() => ({}));
      if (res.ok) setSent(true);
      else if (body.errors) setErrors(body.errors);
      else setFormError(body.error ?? "Your message couldn't be sent. Try again.");
    } catch {
      setFormError("We couldn't reach WebAuth. Check your connection and try again.");
    }
    setSending(false);
  }

  if (sent)
    return (
      <div role="status" className="flex flex-col gap-2 rounded-sm border border-line bg-wash p-4 sm:p-6">
        <p className="inline-flex items-center gap-2 text-16 font-semibold text-good">
          <CircleCheck className="size-5" strokeWidth={2} aria-hidden="true" />
          Message sent
        </p>
        <p className="text-16 text-ink">
          Thanks. We&apos;ll reply to the email address you gave, usually within two working days.
        </p>
      </div>
    );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {formError && <FormAlert>{`${formError} You can also write to ${fallbackEmail}.`}</FormAlert>}

      {/* Hidden from people; bots that fill it are ignored by the server. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="contact-website">Website</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <TextField
          id="contact-name"
          name="name"
          label="Your name"
          autoComplete="name"
          maxLength={100}
          error={errors.name}
          disabled={sending}
          onChange={clear("name")}
        />
        <TextField
          id="contact-email"
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          maxLength={254}
          error={errors.email}
          disabled={sending}
          onChange={clear("email")}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="contact-topic" className={label}>
          Topic
        </label>
        <select
          id="contact-topic"
          name="topic"
          required
          defaultValue={topics.some((t) => t.value === initialTopic) ? initialTopic : ""}
          disabled={sending}
          onChange={clear("topic")}
          aria-invalid={errors.topic ? true : undefined}
          aria-describedby={errors.topic ? "contact-topic-error" : undefined}
          className={`${field} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%235c574d%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:16px] bg-[right_16px_center] bg-no-repeat pr-10`}
        >
          <option value="" disabled>
            Choose a topic
          </option>
          {topics.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        {errors.topic && (
          <p id="contact-topic-error" className="text-14 font-semibold text-bad">
            {errors.topic}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="contact-message" className={label}>
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={7}
          maxLength={MAX_MESSAGE}
          disabled={sending}
          placeholder="If it's about a report, include its link."
          onChange={(e) => {
            clear("message")();
            setLength(e.target.value.length);
          }}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? "contact-message-error contact-message-count" : "contact-message-count"}
          className={`${field} h-auto min-h-40 resize-y py-3`}
        />
        <div className="flex justify-between gap-3 text-14">
          <span>
            {errors.message && (
              <span id="contact-message-error" className="font-semibold text-bad">
                {errors.message}
              </span>
            )}
          </span>
          <span id="contact-message-count" className="shrink-0 tabular-nums text-muted">
            {length} / {MAX_MESSAGE}
          </span>
        </div>
      </div>

      <button type="submit" disabled={sending} className={`${primaryButton} sm:w-auto sm:self-start sm:px-6`}>
        {sending && <Spinner />}
        {sending ? "Sending" : "Send message"}
      </button>
    </form>
  );
}
