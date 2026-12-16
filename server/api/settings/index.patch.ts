import type { SettingsView } from "../../../shared/types";
import { formatSettings } from "../../utils/access";
import { isNetlifyMode, NETLIFY_SAFE_UPLOAD_BYTES } from "../../utils/runtime-mode";

const FORMATS = ["jpeg", "png", "webp", "gif", "avif"];

export default defineEventHandler(async (event): Promise<SettingsView> => {
  await requireAdmin(event);
  const body = await readBody<Record<string, unknown>>(event).catch(() => null);
  if (!body)
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "Send a JSON object."),
    });

  const updated = await mutateDatabase((db) => {
    if (typeof body.siteName === "string") {
      const value = body.siteName.trim().slice(0, 80);
      if (!value)
        throw createError({
          statusCode: 400,
          statusMessage: eventT(event, "站点名称不能为空。"),
        });
      db.settings.siteName = value;
    }
    if (typeof body.siteUrl === "string") {
      const value = body.siteUrl.trim().slice(0, 300);
      if (value && !/^https?:\/\//i.test(value))
        throw createError({
          statusCode: 400,
          statusMessage: eventT(event, "站点地址必须以 http(s):// 开头。"),
        });
      db.settings.siteUrl = value.replace(/\/+$/, "");
    }
    if (typeof body.description === "string")
      db.settings.description = body.description.slice(0, 500);
    if (typeof body.icp === "string")
      db.settings.icp = body.icp.trim().slice(0, 120);
    if (typeof body.registrationEnabled === "boolean")
      db.settings.registrationEnabled = body.registrationEnabled;
    const netlify = isNetlifyMode();
    const maxFileLimit = netlify
      ? NETLIFY_SAFE_UPLOAD_BYTES
      : 1024 * 1024 * 1024;
    const maxBatchLimit = netlify
      ? NETLIFY_SAFE_UPLOAD_BYTES
      : 5 * 1024 * 1024 * 1024;
    const netlifyLimitNote = netlify
      ? "Netlify Functions 单次请求上限为 6 MB，这里最多允许 5 MB。"
      : "";
    if (body.maxFileBytes !== undefined) {
      const value = Math.floor(Number(body.maxFileBytes));
      if (!Number.isFinite(value) || value < 1024 || value > maxFileLimit)
        throw createError({
          statusCode: 400,
          statusMessage: netlify
            ? netlifyLimitNote
            : "单文件上限需在 1 KB 到 1 GB 之间。",
        });
      db.settings.maxFileBytes = value;
    }
    if (body.maxBatchBytes !== undefined) {
      const value = Math.floor(Number(body.maxBatchBytes));
      if (
        !Number.isFinite(value) ||
        value < db.settings.maxFileBytes ||
        value > maxBatchLimit
      )
        throw createError({
          statusCode: 400,
          statusMessage: netlify
            ? netlifyLimitNote
            : "单次上限必须不小于单文件上限，且不超过 5 GB。",
        });
      db.settings.maxBatchBytes = value;
    }
    if (body.maxFilesPerUpload !== undefined) {
      const value = Math.floor(Number(body.maxFilesPerUpload));
      if (!Number.isFinite(value) || value < 1 || value > 100)
        throw createError({
          statusCode: 400,
          statusMessage: eventT(event, "单次文件数需在 1 到 100 之间。"),
        });
      db.settings.maxFilesPerUpload = value;
    }
    if (body.thumbnailWidth !== undefined) {
      const value = Math.floor(Number(body.thumbnailWidth));
      if (!Number.isFinite(value) || value < 160 || value > 1600)
        throw createError({
          statusCode: 400,
          statusMessage: eventT(event, "缩略图宽度需在 160 到 1600 之间。"),
        });
      db.settings.thumbnailWidth = value;
    }
    if (body.allowedFormats !== undefined) {
      const values = Array.isArray(body.allowedFormats)
        ? body.allowedFormats.filter(
            (item): item is string =>
              typeof item === "string" && FORMATS.includes(item),
          )
        : [];
      if (!values.length)
        throw createError({
          statusCode: 400,
          statusMessage: eventT(event, "至少允许一种图片格式。"),
        });
      db.settings.allowedFormats = [...new Set(values)];
    }
    if (body.storageId !== undefined) {
      const storageId =
        typeof body.storageId === "string" ? body.storageId : "";
      if (!db.strategies.some((strategy) => strategy.id === storageId))
        throw createError({
          statusCode: 400,
          statusMessage: eventT(event, "默认存储策略不存在。"),
        });
      db.settings.storageId = storageId;
    }
    if (db.settings.maxBatchBytes < db.settings.maxFileBytes) {
      db.settings.maxBatchBytes = db.settings.maxFileBytes;
    }
    return formatSettings(db);
  });
  return updated;
});
