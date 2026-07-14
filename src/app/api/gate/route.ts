import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE_NAME,
  accessCookieOptions,
  expectedCookieValue,
} from "@/lib/access";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: NextRequest) {
  const secret = process.env.ACCESS_KEY;

  let key: unknown;
  try {
    ({ key } = await request.json());
  } catch {
    key = undefined;
  }

  if (!secret || typeof key !== "string" || key.length === 0) {
    return NextResponse.json({ ok: false }, { status: 401, headers: NO_STORE });
  }

  // Compare HMACs rather than the raw strings so the comparison timing
  // reveals nothing about the secret.
  const [expected, submitted] = await Promise.all([
    expectedCookieValue(secret),
    expectedCookieValue(key),
  ]);
  if (submitted !== expected) {
    return NextResponse.json({ ok: false }, { status: 401, headers: NO_STORE });
  }

  const res = NextResponse.json({ ok: true }, { headers: NO_STORE });
  res.cookies.set(
    COOKIE_NAME,
    expected,
    accessCookieOptions(request.nextUrl.protocol === "https:"),
  );
  return res;
}
