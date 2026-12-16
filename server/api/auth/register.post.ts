import { randomBytes } from "node:crypto";
import type { UserRecord } from "../../../shared/types";
import {
  loginAllowed,
  recordLoginFailure,
  writeSession,
} from "../../utils/auth";
import { hashPassword } from "../../utils/password";
import { clientIp } from "../../utils/url";

export default defineEventHandler(async (event) => {
  const ip = clientIp(event);
  const throttleKey = `register:${ip}`;
  if (!loginAllowed(throttleKey)) {
    throw createError({
      statusCode: 429,
      statusMessage: eventT(event, "尝试次数过多，十分钟后再试。"),
    });
  }
  recordLoginFailure(throttleKey);

  const existing = await readDatabase();
  if (!existing.settings.registrationEnabled) {
    throw createError({
      statusCode: 403,
      statusMessage: eventT(event, "站点未开放公开注册。"),
    });
  }

  const body = await readBody<Record<string, unknown>>(event).catch(() => null);
  const username =
    typeof body?.username === "string"
      ? body.username.trim().toLowerCase()
      : "";
  const displayName =
    typeof body?.displayName === "string"
      ? body.displayName.trim().slice(0, 48)
      : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(username)) {
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "用户名需为 3–32 位小写字母、数字、下划线、点或短横线。"),
    });
  }
  if (password.length < 8) {
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "密码至少 8 个字符。"),
    });
  }
  if (password.length > 200) {
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "密码太长。"),
    });
  }

  const passwordHash = await hashPassword(password);
  const created = await mutateDatabase((db) => {
    if (!db.settings.registrationEnabled) {
      throw createError({
        statusCode: 403,
        statusMessage: eventT(event, "站点未开放公开注册。"),
      });
    }
    if (db.users.some((user) => user.username === username)) {
      throw createError({
        statusCode: 409,
        statusMessage: eventT(event, "用户名已经存在。"),
      });
    }
    const user: UserRecord = {
      id: randomBytes(9).toString("base64url"),
      username,
      displayName: displayName || username,
      avatar: null,
      passwordHash,
      role: "user",
      active: true,
      quotaBytes: null,
      storageId: null,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    };
    db.users.push(user);
    return user;
  });

  writeSession(event, created.id);
  setResponseStatus(event, 201);
  return { ok: true, userId: created.id };
});
