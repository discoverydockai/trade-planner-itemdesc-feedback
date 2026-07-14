import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/upload-session-store";

// Temporary binary image host used by the Zonos vision path.
//
// The Zonos GraphQL `classificationsCalculate` mutation requires a
// publicly-fetchable `imageUrl`, not raw bytes. We store the user's uploaded
// bytes in the shared upload-session-store (Upstash Redis in production,
// in-memory in dev) under a random UUID, then hand Zonos a URL pointing at
// this endpoint. Zonos fetches the bytes once, we delete the session, done.
//
// Security notes:
// - No auth: Zonos's servers fetch without credentials. Access control is
//   bounded by the random UUID, the 10-minute Redis TTL, and the single-shot
//   delete-after-fetch below.
// - This endpoint is separate from /api/upload-session/[id] because that one
//   returns JSON { image, contentType } for the QR phone-handoff polling
//   flow, which is the wrong response shape for an upstream API fetching an
//   imageUrl.

type Ctx = { params: { id: string } };

export async function GET(_req: NextRequest, { params }: Ctx) {
  try {
    const { id } = params;
    const session = await store.get(id);
    if (!session || !session.imageBase64) {
      return new NextResponse("Not found", { status: 404 });
    }

    const buffer = Buffer.from(session.imageBase64, "base64");
    const contentType = session.contentType || "image/jpeg";

    // Fire-and-forget single-shot delete so Zonos can't refetch and so
    // the Redis TTL doesn't leave stale image bytes around.
    store.delete(id).catch((e) => {
      console.error("tmp-image: failed to delete session:", e);
    });

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buffer.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("tmp-image GET error:", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
