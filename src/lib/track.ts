// Front-end activity tracking — demo stub.
//
// The PRD asks for analytics on front-end activity. In this workshop demo we
// only log to the console; there is no real analytics pipeline. Swap this
// implementation for a real client (Segment, GA, etc.) without touching call
// sites.
export function track(event: string, props?: Record<string, unknown>): void {
  if (typeof console !== "undefined") {
    console.log(`[track] ${event}`, props ?? {});
  }
}
