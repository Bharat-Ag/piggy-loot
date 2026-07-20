import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { AxiosError } from "axios";

import { loginUser } from "@/services/auth.service";

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },
      async authorize(credentials) {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!email || !password) return null;

        try {
          const { user, token } = await loginUser({ email, password });
          return { id: user.id, name: user.name, email: user.email, accessToken: token };
        } catch (error) {
          // Wrong credentials or backend down - either way, deny sign-in.
          if (error instanceof AxiosError) return null;
          throw error;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.accessToken = user.accessToken;
        token.id = user.id;
      }
      // Fired by `useSession().update({ accessToken })` - see
      // `ChangePasswordDialog`. Changing the password invalidates every
      // previously-issued token (including this session's), so the backend
      // hands back a fresh one that has to be pushed into the session here,
      // or this device would be logged out by its own password change.
      if (trigger === "update" && session?.accessToken) {
        token.accessToken = session.accessToken;
      }
      return token;
    },
    async session({ session, token }) {
      // Deliberately NOT copying `token.accessToken` onto `session` here.
      // Whatever this callback returns is exactly what `useSession()` and
      // `/api/auth/session` hand back to client-side JS - so putting the
      // backend JWT here would defeat the whole point of the proxy route
      // (`app/api/backend/[...path]/route.ts`), which exists specifically
      // so the browser never sees it. Server-side code that needs the token
      // (the interceptor in `services/api.ts`) reads it via `getToken()`
      // instead, which decrypts the httpOnly cookie directly and never
      // touches this callback's return value.
      if (session.user) session.user.id = token.id ?? "";
      return session;
    },
  },
});
