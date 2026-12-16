export default defineEventHandler(async (event) => {
  const { user } = await requireAuth(event);
  const body = await readBody<{ name?: unknown }>(event).catch(() => null);
  const name =
    typeof body?.name === "string" ? body.name.trim().slice(0, 48) : "";
  if (!name)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "给令牌起一个名字。") });

  const { token, record } = createApiToken(name, user.id);
  await mutateDatabase((db) => {
    db.tokens.push(record);
  });

  setResponseStatus(event, 201);
  return {
    token,
    record: {
      id: record.id,
      name: record.name,
      prefix: record.prefix,
      createdAt: record.createdAt,
      lastUsedAt: record.lastUsedAt,
    },
  };
});
