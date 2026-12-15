import { avatarUrl, removeAvatarFile, saveAvatar } from "../../utils/avatar";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export default defineEventHandler(async (event) => {
  const auth = await requireAuth(event);
  if (auth.kind !== "session") {
    throw createError({
      statusCode: 403,
      statusMessage: eventT(event, "设置头像需要网页登录。"),
    });
  }
  const form = await readUploadForm(event, {
    maxFiles: 1,
    maxFileBytes: MAX_AVATAR_BYTES,
    maxBatchBytes: MAX_AVATAR_BYTES,
  });
  const file = form.files[0]!;
  const filename = await saveAvatar(file.data, eventLocale(event));

  let previous: string | null = null;
  try {
    await mutateDatabase((db) => {
      const user = db.users.find((item) => item.id === auth.user.id);
      if (!user)
        throw createError({ statusCode: 404, statusMessage: eventT(event, "用户不存在。") });
      previous = user.avatar;
      user.avatar = filename;
    });
  } catch (error) {
    await removeAvatarFile(filename);
    throw error;
  }
  if (previous && previous !== filename) await removeAvatarFile(previous);
  return { avatarUrl: avatarUrl(filename) };
});
