import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase/server";
import { site } from "@/lib/site";

const bodySchema = z.object({ class_id: z.uuid() });

type ShareRow = { token: string };

/**
 * POST /api/share  { class_id }  ->  { url }
 * Creates (or returns the existing active) public share link for a class the
 * caller owns. Runs as the signed-in user, so RLS on classes/class_shares does
 * the ownership check.
 */
export async function POST(req: NextRequest) {
  const supabase = await getServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Not configured." }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "class_id (uuid) is required." }, { status: 400 });
  const { class_id } = parsed.data;

  // Ownership: RLS hides classes that are not ours, so a miss is a 404.
  const { data: cls } = await supabase.from("classes").select("id").eq("id", class_id).maybeSingle<{ id: string }>();
  if (!cls) return NextResponse.json({ error: "Class not found." }, { status: 404 });

  const { data: existing } = await supabase
    .from("class_shares")
    .select("token")
    .eq("class_id", class_id)
    .is("revoked_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<ShareRow>();

  let token = existing?.token;
  if (!token) {
    const { data: created, error } = await supabase
      .from("class_shares")
      .insert({ class_id, owner_id: user.id })
      .select("token")
      .single<ShareRow>();
    if (error || !created) return NextResponse.json({ error: "Could not create link." }, { status: 500 });
    token = created.token;
  }

  return NextResponse.json({ url: `${site.url}/c/${token}` });
}

/**
 * DELETE /api/share?class_id=...  ->  { revoked: n }
 * Revokes every active share for the class. Idempotent.
 */
export async function DELETE(req: NextRequest) {
  const supabase = await getServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Not configured." }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const parsed = bodySchema.safeParse({ class_id: req.nextUrl.searchParams.get("class_id") });
  if (!parsed.success) return NextResponse.json({ error: "class_id (uuid) is required." }, { status: 400 });

  const { data, error } = await supabase
    .from("class_shares")
    .update({ revoked_at: new Date().toISOString() })
    .eq("class_id", parsed.data.class_id)
    .eq("owner_id", user.id)
    .is("revoked_at", null)
    .select("token");
  if (error) return NextResponse.json({ error: "Could not revoke link." }, { status: 500 });

  return NextResponse.json({ revoked: data?.length ?? 0 });
}
