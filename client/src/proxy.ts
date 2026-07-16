import { NextResponse } from "next/server";

import { auth } from "@/auth";

// "/" needs an exact match - every path starts with "/", so `startsWith` would
// treat the whole app as protected. Routes added later (e.g. "/wallet") can
// use prefix matching as usual.
const protectedRoutes = ["/", "/jars", "/people", "/transactions", "/settings", "/profile"];
const authRoutes = ["/login", "/register"];

function matchesRoute(pathname: string, route: string) {
  return route === "/" ? pathname === "/" : pathname.startsWith(route);
}

export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;

  const isProtectedRoute = protectedRoutes.some((route) => matchesRoute(nextUrl.pathname, route));
  const isAuthRoute = authRoutes.some((route) => matchesRoute(nextUrl.pathname, route));

  if (isProtectedRoute && !isLoggedIn) {
    const loginUrl = new URL("/login", nextUrl);
    loginUrl.searchParams.set("callbackUrl", nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthRoute && isLoggedIn) {
    return NextResponse.redirect(new URL("/", nextUrl));
  }
});

export const config = {
  matcher: [
    "/",
    "/jars/:path*",
    "/people/:path*",
    "/transactions/:path*",
    "/settings/:path*",
    "/profile/:path*",
    "/login",
    "/register",
  ],
};
