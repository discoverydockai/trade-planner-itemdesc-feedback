// Shared between src/middleware.ts (Edge runtime) and the /api/gate route
// (Node runtime) — only Web Crypto is safe here, not node:crypto.

export const COOKIE_NAME = "access_granted";
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

const COOKIE_CONTEXT = "clearance-playground-gate-v1";

// The cookie stores this HMAC of a fixed context string keyed with the
// secret — never the secret itself.
export async function expectedCookieValue(secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(COOKIE_CONTEXT));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function accessCookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    path: "/",
    maxAge: COOKIE_MAX_AGE,
    sameSite: "lax" as const,
    secure,
  };
}
