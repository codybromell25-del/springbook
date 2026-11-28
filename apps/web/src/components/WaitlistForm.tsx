"use client";

import { useActionState, useId } from "react";
import { joinWaitlist, type WaitlistState } from "@/app/actions/waitlist";

const initial: WaitlistState = { status: "idle" };

export function WaitlistForm({ compact = false }: { compact?: boolean }) {
  const [state, action, pending] = useActionState(joinWaitlist, initial);
  const id = useId();
  const done = state.status === "success" || state.status === "duplicate";

  if (done) {
    return (
      <div
        role="status"
        className="rounded-xl border border-line bg-surface px-5 py-4 text-sm leading-6"
      >
        {state.status === "success" ? (
          <>
            <p className="font-medium">You&apos;re on the list.</p>
            <p className="text-muted">
              We&apos;ll email <span className="text-foreground">{state.email}</span>{" "}
              when the first instructor builds open in January.
            </p>
          </>
        ) : (
          <>
            <p className="font-medium">You&apos;re already on the list.</p>
            <p className="text-muted">
              <span className="text-foreground">{state.email}</span> is signed up —
              nothing more to do.
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <form action={action} className="w-full" noValidate>
      <label htmlFor={`${id}-email`} className="sr-only">
        Email address
      </label>
      <div
        className={`flex w-full flex-col gap-2 sm:flex-row ${compact ? "" : "sm:max-w-md"}`}
      >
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
          className="h-12 flex-1 rounded-full border border-line bg-background px-5 text-[15px] outline-none transition-colors placeholder:text-muted focus:border-foreground"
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
        <button
          type="submit"
          disabled={pending}
          className="h-12 shrink-0 rounded-full bg-foreground px-6 text-[15px] font-medium text-background transition-opacity hover:opacity-85 disabled:opacity-60"
        >
          {pending ? "Joining…" : "Join the waitlist"}
        </button>
      </div>
      <p
        id={state.status === "error" ? `${id}-error` : undefined}
        role={state.status === "error" ? "alert" : undefined}
        className={`mt-3 text-sm ${state.status === "error" ? "text-foreground" : "text-muted"}`}
      >
        {state.status === "error"
          ? state.message
          : "Free 14-day trial when we launch. No spam, one email when it's ready."}
      </p>
    </form>
  );
}
