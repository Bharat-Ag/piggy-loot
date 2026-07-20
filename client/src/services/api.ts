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
// for you - they need the token attached here instead. `getToken()` decrypts
// the httpOnly session cookie directly and never touches the `session`
// callback's return value, so this token never becomes visible to the
// browser (unlike reading it via `auth()`, which returns exactly what
// `useSession()` exposes client-side).
//
// `next-auth/jwt` and `next/headers` are dynamically imported (not at the
// top of the file) on purpose: this module is also imported by client
// components (register form, wallet dialogs, ...) for their own browser-side
// axios calls, so a static top-level import of a server-only API here would
// get pulled into the client bundle and fail the build outright - Next.js
// refuses to bundle `next/headers` for the browser. A dynamic import inside
// this branch is never even requested client-side, so it can't break that
// bundle.
if (typeof window === "undefined") {
  api.interceptors.request.use(async (config) => {
    const [{ getToken }, { headers }] = await Promise.all([
      import("next-auth/jwt"),
      import("next/headers"),
    ]);
    const token = await getToken({
      req: { headers: await headers() },
      secret: process.env.AUTH_SECRET,
    });
    if (token?.accessToken) {
      config.headers.Authorization = `Bearer ${token.accessToken}`;
    }
    return config;
  });
} else {
  // A 401 from any authenticated call here always means the session's
  // token is no longer valid - either it expired, or (see `protect` in
  // auth.middleware.js) it was issued before the account's last password
  // change. Public endpoints this client calls directly (register,
  // reset-password) never return 401, so there's no case where this fires
  // for a reason other than "sign this device out."
  api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      if (error.response?.status === 401) {
        const { signOut } = await import("next-auth/react");
        await signOut({ callbackUrl: "/login" });
      }
      return Promise.reject(error);
    }
  );
}

/** The backend always responds with `{ success: false, message }` on error - this pulls that message out of whatever axios throws. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof AxiosError) {
    return (error.response?.data as { message?: string } | undefined)?.message ?? fallback;
  }
  return fallback;
}

export default api;
