export default defineEventHandler(async (event) => {
  const { user } = await requireAuth(event);
  const id = getRouterParam(event, "id");
  const body = await readBody<{ name?: unknown }>(event).catch(() => null);
  const name =
    typeof body?.name === "string" ? body.name.trim().slice(0, 48) : "";
  if (!id)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "缺少相册 id。") });
  if (!name)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "相册需要一个名字。") });

  const db = await readDatabase();
  const current = db.albums.find((item) => item.id === id);
  if (!current)
    throw createError({ statusCode: 404, statusMessage: eventT(event, "相册不存在。") });
  if (user.role !== "admin" && current.userId !== user.id)
    throw createError({
      statusCode: 403,
      statusMessage: eventT(event, "相册不属于当前用户。"),
    });

  const album = await mutateDatabase((database) => {
    const found = database.albums.find((item) => item.id === id);
    if (!found) return null;
    if (
      database.albums.some(
        (item) =>
          item.id !== id &&
          item.userId === found.userId &&
          item.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      throw createError({
        statusCode: 409,
        statusMessage: eventT(event, "同名相册已经存在。"),
      });
    }
    found.name = name;
    return found;
  });
  if (!album)
    throw createError({ statusCode: 404, statusMessage: eventT(event, "相册不存在。") });
  return album;
});
