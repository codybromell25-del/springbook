"use client";

import { useActionState, useId } from "react";
import { joinWaitlist, type WaitlistState } from "@/app/actions/waitlist";

const initial: WaitlistState = { status: "idle" };

export function WaitlistForm({
  compact = false,
  tone = "light",
  align = "left",
}: {
  compact?: boolean;
  /** "dark" renders white controls for use on an ink background. */
  tone?: "light" | "dark";
  align?: "left" | "center";
}) {
  const [state, action, pending] = useActionState(joinWaitlist, initial);
  const id = useId();
  const done = state.status === "success" || state.status === "duplicate";
  const dark = tone === "dark";

  if (done) {
    return (
      <div
        role="status"
        className={`card card-sm px-6 py-5 text-left text-sm leading-6 ${align === "center" ? "mx-auto max-w-md" : "max-w-md"} ${dark ? "!border-white/15 !shadow-none" : ""}`}
      >
        {state.status === "success" ? (
          <>
            <p className="font-heading text-xl text-ink">You&apos;re on the list.</p>
            <p className="mt-1 text-ink-soft">
              We&apos;ll email <span className="text-ink">{state.email}</span> when the first
              instructor builds open in January.
            </p>
          </>
        ) : (
          <>
            <p className="font-heading text-xl text-ink">You&apos;re already on the list.</p>
            <p className="mt-1 text-ink-soft">
              <span className="text-ink">{state.email}</span> is signed up — nothing more to do.
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <form action={action} className={`w-full ${align === "center" ? "mx-auto max-w-md" : compact ? "" : "max-w-md"}`} noValidate>
      <label htmlFor={`${id}-email`} className="sr-only">
        Email address
      </label>
      <div className="flex w-full flex-col gap-2 sm:flex-row">
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          aria-invalid={state.status === "error" || undefined}
          aria-describedby={state.status === "error" ? `${id}-error` : undefined}
          className={`input flex-1 ${dark ? "input-on-dark" : ""}`}
        />
        {/* Honeypot: hidden from people, visible to bots. */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />
        <button type="submit" disabled={pending} className={`btn shrink-0 ${dark ? "btn-light" : "btn-primary"}`}>
          {pending ? "Joining…" : "Join the waitlist"}
        </button>
      </div>
      <p
        id={state.status === "error" ? `${id}-error` : undefined}
        role={state.status === "error" ? "alert" : undefined}
        className={`mt-3 text-sm ${align === "center" ? "text-center" : ""} ${
          state.status === "error" ? (dark ? "text-white" : "text-danger") : dark ? "text-white/60" : "text-ink-muted"
        }`}
      >
        {state.status === "error"
          ? state.message
          : "Free 14-day trial when we launch. No spam, one email when it's ready."}
      </p>
    </form>
  );
}
