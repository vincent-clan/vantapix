import type { ImageView } from "../../../shared/types";
import { canManage } from "../../utils/access";
import { publicImage } from "../../utils/storage";
import { requestOrigin } from "../../utils/url";

export default defineEventHandler(async (event) => {
  const { user } = await requireAuth(event);
  const id = getRouterParam(event, "id");
  if (!id)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "缺少图片 id。") });
  const body = await readBody<{ name?: unknown; albumId?: unknown }>(
    event,
  ).catch(() => null);
  if (!body)
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "Send a JSON object."),
    });

  const name =
    typeof body.name === "string" ? body.name.trim().slice(0, 120) : null;
  const hasAlbum = Object.prototype.hasOwnProperty.call(body, "albumId");
  const albumId = hasAlbum
    ? typeof body.albumId === "string" && body.albumId !== "none"
      ? body.albumId
      : null
    : undefined;
  if (name !== null && name.length === 0)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "文件名不能为空。") });

  const db = await readDatabase();
  const image = db.images.find((item) => item.id === id);
  if (!image)
    throw createError({ statusCode: 404, statusMessage: eventT(event, "图片不存在。") });
  if (!canManage(user, image.userId))
    throw createError({
      statusCode: 403,
      statusMessage: eventT(event, "不能操作其他用户的图片。"),
    });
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

  const updated = await mutateDatabase((current) => {
    const found = current.images.find((item) => item.id === id);
    if (!found) return null;
    if (name !== null) found.name = name;
    if (albumId !== undefined) found.albumId = albumId;
    return found;
  });
  if (!updated)
    throw createError({ statusCode: 404, statusMessage: eventT(event, "图片不存在。") });
  const strategy = db.strategies.find((item) => item.id === updated.storageId);
  const view: ImageView = {
    ...publicImage(
      updated,
      strategy,
      requestOrigin(event),
      db.settings.siteUrl,
    ),
    ownerName:
      db.users.find((item) => item.id === updated.userId)?.displayName ||
      "unknown",
    storageName: strategy?.name || "Local disk",
  };
  return view;
});
