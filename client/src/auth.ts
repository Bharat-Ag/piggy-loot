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
    async jwt({ token, user }) {
      if (user) {
        token.accessToken = user.accessToken;
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken;
      if (session.user) session.user.id = token.id ?? "";
      return session;
    },
  },
});
