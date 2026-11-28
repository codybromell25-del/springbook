"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { site } from "@/lib/site";

type Mode = "code" | "password";
type Step = "email" | "verify";

export function LoginForm({ next, initialError = null }: { next: string; initialError?: string | null }) {
  const router = useRouter();
  const id = useId();
  const [mode, setMode] = useState<Mode>("code");
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(initialError);
  const [pending, setPending] = useState(false);

  async function finish() {
    if (next.startsWith("/app")) {
      const supabase = getBrowserSupabase();
      const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
      const s = data.session;
      if (s) {
        const hash = `#access_token=${encodeURIComponent(s.access_token)}&refresh_token=${encodeURIComponent(s.refresh_token)}&expires_in=${s.expires_in}&token_type=bearer&type=handoff`;
        window.location.assign(`/app${hash}`);
        return;
      }
    }
    router.replace(next);
    router.refresh();
  }

  function clientOrError() {
    const supabase = getBrowserSupabase();
    if (!supabase) setError("Sign-in isn't configured on this site yet.");
    return supabase;
  }

  async function sendCode(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const supabase = clientOrError();
    if (!supabase) return;
    const address = email.trim().toLowerCase();
    if (!address) return setError("Enter your email address.");
    setPending(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${site.url}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    setPending(false);
    if (error) return setError(error.message);
    setStep("verify");
  }

  async function verifyCode(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const supabase = clientOrError();
    if (!supabase) return;
    const code = token.replace(/\s+/g, "");
    if (code.length < 6) return setError("Enter the 6-digit code from the email.");
    setPending(true);
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code,
      type: "email",
    });
    setPending(false);
    if (error) return setError(error.message);
    finish();
  }

  async function signInWithPassword(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const supabase = clientOrError();
    if (!supabase) return;
    const address = email.trim().toLowerCase();
    if (!address) return setError("Enter your email address.");
    if (!password) return setError("Enter your password.");
    setPending(true);
    const { error } = await supabase.auth.signInWithPassword({ email: address, password });
    setPending(false);
    if (error) return setError(error.message);
    finish();
  }

  const errorEl = error ? (
    <p id={`${id}-error`} role="alert" className="mt-3 text-sm text-danger">
      {error}
    </p>
  ) : null;

  if (mode === "code" && step === "verify") {
    return (
      <form onSubmit={verifyCode} noValidate>
        <p className="text-sm leading-6 text-ink-soft">
          We emailed a 6-digit code to <span className="text-ink">{email.trim().toLowerCase()}</span>.
          Enter it below, or tap the link in the email.
        </p>
        <label htmlFor={`${id}-token`} className="eyebrow mt-6 block">
          Code
        </label>
        <input
          id={`${id}-token`}
          name="token"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={8}
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="input font-numeral mt-2 text-center text-xl tracking-[0.3em]"
          autoFocus
        />
        {errorEl}
        <button type="submit" disabled={pending} className="btn btn-primary mt-6 w-full">
          {pending ? "Checking…" : "Log in"}
        </button>
        <button
          type="button"
          onClick={() => {
            setStep("email");
            setToken("");
            setError(null);
          }}
          className="link mt-5 block w-full text-center text-sm"
        >
          Use a different email
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={mode === "code" ? sendCode : signInWithPassword} noValidate>
      <label htmlFor={`${id}-email`} className="eyebrow block">
        Email
      </label>
      <input
        id={`${id}-email`}
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="input mt-2"
      />

      {mode === "password" && (
        <>
          <label htmlFor={`${id}-password`} className="eyebrow mt-5 block">
            Password
          </label>
          <input
            id={`${id}-password`}
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input mt-2"
          />
        </>
      )}

      {errorEl}

      <button type="submit" disabled={pending} className="btn btn-primary mt-6 w-full">
        {pending ? "One moment…" : mode === "code" ? "Email me a code" : "Log in"}
      </button>

      <button
        type="button"
        onClick={() => {
          setMode(mode === "code" ? "password" : "code");
          setError(null);
        }}
        className="link mt-5 block w-full text-center text-sm"
      >
        {mode === "code" ? "Use a password instead" : "Email me a code instead"}
      </button>
    </form>
  );
}
