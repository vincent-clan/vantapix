import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import type { H3Event } from "h3";
import type { TokenRecord, UserRecord } from "../../shared/types";
import { mutateDatabase, readDatabase } from "./db";
import { verifyPassword } from "./password";
import { requestProtocol } from "./url";

const SESSION_COOKIE = "vantapix_session";
const SESSION_TTL = 60 * 60 * 24 * 7;
const config = useRuntimeConfig();

interface SessionPayload {
  sub: string;
  iat: number;
  exp: number;
}

function secret(): string {
  return (
    process.env.VANTAPIX_SESSION_SECRET ||
    config.sessionSecret ||
    "dev-only-change-this-secret"
  );
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function defaultAdminPassword(): string {
  return String(
    process.env.VANTAPIX_ADMIN_PASSWORD ||
      config.adminPassword ||
      "vantapix-demo",
  );
}

export async function usingDefaultPassword(
  user: UserRecord | null,
): Promise<boolean> {
  if (!user) return false;
  return verifyPassword(defaultAdminPassword(), user.passwordHash);
}

export function hashToken(token: string): string {
  const pepper = process.env.VANTAPIX_API_TOKEN_PEPPER || config.apiTokenPepper;
  return createHash("sha256").update(`${pepper}${token}`).digest("hex");
}

export function tokenPrefix(token: string): string {
  return token.slice(0, 12);
}

export function readSession(event: H3Event): SessionPayload | null {
  const raw = getCookie(event, SESSION_COOKIE);
  if (!raw) return null;
  const [encoded, signature] = raw.split(".");
  if (!encoded || !signature || !safeEqual(sign(encoded), signature))
    return null;
  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as SessionPayload;
    if (
      !payload.sub ||
      !payload.exp ||
      payload.exp < Math.floor(Date.now() / 1000)
    )
      return null;
    return payload;
  } catch {
    return null;
  }
}

export function writeSession(event: H3Event, userId: string): void {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: userId,
    iat: now,
    exp: now + SESSION_TTL,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  setCookie(event, SESSION_COOKIE, `${encoded}.${sign(encoded)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: requestProtocol(event) === "https",
    path: "/",
    maxAge: SESSION_TTL,
  });
}

export function clearAuthSession(event: H3Event): void {
  deleteCookie(event, SESSION_COOKIE, { path: "/" });
}

export function bearer(event: H3Event): string | null {
  const header = getHeader(event, "authorization");
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match?.[1]?.trim() || null;
}

export async function getSessionUser(
  event: H3Event,
): Promise<UserRecord | null> {
  const session = readSession(event);
  if (!session) return null;
  const db = await readDatabase();
  const user = db.users.find((item) => item.id === session.sub);
  return user && user.active ? user : null;
}

export interface AuthContext {
  kind: "session" | "token";
  user: UserRecord;
  tokenId?: string;
}

export async function authenticate(
  event: H3Event,
): Promise<AuthContext | null> {
  const session = readSession(event);
  if (session) {
    const db = await readDatabase();
    const user = db.users.find((item) => item.id === session.sub);
    if (user?.active) return { kind: "session", user };
  }

  const raw = bearer(event);
  if (!raw) return null;
  const hash = hashToken(raw);
  const db = await readDatabase();
  const token = db.tokens.find((item) => item.hash === hash);
  if (!token) return null;
  const user = db.users.find((item) => item.id === token.userId);
  if (!user?.active) return null;
  if (!token.lastUsedAt || Date.now() - Date.parse(token.lastUsedAt) > 60_000) {
    await mutateDatabase((current) => {
      const found = current.tokens.find((item) => item.id === token.id);
      if (found) found.lastUsedAt = new Date().toISOString();
    });
  }
  return { kind: "token", user, tokenId: token.id };
}

export async function requireAuth(event: H3Event): Promise<AuthContext> {
  const auth = await authenticate(event);
  if (!auth) {
    throw createError({
      statusCode: 401,
      statusMessage: eventT(event, "Sign in or send a Bearer token."),
    });
  }
  return auth;
}

export async function requireAdmin(event: H3Event): Promise<AuthContext> {
  const auth = await requireAuth(event);
  if (auth.user.role !== "admin") {
    throw createError({
      statusCode: 403,
      statusMessage: eventT(event, "Only an administrator can do this."),
    });
  }
  return auth;
}

const attempts = new Map<string, { count: number; resetAt: number }>();

export function loginAllowed(ip: string): boolean {
  const entry = attempts.get(ip);
  if (!entry) return true;
  if (entry.resetAt < Date.now()) {
    attempts.delete(ip);
    return true;
  }
  return entry.count < 8;
}

export function recordLoginFailure(ip: string): void {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || entry.resetAt < now) {
    attempts.set(ip, { count: 1, resetAt: now + 10 * 60_000 });
  } else {
    entry.count += 1;
  }
}

export function clearLoginFailures(ip: string): void {
  attempts.delete(ip);
}

export function createApiToken(
  name: string,
  userId: string,
): { token: string; record: TokenRecord } {
  const token = `vtp_${randomBytes(24).toString("base64url")}`;
  const record: TokenRecord = {
    id: randomBytes(9).toString("base64url"),
    userId,
    name,
    prefix: tokenPrefix(token),
    hash: hashToken(token),
    createdAt: new Date().toISOString(),
    lastUsedAt: null,
  };
  return { token, record };
}
