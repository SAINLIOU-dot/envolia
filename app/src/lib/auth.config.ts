import type { NextAuthConfig } from "next-auth";
import type { Role } from "@prisma/client";

// Configuration edge-safe (sans Prisma/bcrypt) : utilisée par le middleware.
export const authConfig = {
  pages: { signIn: "/connexion" },
  session: { strategy: "jwt" },
  providers: [], // le provider Credentials est ajouté dans auth.ts (Node.js)
  callbacks: {
    authorized({ auth, request }) {
      const connecte = Boolean(auth?.user);
      const protege =
        request.nextUrl.pathname.startsWith("/dashboard") ||
        request.nextUrl.pathname.startsWith("/admin");
      if (protege) return connecte; // sinon redirection vers /connexion
      return true;
    },
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      // Bascule client -> vendeur : mise à jour du rôle dans le JWT.
      if (trigger === "update" && session?.user?.role) {
        token.role = session.user.role as Role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
