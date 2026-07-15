import axios, { AxiosError } from "axios";

const BACKEND_URL = process.env.API_URL ?? "http://localhost:5000/api";

/**
 * Talks to the Express backend in `server/`. Used both from the browser
 * (register/login forms) and from server-side code (NextAuth's `authorize`).
 *
 * In the browser there's no `API_URL` (it's a server-only env var, and the
 * backend's real address shouldn't be public anyway), so requests go through
 * the same-origin `/api/backend/*` proxy in `app/api/backend/[...path]/route.ts`,
 * which forwards them server-to-server. Server-side code (running inside
 * `authorize()`, before any session exists) talks to the backend directly.
 */
const api = axios.create({
  baseURL: typeof window === "undefined" ? BACKEND_URL : "/api/backend",
  headers: { "Content-Type": "application/json" },
});

// Server-side callers (Server Components, Server Actions) hit Express directly,
// so - unlike the browser, which goes through the proxy route that attaches this
// for you - they need the session's token attached here instead. `@/auth` is
// imported dynamically to avoid a module cycle (auth.ts -> auth.service.ts ->
// this file -> auth.ts).
if (typeof window === "undefined") {
  api.interceptors.request.use(async (config) => {
    const { auth } = await import("@/auth");
    const session = await auth();
    if (session?.accessToken) {
      config.headers.Authorization = `Bearer ${session.accessToken}`;
    }
    return config;
  });
}

/** The backend always responds with `{ success: false, message }` on error - this pulls that message out of whatever axios throws. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof AxiosError) {
    return (error.response?.data as { message?: string } | undefined)?.message ?? fallback;
  }
  return fallback;
}

export default api;
