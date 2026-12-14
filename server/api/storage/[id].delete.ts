export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  const id = getRouterParam(event, "id");
  if (!id)
    throw createError({ statusCode: 400, statusMessage: "缺少存储策略 id。" });

  await mutateDatabase((db) => {
    const strategy = db.strategies.find((item) => item.id === id);
    if (!strategy)
      throw createError({ statusCode: 404, statusMessage: "存储策略不存在。" });
    if (db.settings.storageId === id)
      throw createError({
        statusCode: 400,
        statusMessage: "默认存储策略不能删除。",
      });
    if (db.images.some((image) => image.storageId === id))
      throw createError({
        statusCode: 409,
        statusMessage: "策略里还有图片，先删除或迁移。",
      });
    if (db.users.some((user) => user.storageId === id))
      throw createError({
        statusCode: 409,
        statusMessage: "还有用户使用这个策略。",
      });
    db.strategies = db.strategies.filter((item) => item.id !== id);
  });
  return { ok: true };
});
