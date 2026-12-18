import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, asc, eq, gt, isNull } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, schema as s } from "@/db";
import type { UserRole } from "@/db/schema";
import type { Locale } from "@/i18n/config";

/*
 * Accounts without passwords: a user asks for a login link, gets it by e-mail and opens it.
 * The link is valid once, for 30 minutes. Opening it starts a session of 30 days, kept in an
 * HttpOnly cookie. Only hashes of tokens are stored, so a database leak gives no access.
 *
 * The static demo has no server and no cookies: there, every portal page shows the first
 * demo account of its role (see scripts/seed-demo.ts).
 */

export const isDemo = process.env.STATIC_DEMO === "1";

export type Viewer = {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  providerId: number | null;
  companyId: number | null;
};

const COOKIE = "upwise_session";
const LINK_MINUTES = 30;
const SESSION_DAYS = 30;

/** Portal start page per role. */
export const portalPath: Record<UserRole, string> = { admin: "admin", provider: "provider", company: "account" };

const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const inMinutes = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

const viewerColumns = {
  id: s.users.id,
  email: s.users.email,
  name: s.users.name,
  role: s.users.role,
  providerId: s.users.providerId,
  companyId: s.users.companyId,
};

/** The logged-in user, or null. Never call this in the static demo. */
export async function getViewer(): Promise<Viewer | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [v] = await db
    .select(viewerColumns)
    .from(s.userSessions)
    .innerJoin(s.users, eq(s.userSessions.userId, s.users.id))
    .where(and(eq(s.userSessions.tokenHash, hash(token)), gt(s.userSessions.expiresAt, new Date().toISOString())));
  return v ?? null;
}

/** The first demo account with this role, for the static demo. */
async function demoViewer(role: UserRole): Promise<Viewer> {
  const [v] = await db.select(viewerColumns).from(s.users).where(eq(s.users.role, role)).orderBy(asc(s.users.id)).limit(1);
  if (!v) throw new Error(`No ${role} account in the database. Run npm run db:setup.`);
  return v;
}

/**
 * Every portal page and action calls this. Without a session it sends the visitor to the login
 * page; with the wrong role it sends them to their own portal.
 */
export async function requireViewer(lang: Locale, role: UserRole): Promise<Viewer> {
  if (isDemo) return demoViewer(role);
  const v = await getViewer();
  if (!v) redirect(`/${lang}/login`);
  if (v.role !== role) redirect(`/${lang}/${portalPath[v.role]}`);
  return v;
}

/** Like requireViewer, for server actions: returns null instead of redirecting. */
export async function viewerWithRole(role: UserRole): Promise<Viewer | null> {
  const v = await getViewer();
  return v?.role === role ? v : null;
}

/** Creates a one-time login token for a user and returns it. */
export async function createLoginToken(userId: number) {
  const token = randomBytes(24).toString("base64url");
  await db.insert(s.loginTokens).values({ tokenHash: hash(token), userId, expiresAt: inMinutes(LINK_MINUTES) });
  return token;
}

/**
 * Uses a login token: marks it used, starts a session and sets the cookie.
 * Only call this from a server action.
 */
export async function redeemLoginToken(token: string): Promise<Viewer | null> {
  const now = new Date().toISOString();
  const [row] = await db
    .update(s.loginTokens)
    .set({ usedAt: now })
    .where(and(eq(s.loginTokens.tokenHash, hash(token)), isNull(s.loginTokens.usedAt), gt(s.loginTokens.expiresAt, now)))
    .returning({ userId: s.loginTokens.userId });
  if (!row) return null;
  const session = randomBytes(32).toString("base64url");
  const expiresAt = inMinutes(SESSION_DAYS * 24 * 60);
  await db.insert(s.userSessions).values({ tokenHash: hash(session), userId: row.userId, expiresAt });
  await db.update(s.users).set({ lastLoginAt: now }).where(eq(s.users.id, row.userId));
  (await cookies()).set(COOKIE, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
  const [v] = await db.select(viewerColumns).from(s.users).where(eq(s.users.id, row.userId));
  return v ?? null;
}

/** Ends the current session. Only call this from a server action. */
export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(s.userSessions).where(eq(s.userSessions.tokenHash, hash(token)));
  jar.delete(COOKIE);
}

/**
 * Whether the login link may be shown on screen instead of only by e-mail: in test mode
 * (no mail service) during development, or when LOGIN_LINK_ON_SCREEN=1 for a closed test.
 */
export const showLoginLinkOnScreen = () =>
  process.env.LOGIN_LINK_ON_SCREEN === "1" || (!process.env.RESEND_API_KEY && process.env.NODE_ENV !== "production");
