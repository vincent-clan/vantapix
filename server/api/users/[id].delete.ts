import { removeAvatarFile } from "../../utils/avatar";

export default defineEventHandler(async (event) => {
  const { user: actor } = await requireAdmin(event);
  const id = getRouterParam(event, "id");
  if (!id)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "缺少用户 id。") });
  if (id === actor.id)
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "不能删除当前登录的用户。"),
    });

  const avatar = await mutateDatabase((db) => {
    const user = db.users.find((item) => item.id === id);
    if (!user)
      throw createError({ statusCode: 404, statusMessage: eventT(event, "用户不存在。") });
    if (
      user.role === "admin" &&
      db.users.filter((item) => item.role === "admin" && item.active).length <=
        1
    ) {
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "至少要保留一个启用的管理员。"),
      });
    }
    if (
      db.images.some((image) => image.userId === id) ||
      db.albums.some((album) => album.userId === id) ||
      db.tokens.some((token) => token.userId === id)
    ) {
      throw createError({
        statusCode: 409,
        statusMessage: eventT(event, "这个用户还有图片、相册或令牌，先清理或转移。"),
      });
    }
    const index = db.users.findIndex((item) => item.id === id);
    db.users.splice(index, 1);
    return user.avatar;
  });
  await removeAvatarFile(avatar);
  return { ok: true };
});
