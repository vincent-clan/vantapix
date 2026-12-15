export default defineEventHandler(async (event) => {
  const { user } = await requireAuth(event);
  const id = getRouterParam(event, "id");
  if (!id)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "缺少相册 id。") });

  const db = await readDatabase();
  const album = db.albums.find((item) => item.id === id);
  if (!album)
    throw createError({ statusCode: 404, statusMessage: eventT(event, "相册不存在。") });
  if (user.role !== "admin" && album.userId !== user.id)
    throw createError({
      statusCode: 403,
      statusMessage: eventT(event, "相册不属于当前用户。"),
    });

  const result = await mutateDatabase((database) => {
    const index = database.albums.findIndex((item) => item.id === id);
    if (index < 0) return null;
    database.albums.splice(index, 1);
    let moved = 0;
    for (const image of database.images) {
      if (image.albumId === id) {
        image.albumId = null;
        moved += 1;
      }
    }
    return { moved };
  });

  if (!result)
    throw createError({ statusCode: 404, statusMessage: eventT(event, "相册不存在。") });
  return { ok: true, moved: result.moved };
});
