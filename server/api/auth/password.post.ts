import { hashPassword, verifyPassword } from "../../utils/password";

export default defineEventHandler(async (event) => {
  const auth = await requireAuth(event);
  if (auth.kind !== "session") {
    throw createError({
      statusCode: 403,
      statusMessage: eventT(event, "修改密码需要网页登录。"),
    });
  }
  const body = await readBody<{ current?: unknown; next?: unknown }>(
    event,
  ).catch(() => null);
  const current = typeof body?.current === "string" ? body.current : "";
  const next = typeof body?.next === "string" ? body.next : "";
  if (!current)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "输入当前密码。") });
  if (next.length < 8)
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "新密码至少 8 个字符。"),
    });
  if (next.length > 200)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "新密码太长。") });
  if (!(await verifyPassword(current, auth.user.passwordHash))) {
    throw createError({ statusCode: 401, statusMessage: eventT(event, "当前密码不正确。") });
  }
  if (await verifyPassword(next, auth.user.passwordHash)) {
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "新密码不能与当前密码相同。"),
    });
  }

  const passwordHash = await hashPassword(next);
  await mutateDatabase((db) => {
    const user = db.users.find((item) => item.id === auth.user.id);
    if (user) user.passwordHash = passwordHash;
  });
  return { ok: true };
});
