import { PrismaAdapter } from "@next-auth/prisma-adapter";
import type { NextAuthOptions } from "next-auth";
import { prisma } from "@/lib/prisma";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  pages: { signIn: "/login" },
  debug: true,
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.toLowerCase()?.trim();
        const password = credentials?.password;

        if (!email || !password) return null;

        const user = await (prisma as any).user.findUnique({
          where: { email },
          select: {
            id: true,
            email: true,
            name: true,
            age: true,
            hashedPassword: true,
            isPremium: true,
            isAdmin: true,
          },
        });

        if (!user?.hashedPassword) return null;

        const ok = await bcrypt.compare(password, user.hashedPassword);
        if (!ok) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          age: user.age,
          isPremium: user.isPremium,
          isAdmin: user.isAdmin,
        } as any;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      // On first sign in, attach user id and profile info
      if (user) {
        token.id = (user as any).id;
        token.name = user.name ?? null;
        token.age = (user as any).age ?? null;
      }
      // If user updated session (e.g., onboarding), update token
      if (trigger === "update" && session) {
        if (session.name !== undefined) token.name = session.name;
        if ((session as any).age !== undefined) token.age = (session as any).age;
      }
      (token as any).needsOnboarding = !(token.name && token.age);
      // Attach flags (isPremium, isAdmin) from DB when possible
      try {
        if ((token as any).id) {
          const dbUser = await (prisma as any).user.findUnique({ where: { id: (token as any).id }, select: { isPremium: true, isAdmin: true } });
          if (dbUser) {
            (token as any).isPremium = !!dbUser.isPremium;
            (token as any).isAdmin = !!dbUser.isAdmin;
          }
        }
      } catch {}
      return token;
    },
    async session({ session, token }) {
      (session as any).id = (token as any).id;
      (session as any).age = (token as any).age ?? null;
      (session as any).needsOnboarding = (token as any).needsOnboarding ?? false;
      (session as any).isPremium = (token as any).isPremium ?? false;
      (session as any).isAdmin = (token as any).isAdmin ?? false;
      
      // Garante que user tenha isPremium
      if (session.user) {
        (session.user as any).isPremium = (token as any).isPremium ?? false;
        (session.user as any).isAdmin = (token as any).isAdmin ?? false;
      }
      
      return session;
    },
  },
};
