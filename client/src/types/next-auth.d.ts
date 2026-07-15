import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    /** JWT issued by the Express backend - attach as `Authorization: Bearer <accessToken>` on API calls. */
    accessToken?: string;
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
