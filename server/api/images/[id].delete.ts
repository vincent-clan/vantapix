import { canManage } from "../../utils/access";
import { removeImageFiles } from "../../utils/storage";

export default defineEventHandler(async (event) => {
  const { user } = await requireAuth(event);
  const id = getRouterParam(event, "id");
  if (!id)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "缺少图片 id。") });

  const db = await readDatabase();
  const image = db.images.find((item) => item.id === id);
  if (!image)
    throw createError({ statusCode: 404, statusMessage: eventT(event, "图片不存在。") });
  if (!canManage(user, image.userId))
    throw createError({
      statusCode: 403,
      statusMessage: eventT(event, "不能操作其他用户的图片。"),
    });

  await removeImageFiles(
    image,
    db.strategies.find((strategy) => strategy.id === image.storageId),
  );
  await mutateDatabase((current) => {
    const index = current.images.findIndex((item) => item.id === id);
    if (index >= 0) current.images.splice(index, 1);
  });
  return { ok: true, id };
});
