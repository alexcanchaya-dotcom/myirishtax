import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import type { Provider } from "next-auth/providers/index";
import { googleCredentials } from "@/lib/auth/providers";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from '@/lib/db';
import bcrypt from "bcryptjs";


/** Copies the user's plan from the database onto the session token. */
async function refreshSubscription(
  token: { subscriptionTier?: unknown; subscriptionStatus?: unknown; stripeCustomerId?: unknown },
  userId: string
) {
  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      subscriptionTier: true,
      subscriptionStatus: true,
      stripeCustomerId: true,
    },
  });
  if (dbUser) {
    token.subscriptionTier = dbUser.subscriptionTier;
    token.subscriptionStatus = dbUser.subscriptionStatus;
    token.stripeCustomerId = dbUser.stripeCustomerId;
  }
}

/**
 * Sign-in methods. Credentials (email + password) is the existing method. Google is added only when the accounts flag
 * is on and GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are set (see lib/auth/providers.ts); otherwise it does not exist.
 * Google does not link into an existing password account with the same email (no dangerous account linking).
 */
export function buildProviders(env: Record<string, string | undefined>): Provider[] {
  const providers: Provider[] = [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid credentials");
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user || !user.password) {
          throw new Error("Invalid credentials");
        }

        const isCorrectPassword = await bcrypt.compare(
          credentials.password,
          user.password
        );

        if (!isCorrectPassword) {
          throw new Error("Invalid credentials");
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
        };
      },
    }),
  ];
  const google = googleCredentials(env);
  if (google) providers.push(GoogleProvider({ clientId: google.clientId, clientSecret: google.clientSecret }));
  return providers;
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: buildProviders(process.env),
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/auth/login",
    signOut: "/auth/logout",
    error: "/auth/error",
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        await refreshSubscription(token, user.id);
      }

      // update() from the browser: re-read the plan from the database. Never copy what the browser sent,
      // or any signed-in user could give themselves a paid plan.
      if (trigger === "update" && token.id) {
        await refreshSubscription(token, token.id);
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.subscriptionTier = token.subscriptionTier as string;
        session.user.subscriptionStatus = token.subscriptionStatus as string;
        session.user.stripeCustomerId = token.stripeCustomerId as string | null;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
