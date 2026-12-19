import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle } from "drizzle-orm/d1";
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
const date = () => integer({ mode: "timestamp_ms" });
const base = () => ({
  id: text().primaryKey(),
  createdAt: date(),
  updatedAt: date(),
});
const schema = {
  user: sqliteTable("user", {
    ...base(),
    name: text(),
    email: text(),
    emailVerified: integer({ mode: "boolean" }),
    image: text(),
  }),
  session: sqliteTable("session", {
    ...base(),
    userId: text(),
    token: text(),
    expiresAt: date(),
    ipAddress: text(),
    userAgent: text(),
  }),
  account: sqliteTable("account", {
    ...base(),
    userId: text(),
    providerId: text(),
    accountId: text(),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: date(),
    refreshTokenExpiresAt: date(),
    scope: text(),
    password: text(),
  }),
  verification: sqliteTable("verification", {
    ...base(),
    identifier: text(),
    value: text(),
    expiresAt: date(),
  }),
};
export type Env = {
  DB: D1Database;
  CACHE: KVNamespace;
  MEDIA: R2Bucket;
  LIMIT: RateLimit;
  ORIGIN: string;
  SECRET: string;
  GOOGLE_ID?: string;
  GOOGLE_SECRET?: string;
  RESEND_KEY?: string;
  FROM?: string;
};
export function auth(e: Env) {
  async function mail({ user, url }: { user: { email: string }; url: string }) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + e.RESEND_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: e.FROM,
        to: user.email,
        subject: "Hamster • Confirma tu solicitud",
        text: "Para continuar abre este enlace: " + url,
      }),
    });
    if (!res.ok) throw Error("Correo no enviado");
  }
  return betterAuth({
    baseURL: e.ORIGIN,
    advanced: { cookiePrefix: e.ORIGIN === "http://localhost:3001" ? "staging-better-auth" : "better-auth" },
    secret: e.SECRET,
    database: drizzleAdapter(drizzle(e.DB), { provider: "sqlite", schema }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: e.ORIGIN.startsWith("https:"),
      sendResetPassword: e.RESEND_KEY ? mail : undefined,
    },
    emailVerification: {
      sendOnSignUp: !!e.RESEND_KEY,
      sendVerificationEmail: e.RESEND_KEY ? mail : undefined,
    },
    socialProviders:
      e.GOOGLE_ID && e.GOOGLE_SECRET
        ? { google: { clientId: e.GOOGLE_ID, clientSecret: e.GOOGLE_SECRET } }
        : {},
  });
}
