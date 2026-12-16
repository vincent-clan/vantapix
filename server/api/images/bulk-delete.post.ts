import type { ImageRecord } from "../../../shared/types";
import { canManage } from "../../utils/access";
import { removeImageFiles } from "../../utils/storage";

export default defineEventHandler(async (event) => {
  const { user } = await requireAuth(event);
  const body = await readBody<{ ids?: unknown }>(event).catch(() => null);
  const ids = Array.isArray(body?.ids)
    ? body.ids.filter((id): id is string => typeof id === "string")
    : [];
  if (ids.length === 0)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "至少选择一张图片。") });
  if (ids.length > 100)
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "一次最多删除 100 张图片。"),
    });

  const db = await readDatabase();
  const wanted = new Set(ids);
  const removed: ImageRecord[] = db.images.filter(
    (image) => wanted.has(image.id) && canManage(user, image.userId),
  );
  await Promise.all(
    removed.map((image) =>
      removeImageFiles(
        image,
        db.strategies.find((strategy) => strategy.id === image.storageId),
      ),
    ),
  );
  await mutateDatabase((current) => {
    const remove = new Set(removed.map((image) => image.id));
    current.images = current.images.filter((image) => !remove.has(image.id));
  });
  return { ok: true, removed: removed.length };
});
