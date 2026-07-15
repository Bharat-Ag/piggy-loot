import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

/**
 * Backend proxy route.
 *
 * Every backend call the frontend makes (`services/api.ts`, from the browser)
 * goes through here instead of hitting the Express server directly. This is
 * the ONLY place allowed to read the backend access token back out of the
 * NextAuth session, and it does so entirely server-side - the token never
 * touches the browser.
 *
 * Full request flow:
 *
 *   Browser (axios `api.post("/auth/register", ...)`)
 *     -> same-origin request to /api/backend/auth/register
 *     -> THIS route handler
 *         1. reads the NextAuth session JWT from the HttpOnly cookie via
 *            `getToken()` (server-side only, browser JS can't do this)
 *         2. rebuilds the request (method/query/body/headers) for Express
 *         3. attaches `Authorization: Bearer <accessToken>` IF a session
 *            exists; otherwise forwards with no Authorization header at
 *            all (fine for public routes like /auth/login or /auth/register)
 *     -> Express backend (`API_URL`, e.g. http://localhost:5000/api)
 *     -> Express responds
 *     -> THIS route handler relays status/body/most headers back
 *     -> Browser receives the response, having never seen a token
 */

// Headers that must NOT be forwarded to Express as-is - either because
// they describe THIS request (host/content-length get recomputed by
// fetch for the new target), or because they'd leak the browser's
// NextAuth session cookie / let the browser set its own Authorization
// header and bypass the token this proxy attaches.
const REQUEST_HEADERS_TO_STRIP = new Set([
  "cookie",
  "authorization",
  "host",
  "content-length",
  "transfer-encoding",
]);

// Headers from the Express response that must NOT be relayed back -
// `set-cookie` because Express has no business setting cookies in the
// browser for this app (NextAuth owns the only cookie the browser should
// see), and the rest because they describe the now-stale proxied response
// framing, which the runtime recomputes for the new response we build.
const RESPONSE_HEADERS_TO_STRIP = new Set([
  "set-cookie",
  "content-length",
  "content-encoding",
  "transfer-encoding",
]);

/** Copies headers from `source` into a fresh `Headers`, skipping anything in `strip`. */
function filterHeaders(source: Headers, strip: Set<string>): Headers {
  const result = new Headers();
  source.forEach((value, key) => {
    if (!strip.has(key.toLowerCase())) {
      result.set(key, value);
    }
  });
  return result;
}

const API_URL = process.env.API_URL;

async function handler(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  if (!API_URL) {
    return NextResponse.json(
      { success: false, message: "Server misconfiguration: API_URL is not set" },
      { status: 500 }
    );
  }

  // Rebuild the target Express URL, preserving the path segments and any
  // query string exactly as the browser sent them.
  const { path } = await context.params;
  const targetUrl = new URL(`${API_URL.replace(/\/$/, "")}/${path.join("/")}`);
  targetUrl.search = req.nextUrl.search;

  // Server-side only: decrypts the HttpOnly session cookie and reads the
  // backend JWT back out of it. This is the one place in the whole app
  // allowed to see `accessToken` in plaintext.
  const token = await getToken({ req, secret: process.env.AUTH_SECRET });

  const forwardHeaders = filterHeaders(req.headers, REQUEST_HEADERS_TO_STRIP);
  if (token?.accessToken) {
    forwardHeaders.set("Authorization", `Bearer ${token.accessToken}`);
  }
  // If there's no token (not logged in, or hitting a public route like
  // /auth/login), we simply don't set Authorization - Express treats the
  // request as unauthenticated, same as if it were called directly.

  const hasBody = req.method !== "GET" && req.method !== "HEAD";

  const backendResponse = await fetch(targetUrl, {
    method: req.method,
    headers: forwardHeaders,
    body: hasBody ? await req.arrayBuffer() : undefined,
  });

  const responseHeaders = filterHeaders(backendResponse.headers, RESPONSE_HEADERS_TO_STRIP);

  return new NextResponse(backendResponse.body, {
    status: backendResponse.status,
    statusText: backendResponse.statusText,
    headers: responseHeaders,
  });
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };