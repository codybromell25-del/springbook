export type AppRole = "admin" | "instructor";

/**
 * Read a claim from a JWT payload without verifying the signature.
 * Only used for routing decisions (proxy, header link); server pages re-check
 * against Supabase before trusting anything.
 */
export function readJwtPayload(token: string | undefined | null): Record<string, unknown> | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length < 2) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json =
      typeof atob === "function"
        ? decodeURIComponent(
            Array.from(atob(padded), (c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join(""),
          )
        : Buffer.from(padded, "base64").toString("utf8");
    const payload = JSON.parse(json);
    return typeof payload === "object" && payload ? (payload as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function roleFromToken(token: string | undefined | null): AppRole {
  const payload = readJwtPayload(token);
  return payload?.user_role === "admin" ? "admin" : "instructor";
}
