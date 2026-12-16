import { randomBytes } from "node:crypto";
import type { UserRole, UserView } from "../../../shared/types";
import { userView } from "../../utils/access";
import { hashPassword } from "../../utils/password";

export default defineEventHandler(async (event): Promise<UserView> => {
  await requireAdmin(event);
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
  const role: UserRole = body?.role === "admin" ? "admin" : "user";
  const storageId =
    typeof body?.storageId === "string" && body.storageId.trim()
      ? body.storageId
      : null;
  const active = body?.active !== false;
  const quotaBytes =
    body?.quotaBytes === null ||
    body?.quotaBytes === undefined ||
    body?.quotaBytes === ""
      ? null
      : Math.max(0, Math.floor(Number(body.quotaBytes) || 0));

  if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(username)) {
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "用户名需为 3–32 位小写字母、数字、下划线、点或短横线。"),
    });
  }
  if (password.length < 8)
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "密码至少 8 个字符。"),
    });
  if (password.length > 200)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "密码太长。") });
  if (quotaBytes !== null && quotaBytes < 1)
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "配额至少 1 字节，留空表示不限。"),
    });

  const passwordHash = await hashPassword(password);
  const created = await mutateDatabase((db) => {
    if (db.users.some((user) => user.username === username)) {
      throw createError({ statusCode: 409, statusMessage: eventT(event, "用户名已经存在。") });
    }
    if (
      storageId &&
      !db.strategies.some((strategy) => strategy.id === storageId)
    ) {
      throw createError({ statusCode: 400, statusMessage: eventT(event, "存储策略不存在。") });
    }
    const user = {
      id: randomBytes(9).toString("base64url"),
      username,
      displayName: displayName || username,
      avatar: null,
      passwordHash,
      role,
      active,
      quotaBytes,
      storageId,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    };
    db.users.push(user);
    return user;
  });

  setResponseStatus(event, 201);
  const db = await readDatabase();
  return userView(db, created);
});
