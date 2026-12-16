import { canManage } from "../../utils/access";

export default defineEventHandler(async (event) => {
  const { user } = await requireAuth(event);
  const body = await readBody<{ ids?: unknown; albumId?: unknown }>(
    event,
  ).catch(() => null);
  const ids = Array.isArray(body?.ids)
    ? body.ids.filter((id): id is string => typeof id === "string")
    : [];
  if (ids.length === 0)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "至少选择一张图片。") });
  const albumId =
    typeof body?.albumId === "string" && body.albumId !== "none"
      ? body.albumId
      : null;
  const wanted = new Set(ids);

  const moved = await mutateDatabase((db) => {
    if (albumId) {
      const album = db.albums.find((item) => item.id === albumId);
      if (!album)
        throw createError({ statusCode: 400, statusMessage: eventT(event, "相册不存在。") });
      if (user.role !== "admin" && album.userId !== user.id)
        throw createError({
          statusCode: 403,
          statusMessage: eventT(event, "相册不属于当前用户。"),
        });
    }
    let count = 0;
    for (const image of db.images) {
      if (wanted.has(image.id) && canManage(user, image.userId)) {
        image.albumId = albumId;
        count += 1;
      }
    }
    return count;
  });
  return { ok: true, moved };
});
