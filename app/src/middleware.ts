import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

// Protège /dashboard (voir callback `authorized` dans auth.config.ts).
// Le routage par domaine personnalisé (duplicata) viendra en Phase 3.
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/dashboard/:path*"],
};
