import type { UserRole, UserView } from "../../../shared/types";
import { userView } from "../../utils/access";
import { hashPassword } from "../../utils/password";

export default defineEventHandler(async (event): Promise<UserView> => {
  await requireAdmin(event);
  const id = getRouterParam(event, "id");
  if (!id)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "缺少用户 id。") });
  const body = await readBody<Record<string, unknown>>(event).catch(() => null);
  if (!body)
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "Send a JSON object."),
    });

  const password = typeof body.password === "string" ? body.password : "";
  if (password && password.length < 8)
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "密码至少 8 个字符。"),
    });
  if (password.length > 200)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "密码太长。") });
  const passwordHash = password ? await hashPassword(password) : null;
  const role: UserRole | undefined =
    body.role === "admin" || body.role === "user" ? body.role : undefined;
  const active = typeof body.active === "boolean" ? body.active : undefined;
  const storageId =
    body.storageId === null || body.storageId === ""
      ? null
      : typeof body.storageId === "string"
        ? body.storageId
        : undefined;
  const quotaBytes =
    body.quotaBytes === null || body.quotaBytes === ""
      ? null
      : body.quotaBytes === undefined
        ? undefined
        : Math.max(0, Math.floor(Number(body.quotaBytes) || 0));
  const displayName =
    typeof body.displayName === "string"
      ? body.displayName.trim().slice(0, 48)
      : undefined;
  const username =
    typeof body.username === "string"
      ? body.username.trim().toLowerCase()
      : undefined;
  if (
    username !== undefined &&
    !/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(username)
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "用户名需为 3–32 位小写字母、数字、下划线、点或短横线。"),
    });
  }

  if (quotaBytes !== undefined && quotaBytes !== null && quotaBytes < 1) {
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "配额至少 1 字节，留空表示不限。"),
    });
  }

  const updated = await mutateDatabase((db) => {
    const user = db.users.find((item) => item.id === id);
    if (!user) return null;
    if (
      storageId !== undefined &&
      storageId &&
      !db.strategies.some((strategy) => strategy.id === storageId)
    ) {
      throw createError({ statusCode: 400, statusMessage: eventT(event, "存储策略不存在。") });
    }
    if (
      user.role === "admin" &&
      (role === "user" || active === false) &&
      db.users.filter((item) => item.role === "admin" && item.active).length <=
        1
    ) {
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "至少要保留一个启用的管理员。"),
      });
    }
    const oldUsername = user.username;
    if (username !== undefined && username !== user.username) {
      if (
        db.users.some(
          (item) => item.id !== user.id && item.username === username,
        )
      ) {
        throw createError({ statusCode: 409, statusMessage: eventT(event, "用户名已经存在。") });
      }
      user.username = username;
    }
    if (passwordHash) user.passwordHash = passwordHash;
    if (displayName !== undefined) {
      user.displayName = displayName || user.username;
    } else if (
      user.displayName === oldUsername &&
      user.username !== oldUsername
    ) {
      user.displayName = user.username;
    }
    if (role) user.role = role;
    if (active !== undefined) user.active = active;
    if (storageId !== undefined) user.storageId = storageId;
    if (quotaBytes !== undefined) user.quotaBytes = quotaBytes;
    return user;
  });
  if (!updated)
    throw createError({ statusCode: 404, statusMessage: eventT(event, "用户不存在。") });
  const db = await readDatabase();
  return userView(db, updated);
});
