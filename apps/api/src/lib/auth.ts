import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { AuthUser } from "@app/shared";
import { sql } from "drizzle-orm";
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { db } from "../db";
import { env } from "../env";

export const SESSION_COOKIE = "cm_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

// ---------- password hashing (scrypt, no external deps) ----------

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return (
    candidate.length === expected.length && timingSafeEqual(candidate, expected)
  );
}

// ---------- sessions ----------

interface UserRow {
  id: number;
  email: string;
  name: string;
  favorite_location_id: number | null;
  created_at: number;
}

function toAuthUser(r: UserRow): AuthUser {
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    favoriteLocationId: r.favorite_location_id,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export function createSession(userId: number): {
  token: string;
  expiresAt: Date;
} {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  const expiresAt = new Date(now + SESSION_TTL_MS);
  // Drop expired sessions opportunistically
  db.run(sql`DELETE FROM sessions WHERE expires_at < ${now}`);
  db.run(
    sql`INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (${token}, ${userId}, ${now}, ${expiresAt.getTime()})`,
  );
  return { token, expiresAt };
}

export function deleteSession(token: string): void {
  db.run(sql`DELETE FROM sessions WHERE token = ${token}`);
}

export function userBySessionToken(token: string): AuthUser | null {
  const row = db.get<UserRow & { exp: number }>(sql`
    SELECT u.id, u.email, u.name, u.favorite_location_id, u.created_at,
           s.expires_at AS exp
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ${token}
  `);
  if (!row) return null;
  if (row.exp < Date.now()) {
    deleteSession(token);
    return null;
  }
  return toAuthUser(row);
}

export function userToJson(row: UserRow): AuthUser {
  return toAuthUser(row);
}

export function getUserByEmail(email: string) {
  return db.get<UserRow & { password_hash: string }>(sql`
    SELECT id, email, name, password_hash, favorite_location_id, created_at
    FROM users WHERE email = ${email}
  `);
}

export function getUserById(id: number) {
  return db.get<UserRow & { password_hash: string }>(sql`
    SELECT id, email, name, password_hash, favorite_location_id, created_at
    FROM users WHERE id = ${id}
  `);
}

// ---------- cookie helpers ----------

export function setSessionCookie(c: Context, token: string, expiresAt: Date) {
  setCookie(c, SESSION_COOKIE, token, {
    path: "/",
    httpOnly: true,
    sameSite: "Lax",
    secure: env.NODE_ENV === "production",
    expires: expiresAt,
  });
}

export function clearSessionCookie(c: Context) {
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
}

export function sessionTokenFrom(c: Context): string | undefined {
  return getCookie(c, SESSION_COOKIE);
}

export function currentUser(c: Context): AuthUser | null {
  const token = sessionTokenFrom(c);
  return token ? userBySessionToken(token) : null;
}
