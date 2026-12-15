import { removeAvatarFile } from "../../utils/avatar";

export default defineEventHandler(async (event) => {
  const auth = await requireAuth(event);
  if (auth.kind !== "session") {
    throw createError({
      statusCode: 403,
      statusMessage: eventT(event, "移除头像需要网页登录。"),
    });
  }
  let previous: string | null = null;
  await mutateDatabase((db) => {
    const user = db.users.find((item) => item.id === auth.user.id);
    if (!user)
      throw createError({ statusCode: 404, statusMessage: eventT(event, "用户不存在。") });
    previous = user.avatar;
    user.avatar = null;
  });
  await removeAvatarFile(previous);
  return { avatarUrl: null };
});
