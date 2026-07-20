"use client";

import { useEffect } from "react";
import { signOut } from "next-auth/react";
import { toast } from "sonner";

/**
 * Opens a Server-Sent Events connection to the backend (through the
 * same-origin proxy, so no token handling needed here) and listens for
 * real-time account events - currently just "force-logout", pushed by
 * `POST /api/auth/logout-other-devices` when the user changes their
 * password on another device/tab and chooses to sign this one out
 * immediately (see `ChangePasswordDialog`'s two-option prompt).
 *
 * This is a UX nicety layered on top of the real security boundary, not
 * the boundary itself: even if this event never arrives (tab closed,
 * network hiccup, browser blocked the connection), `protect` independently
 * rejects this device's token on its very next request anyway, via the
 * `passwordChangedAt` check in `auth.middleware.js`. This listener just
 * means an open tab finds out immediately instead of on its next API call.
 *
 * Mounted once in `app/(view)/layout.tsx`, which doesn't remount across
 * navigations within the authenticated section - so one connection persists
 * per open tab rather than reopening on every page change.
 */
export function SessionEventsListener() {
  useEffect(() => {
    const source = new EventSource("/api/backend/auth/events");

    const onForceLogout = () => {
      toast.info("You were signed out because your password was changed on another device.");
      signOut({ callbackUrl: "/login" });
    };

    source.addEventListener("force-logout", onForceLogout);

    return () => {
      source.removeEventListener("force-logout", onForceLogout);
      source.close();
    };
  }, []);

  return null;
}
