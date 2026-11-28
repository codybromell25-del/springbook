"use server";

import { z } from "zod";
import { getPublicSupabase } from "@/lib/supabase";

export type WaitlistState =
  | { status: "idle" }
  | { status: "success"; email: string }
  | { status: "duplicate"; email: string }
  | { status: "error"; message: string };

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .max(254, "That email address is too long.")
    .email("Enter a valid email address."),
  // Honeypot — real users never fill this.
  website: z.string().max(0).optional(),
});

export async function joinWaitlist(
  _prev: WaitlistState,
  formData: FormData,
): Promise<WaitlistState> {
  const parsed = schema.safeParse({
    email: formData.get("email"),
    website: formData.get("website") ?? "",
  });

  if (!parsed.success) {
    const issue = parsed.error.issues.find((i) => i.path[0] === "email");
    return {
      status: "error",
      message: issue?.message ?? "Enter a valid email address.",
    };
  }

  const email = parsed.data.email.toLowerCase();

  // Honeypot tripped: pretend it worked, store nothing.
  if (parsed.data.website) return { status: "success", email };

  const supabase = getPublicSupabase();
  if (!supabase) {
    return {
      status: "error",
      message:
        "The waitlist isn't connected yet. Please email us instead and we'll add you by hand.",
    };
  }

  const { error } = await supabase
    .from("waitlist")
    .insert({ email, source: "web" });

  if (error) {
    // 23505 = unique_violation on waitlist.email
    if (error.code === "23505") return { status: "duplicate", email };
    console.error("[waitlist] insert failed", error.code, error.message);
    return {
      status: "error",
      message: "Something went wrong on our side. Please try again in a moment.",
    };
  }

  return { status: "success", email };
}
