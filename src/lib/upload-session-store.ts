// Pluggable store for the QR-code phone handoff.
//
// Two backends:
//   1. In-memory Map (default, works for localhost dev)
//   2. Upstash Redis (production, auto-detected when UPSTASH_REDIS_REST_URL
//      or the legacy KV_REST_API_URL env var is present)
//
// The in-memory backend is NOT safe across Vercel serverless invocations — use
// the Redis backend in production by creating an Upstash Redis database from
// Vercel's marketplace (Storage → Create database → Upstash → Redis, or the
// equivalent "Redis" row). Vercel auto-injects UPSTASH_REDIS_REST_URL and
// UPSTASH_REDIS_REST_TOKEN on next deploy.

const SESSION_TTL_MS = 10 * 60 * 1000; // 10 minutes

export interface UploadSession {
  imageBase64?: string;
  contentType?: string;
  createdAt: number;
}

export interface UploadSessionStore {
  create(id: string): Promise<void>;
  get(id: string): Promise<UploadSession | null>;
  put(id: string, imageBase64: string, contentType: string): Promise<void>;
  delete(id: string): Promise<void>;
}

// ---------- In-memory implementation ----------
class MemoryStore implements UploadSessionStore {
  private sessions = new Map<string, UploadSession>();

  private sweep() {
    const cutoff = Date.now() - SESSION_TTL_MS;
    Array.from(this.sessions.entries()).forEach(([id, s]) => {
      if (s.createdAt < cutoff) this.sessions.delete(id);
    });
  }

  async create(id: string) {
    this.sweep();
    this.sessions.set(id, { createdAt: Date.now() });
  }

  async get(id: string) {
    this.sweep();
    return this.sessions.get(id) ?? null;
  }

  async put(id: string, imageBase64: string, contentType: string) {
    const existing = this.sessions.get(id);
    this.sessions.set(id, {
      createdAt: existing?.createdAt ?? Date.now(),
      imageBase64,
      contentType,
    });
  }

  async delete(id: string) {
    this.sessions.delete(id);
  }
}

// ---------- Upstash Redis implementation ----------
class RedisStore implements UploadSessionStore {
  private clientPromise: Promise<{
    set: (
      k: string,
      v: UploadSession,
      opts: { ex: number }
    ) => Promise<unknown>;
    get: <T>(k: string) => Promise<T | null>;
    del: (k: string) => Promise<unknown>;
  }> | null = null;

  // Lazy-loaded so the package isn't required when running without Redis env
  // vars during local dev.
  private async client() {
    if (!this.clientPromise) {
      this.clientPromise = (async () => {
        const { Redis } = await import("@upstash/redis");
        // Redis.fromEnv() picks up UPSTASH_REDIS_REST_URL / _TOKEN first, then
        // falls back to KV_REST_API_URL / _TOKEN (legacy Vercel KV envs).
        return Redis.fromEnv() as unknown as {
          set: (
            k: string,
            v: UploadSession,
            opts: { ex: number }
          ) => Promise<unknown>;
          get: <T>(k: string) => Promise<T | null>;
          del: (k: string) => Promise<unknown>;
        };
      })();
    }
    return this.clientPromise;
  }

  private key(id: string) {
    return `upload:${id}`;
  }

  async create(id: string) {
    const redis = await this.client();
    await redis.set(
      this.key(id),
      { createdAt: Date.now() } satisfies UploadSession,
      { ex: SESSION_TTL_MS / 1000 }
    );
  }

  async get(id: string) {
    const redis = await this.client();
    return (await redis.get<UploadSession>(this.key(id))) ?? null;
  }

  async put(id: string, imageBase64: string, contentType: string) {
    const redis = await this.client();
    const existing = await redis.get<UploadSession>(this.key(id));
    await redis.set(
      this.key(id),
      {
        createdAt: existing?.createdAt ?? Date.now(),
        imageBase64,
        contentType,
      } satisfies UploadSession,
      { ex: SESSION_TTL_MS / 1000 }
    );
  }

  async delete(id: string) {
    const redis = await this.client();
    await redis.del(this.key(id));
  }
}

// ---------- Export singleton, chosen by env ----------
// Cache on globalThis so HMR / cross-route module reloads in Next.js dev mode
// don't give us a fresh empty Map per API route. In production on Vercel,
// serverless function boundaries are still separate processes — use the Redis
// backend for that case (see RedisStore above).
const hasRedisEnv =
  !!process.env.UPSTASH_REDIS_REST_URL || !!process.env.KV_REST_API_URL;

const globalForStore = globalThis as unknown as {
  __uploadSessionStore?: UploadSessionStore;
};

export const store: UploadSessionStore =
  globalForStore.__uploadSessionStore ??
  (globalForStore.__uploadSessionStore = hasRedisEnv
    ? new RedisStore()
    : new MemoryStore());
