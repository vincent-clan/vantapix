import { readDatabase, mutateDatabase } from "../../utils/db";
import {
  clearLoginFailures,
  loginAllowed,
  recordLoginFailure,
  writeSession,
} from "../../utils/auth";
import { verifyPassword } from "../../utils/password";
import { clientIp } from "../../utils/url";

export default defineEventHandler(async (event) => {
  const ip = clientIp(event);
  if (!loginAllowed(ip)) {
    throw createError({
      statusCode: 429,
      statusMessage: eventT(event, "尝试次数过多，十分钟后再试。"),
    });
  }

  const body = await readBody<{ username?: unknown; password?: unknown }>(
    event,
  ).catch(() => null);
  const username =
    typeof body?.username === "string"
      ? body.username.trim().toLowerCase()
      : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const db = await readDatabase();
  const user = db.users.find((item) => item.username === username);
  const valid = Boolean(
    user &&
    user.active &&
    password &&
    (await verifyPassword(password, user.passwordHash)),
  );
  if (!valid || !user) {
    recordLoginFailure(ip);
    throw createError({ statusCode: 401, statusMessage: eventT(event, "账号或密码不正确。") });
  }

  clearLoginFailures(ip);
  await mutateDatabase((current) => {
    const found = current.users.find((item) => item.id === user.id);
    if (found) found.lastLoginAt = new Date().toISOString();
  });
  writeSession(event, user.id);
  return { ok: true, userId: user.id };
});
