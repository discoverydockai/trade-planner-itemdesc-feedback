import { NextResponse } from "next/server";
import { store } from "@/lib/upload-session-store";

// Create a new upload session. Returns { id } which the client uses to build
// the mobile upload URL and to poll for the eventual image.
export async function POST() {
  try {
    const id = crypto.randomUUID();
    await store.create(id);
    return NextResponse.json({ id });
  } catch (error) {
    console.error("Create upload session error:", error);
    return NextResponse.json(
      { error: "Failed to create upload session" },
      { status: 500 }
    );
  }
}
