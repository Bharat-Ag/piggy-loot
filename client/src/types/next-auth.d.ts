import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    // No `accessToken` here on purpose - this type is what `useSession()`/
    // `/api/auth/session` expose to client-side JS. The backend JWT is only
    // ever read server-side, via `getToken()` (see `services/api.ts` and
    // `app/api/backend/[...path]/route.ts`), never through the session.
    user: {
      id: string;
    } & DefaultSession["user"];
  }

  interface User {
    accessToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    id?: string;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    accessToken?: string;
    id?: string;
  }
}
