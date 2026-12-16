export default defineEventHandler(async (event) => {
  const { user } = await requireAuth(event);
  const id = getRouterParam(event, "id");
  if (!id)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "缺少令牌 id。") });

  const removed = await mutateDatabase((db) => {
    const index = db.tokens.findIndex(
      (token) =>
        token.id === id && (user.role === "admin" || token.userId === user.id),
    );
    if (index < 0) return false;
    db.tokens.splice(index, 1);
    return true;
  });
  if (!removed)
    throw createError({ statusCode: 404, statusMessage: eventT(event, "令牌不存在。") });
  return { ok: true };
});
