export default defineEventHandler(async (event) => {
  const auth = await requireAuth(event);
  if (auth.kind !== "session") {
    throw createError({
      statusCode: 403,
      statusMessage: eventT(event, "修改资料需要网页登录。"),
    });
  }
  const body = await readBody<Record<string, unknown>>(event).catch(() => null);
  if (!body) {
    throw createError({ statusCode: 400, statusMessage: eventT(event, "Send a JSON object.") });
  }
  const username =
    typeof body.username === "string"
      ? body.username.trim().toLowerCase()
      : undefined;
  const displayName =
    typeof body.displayName === "string"
      ? body.displayName.trim().slice(0, 48)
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
  if (username === undefined && displayName === undefined) {
    throw createError({ statusCode: 400, statusMessage: eventT(event, "没有需要保存的修改。") });
  }

  await mutateDatabase((db) => {
    const user = db.users.find((item) => item.id === auth.user.id);
    if (!user)
      throw createError({ statusCode: 404, statusMessage: eventT(event, "用户不存在。") });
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
    if (displayName !== undefined) {
      user.displayName = displayName || user.username;
    } else if (user.displayName === oldUsername && user.username !== oldUsername) {
      user.displayName = user.username;
    }
  });
  return { ok: true };
});
