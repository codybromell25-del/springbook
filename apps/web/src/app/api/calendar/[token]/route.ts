import { NextResponse, type NextRequest } from "next/server";

import { getAdminSupabase } from "@/lib/supabase/admin";

type FeedRow = { owner_id: string };
type SessionRow = {
  id: string;
  studio_id: string;
  class_id: string | null;
  status: "planned" | "taught" | "cancelled" | "covered";
  scheduled_at: string | null;
  taught_at: string;
  length_min: number;
  title: string | null;
  cancelled_reason: string | null;
  created_at?: string;
  updated_at?: string;
  studios: { name: string } | { name: string }[] | null;
  classes: { title: string } | { title: string }[] | null;
};

const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;

/** ICS date-time in UTC: 20261201T180000Z */
function icsUtc(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

/** Escape text per RFC 5545 §3.3.11. */
function esc(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Fold lines longer than 75 octets (RFC 5545 §3.1). */
function fold(line: string) {
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch) > 73) {
      out.push(cur);
      cur = " " + ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n");
}

function one<T>(v: T | T[] | null): T | null {
  return Array.isArray(v) ? v[0] ?? null : v;
}

const STATUS_WORD = { planned: "Planned", taught: "Taught", cancelled: "Cancelled", covered: "Covered" } as const;

/**
 * GET /api/calendar/<token> → text/calendar feed of the owner's sessions,
 * 30 days back to 90 days ahead. The token is the only credential, so this
 * uses the admin client and never leaks beyond that owner's rows.
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!TOKEN_RE.test(token)) return new NextResponse("Not found", { status: 404 });

  const admin = getAdminSupabase();
  if (!admin) return new NextResponse("Not configured", { status: 503 });

  const { data: feed } = await admin.from("calendar_feeds").select("owner_id").eq("token", token).maybeSingle<FeedRow>();
  if (!feed) return new NextResponse("Not found", { status: 404 });

  const now = new Date();
  const from = new Date(now.getTime() - 30 * 86_400_000);
  const to = new Date(now.getTime() + 90 * 86_400_000);

  const { data: rows, error } = await admin
    .from("class_logs")
    .select("id,studio_id,class_id,status,scheduled_at,taught_at,length_min,title,cancelled_reason,created_at,updated_at,studios(name),classes(title)")
    .eq("owner_id", feed.owner_id)
    .gte("scheduled_at", from.toISOString())
    .lt("scheduled_at", to.toISOString())
    .order("scheduled_at", { ascending: true })
    .returns<SessionRow[]>();
  if (error) return new NextResponse("Error", { status: 500 });

  const stamp = icsUtc(now);
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Spring Notes//Schedule//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Spring Notes",
    "X-PUBLISHED-TTL:PT1H",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
  ];

  for (const r of rows ?? []) {
    const start = new Date(r.scheduled_at ?? r.taught_at);
    const end = new Date(start.getTime() + r.length_min * 60_000);
    const studio = one(r.studios)?.name ?? "Studio";
    const plan = one(r.classes)?.title ?? null;
    const name = r.title || plan || "Pilates class";
    const summary = `${r.status === "cancelled" ? "Cancelled: " : r.status === "covered" ? "Covered: " : ""}${name} · ${studio}`;
    const desc = [plan ? `Class plan: ${plan}` : null, `Status: ${STATUS_WORD[r.status]}${r.cancelled_reason ? ` (${r.cancelled_reason})` : ""}`, `${r.length_min} min`, "Spring Notes"].filter(Boolean).join("\n");
    const seq = r.updated_at ? Math.floor(new Date(r.updated_at).getTime() / 1000) % 1_000_000 : 0;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${r.id}@springnotes`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsUtc(start)}`,
      `DTEND:${icsUtc(end)}`,
      `SUMMARY:${esc(summary)}`,
      `DESCRIPTION:${esc(desc)}`,
      `LOCATION:${esc(studio)}`,
      `STATUS:${r.status === "cancelled" ? "CANCELLED" : "CONFIRMED"}`,
      `SEQUENCE:${seq}`,
      ...(r.status === "cancelled" || r.status === "covered" ? ["TRANSP:TRANSPARENT"] : []),
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");

  const body = lines.map(fold).join("\r\n") + "\r\n";
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="spring-notes.ics"',
      "Cache-Control": "private, max-age=300",
    },
  });
}
