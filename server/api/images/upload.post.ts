import type { SavedImage } from "../../utils/storage";
import { publicImage, saveImage } from "../../utils/storage";
import { usedBytes } from "../../utils/access";
import { requestOrigin } from "../../utils/url";

export default defineEventHandler(async (event) => {
  const { user } = await requireAuth(event);
  const db = await readDatabase();
  const settings = db.settings;
  const form = await readUploadForm(event, {
    maxFiles: settings.maxFilesPerUpload,
    maxFileBytes: settings.maxFileBytes,
    maxBatchBytes: settings.maxBatchBytes,
  });

  const requestedAlbum =
    typeof form.fields.albumId === "string" ? form.fields.albumId.trim() : "";
  const albumId =
    requestedAlbum && requestedAlbum !== "none" ? requestedAlbum : null;
  if (albumId) {
    const album = db.albums.find((item) => item.id === albumId);
    if (!album)
      throw createError({ statusCode: 400, statusMessage: eventT(event, "相册不存在。") });
    if (user.role !== "admin" && album.userId !== user.id) {
      throw createError({
        statusCode: 403,
        statusMessage: eventT(event, "这个相册不属于当前用户。"),
      });
    }
  }

  const strategy =
    db.strategies.find(
      (item) => item.id === (user.storageId || settings.storageId),
    ) ||
    db.strategies.find((item) => item.id === settings.storageId) ||
    db.strategies[0];
  if (!strategy)
    throw createError({
      statusCode: 500,
      statusMessage: eventT(event, "没有可用的存储策略。"),
    });

  const incomingBytes = form.files.reduce(
    (sum, file) => sum + file.data.byteLength,
    0,
  );
  if (user.quotaBytes !== null) {
    const currentBytes = usedBytes(
      db.images.filter((image) => image.userId === user.id),
    );
    if (currentBytes + incomingBytes > user.quotaBytes) {
      throw createError({
        statusCode: 413,
        statusMessage: eventT(
          event,
          "存储配额不足：已用 {used} MB，上限 {limit} MB。",
          {
            used: (currentBytes / 1024 / 1024).toFixed(1),
            limit: (user.quotaBytes / 1024 / 1024).toFixed(1),
          },
        ),
      });
    }
  }

  const saved: SavedImage[] = [];
  const errors: string[] = [];
  for (const file of form.files) {
    try {
      saved.push(
        await saveImage(file, {
          albumId,
          userId: user.id,
          strategy,
          settings,
          locale: eventLocale(event),
        }),
      );
    } catch (error: unknown) {
      errors.push(
        error instanceof Error
          ? error.message
          : eventT(event, "{file}: 上传失败。", { file: file.filename }),
      );
    }
  }

  if (saved.length === 0) {
    throw createError({
      statusCode: 415,
      statusMessage: errors[0] || eventT(event, "没有图片被保存。"),
      data: { errors },
    });
  }

  await mutateDatabase((current) => {
    for (const item of saved) current.images.push(item.record);
  });

  setResponseStatus(event, 201);
  const origin = requestOrigin(event);
  return {
    data: saved.map((item) => ({
      ...publicImage(item.record, strategy, origin, settings.siteUrl),
      ownerName: user.displayName || user.username,
      storageName: strategy.name,
      warnings: item.warnings,
    })),
    errors,
  };
});
