import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/upload-session-store";

const MAX_BYTES = 8 * 1024 * 1024; // 8MB

type Ctx = { params: { id: string } };

// Mobile uploads the image here. Multipart form with "image" field.
export async function POST(req: NextRequest, { params }: Ctx) {
  try {
    const { id } = params;
    const session = await store.get(id);
    if (!session) {
      return NextResponse.json(
        { error: "Session not found or expired" },
        { status: 404 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("image");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image too large (max 8MB)" },
        { status: 413 }
      );
    }

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    await store.put(id, base64, file.type || "image/jpeg");

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Upload session POST error:", error);
    return NextResponse.json(
      { error: "Failed to upload image" },
      { status: 500 }
    );
  }
}

// Desktop polls here. Returns { image, contentType } once the mobile device has
// uploaded, then deletes the session to prevent reuse.
export async function GET(_req: NextRequest, { params }: Ctx) {
  try {
    const { id } = params;
    const session = await store.get(id);
    if (!session) {
      return NextResponse.json({ image: null });
    }
    if (!session.imageBase64) {
      return NextResponse.json({ image: null });
    }

    // Single-shot retrieval — remove after sending to the desktop
    await store.delete(id);
    return NextResponse.json({
      image: session.imageBase64,
      contentType: session.contentType,
    });
  } catch (error) {
    console.error("Upload session GET error:", error);
    return NextResponse.json(
      { error: "Failed to read session" },
      { status: 500 }
    );
  }
}
