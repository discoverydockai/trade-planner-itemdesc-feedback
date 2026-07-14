import { NextRequest, NextResponse } from "next/server";
import { zonosLandedCostShipment } from "@/lib/providers/zonos";
import { computeDeterministicEstimate } from "@/lib/estimate-format";
import type { DutiesResponse, EstimateRequest } from "@/lib/types";

// Authenticated Duty & Tax Estimator endpoint.
//
// Strategy: try the real Zonos landed-cost workflow first (most accurate); on
// any failure — no credential token (local dev), Zonos error, etc. — fall back
// to a deterministic demo estimate so the page always returns a usable result.
export async function POST(req: NextRequest) {
  let body: EstimateRequest;
  try {
    body = (await req.json()) as EstimateRequest;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!body?.shipment || !Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json(
      { error: "Shipment and at least one product are required" },
      { status: 400 }
    );
  }

  let result: DutiesResponse;
  let usedFallback = false;
  try {
    result = await zonosLandedCostShipment(body);
  } catch (error) {
    usedFallback = true;
    console.warn(
      "Estimate: Zonos unavailable, using deterministic fallback:",
      error instanceof Error ? error.message : error
    );
    result = computeDeterministicEstimate(body);
  }

  // PRD: store request + response payloads for traceability. Demo stub — logs
  // only; no real persistence layer in this workshop prototype.
  console.log(
    "[estimate] request/response",
    JSON.stringify({
      source: usedFallback ? "estimate" : "zonos",
      request: body,
      response: result,
    })
  );

  return NextResponse.json(result);
}
