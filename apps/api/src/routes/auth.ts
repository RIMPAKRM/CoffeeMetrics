import {
  type AuthUser,
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from "@app/shared";
import { sql } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { db } from "../db";
import {
  clearSessionCookie,
  createSession,
  currentUser,
  deleteSession,
  getUserByEmail,
  getUserById,
  hashPassword,
  sessionTokenFrom,
  setSessionCookie,
  userToJson,
  verifyPassword,
} from "../lib/auth";

function badRequest(c: Context, msg: string) {
  return c.json({ error: { message: msg, code: "BAD_INPUT" } }, 400);
}

function unauthorized(c: Context) {
  return c.json(
    { error: { message: "Требуется авторизация", code: "UNAUTHORIZED" } },
    401,
  );
}

export const authRoutes = new Hono()

  .post("/register", async (c) => {
    const parsed = registerSchema.safeParse(
      await c.req.json().catch(() => ({})),
    );
    if (!parsed.success)
      return badRequest(
        c,
        parsed.error.issues[0]?.message ?? "Некорректные данные",
      );
    const { email, name, password } = parsed.data;

    if (getUserByEmail(email))
      return c.json(
        {
          error: { message: "Email уже зарегистрирован", code: "EMAIL_TAKEN" },
        },
        409,
      );

    const result = db.run(
      sql`INSERT INTO users (email, name, password_hash, created_at)
          VALUES (${email}, ${name}, ${hashPassword(password)}, ${Date.now()})`,
    );
    const user = getUserById(Number(result.lastInsertRowid));
    if (!user) throw new Error("user insert failed");

    const { token, expiresAt } = createSession(user.id);
    setSessionCookie(c, token, expiresAt);
    return c.json({ data: userToJson(user) satisfies AuthUser }, 201);
  })

  .post("/login", async (c) => {
    const parsed = loginSchema.safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success)
      return badRequest(
        c,
        parsed.error.issues[0]?.message ?? "Некорректные данные",
      );
    const { email, password } = parsed.data;

    const user = getUserByEmail(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return c.json(
        {
          error: {
            message: "Неверный email или пароль",
            code: "BAD_CREDENTIALS",
          },
        },
        401,
      );
    }

    const { token, expiresAt } = createSession(user.id);
    setSessionCookie(c, token, expiresAt);
    return c.json({ data: userToJson(user) satisfies AuthUser });
  })

  .post("/logout", (c) => {
    const token = sessionTokenFrom(c);
    if (token) deleteSession(token);
    clearSessionCookie(c);
    return c.json({ data: { ok: true } });
  })

  .get("/me", (c) => {
    const user = currentUser(c);
    if (!user) return unauthorized(c);
    return c.json({ data: user });
  })

  .patch("/me", async (c) => {
    const user = currentUser(c);
    if (!user) return unauthorized(c);

    const parsed = updateProfileSchema.safeParse(
      await c.req.json().catch(() => ({})),
    );
    if (!parsed.success)
      return badRequest(
        c,
        parsed.error.issues[0]?.message ?? "Некорректные данные",
      );
    const { name, favoriteLocationId } = parsed.data;

    if (favoriteLocationId != null) {
      const loc = db.get<{ id: number }>(
        sql`SELECT id FROM locations WHERE id = ${favoriteLocationId}`,
      );
      if (!loc) return badRequest(c, "Точка не найдена");
    }

    db.run(sql`
      UPDATE users SET
        name = COALESCE(${name ?? null}, name),
        favorite_location_id = ${favoriteLocationId === undefined ? sql`favorite_location_id` : favoriteLocationId}
      WHERE id = ${user.id}
    `);
    const updated = getUserById(user.id);
    if (!updated) throw new Error("user missing after update");
    return c.json({ data: userToJson(updated) satisfies AuthUser });
  })

  .post("/password", async (c) => {
    const user = currentUser(c);
    if (!user) return unauthorized(c);

    const parsed = changePasswordSchema.safeParse(
      await c.req.json().catch(() => ({})),
    );
    if (!parsed.success)
      return badRequest(
        c,
        parsed.error.issues[0]?.message ?? "Некорректные данные",
      );
    const { currentPassword, newPassword } = parsed.data;

    const row = getUserById(user.id);
    if (!row || !verifyPassword(currentPassword, row.password_hash)) {
      return c.json(
        {
          error: {
            message: "Неверный текущий пароль",
            code: "BAD_CREDENTIALS",
          },
        },
        400,
      );
    }
    db.run(
      sql`UPDATE users SET password_hash = ${hashPassword(newPassword)} WHERE id = ${user.id}`,
    );
    return c.json({ data: { ok: true } });
  });
