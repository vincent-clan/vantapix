import { randomBytes } from "node:crypto";
import { translate, type Locale } from "~~/shared/i18n";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import type { Stats } from "node:fs";
import { join, sep } from "node:path";
import sharp from "sharp";
import type { Metadata } from "sharp";
import type { H3Event } from "h3";
import type {
  ImageRecord,
  SettingsRecord,
  StorageStrategyRecord,
} from "../../shared/types";
import {
  blobImageKey,
  deleteBlobFile,
  readBlobBuffer,
  readBlobSize,
  writeBlobFile,
} from "./blobs";
import { readDatabase, strategyRootPath } from "./db";
import {
  isRemoteStrategy,
  readRemoteFile,
  removeRemoteFiles,
  statRemoteFile,
  writeRemoteFiles,
} from "./remote-storage";
import { isNetlifyMode } from "./runtime-mode";

const ALLOWED: Record<string, true> = {
  jpeg: true,
  png: true,
  webp: true,
  gif: true,
  avif: true,
};
const MAX_INPUT_PIXELS = 100_000_000;
const config = useRuntimeConfig();

const EXTENSIONS: Record<string, string> = {
  jpeg: "jpg",
  png: "png",
  webp: "webp",
  gif: "gif",
  avif: "avif",
};

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

export function mimeFor(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return MIME[ext] || "application/octet-stream";
}

function cleanName(filename: string): string {
  const stripped = filename
    .replace(/\.[^.]+$/, "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
    .trim();
  return (stripped || "image").slice(0, 120);
}

function configuredBase(): string {
  return String(
    process.env.VANTAPIX_PUBLIC_BASE_URL || config.publicBaseUrl || "",
  ).replace(/\/+$/, "");
}

export function publicImage(
  record: ImageRecord,
  strategy: StorageStrategyRecord | undefined,
  requestOrigin?: string,
  siteUrl?: string,
) {
  const strategyBase = strategy?.publicBase?.replace(/\/+$/, "");
  const siteBase = siteUrl?.replace(/\/+$/, "");
  const base =
    strategyBase || siteBase || configuredBase() || requestOrigin || "";
  return {
    ...record,
    url: `${base}/i/${record.filename}`,
    thumbUrl: `${base}/i/${record.thumb}`,
  };
}

export interface SavedImage {
  record: ImageRecord;
  warnings: string[];
}

export interface SaveImageOptions {
  albumId: string | null;
  userId: string;
  strategy: StorageStrategyRecord;
  settings: SettingsRecord;
  locale?: Locale;
}

export async function saveImage(
  file: { filename: string; mime: string; data: Buffer },
  options: SaveImageOptions,
): Promise<SavedImage> {
  const warnings: string[] = [];
  let metadata: Metadata;
  try {
    metadata = await sharp(file.data, {
      limitInputPixels: MAX_INPUT_PIXELS,
      animated: false,
      failOn: "error",
    }).metadata();
  } catch {
    throw createError({
      statusCode: 415,
      statusMessage: translate(
        options.locale ?? "en",
        "{file}: 无法读取这张图片。",
        { file: file.filename },
      ),
    });
  }

  const format = metadata.format;
  if (
    !format ||
    !ALLOWED[format] ||
    !options.settings.allowedFormats.includes(format)
  ) {
    throw createError({
      statusCode: 415,
      statusMessage: translate(
        options.locale ?? "en",
        "{file}: 不支持的图片格式。",
        { file: file.filename },
      ),
    });
  }
  if (!metadata.width || !metadata.height) {
    throw createError({
      statusCode: 415,
      statusMessage: translate(
        options.locale ?? "en",
        "{file}: 图片缺少可读取的尺寸。",
        { file: file.filename },
      ),
    });
  }

  const id = randomBytes(12).toString("base64url");
  const ext = EXTENSIONS[format]!;
  const filename = `${id}.${ext}`;
  const thumb = `${id}-thumb.webp`;

  let thumbBuffer: Buffer;
  try {
    const small = await sharp(file.data, {
      limitInputPixels: MAX_INPUT_PIXELS,
      animated: false,
      failOn: "error",
    })
      .rotate()
      .resize({
        width: options.settings.thumbnailWidth,
        height: options.settings.thumbnailWidth,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 78 })
      .toBuffer({ resolveWithObject: true });
    if (!small.info.width || !small.info.height)
      warnings.push("A thumbnail was written without dimensions.");
    thumbBuffer = small.data;
  } catch (error) {
    throw createError({
      statusCode: 415,
      statusMessage: translate(
        options.locale ?? "en",
        "{file}: 图片无法生成缩略图。",
        { file: file.filename },
      ),
      cause: error,
    });
  }

  if (options.strategy.driver === "netlify" || isNetlifyMode()) {
    const originalKey = blobImageKey(options.strategy.root, filename);
    const thumbKey = blobImageKey(options.strategy.root, thumb);
    try {
      await Promise.all([
        writeBlobFile(originalKey, file.data),
        writeBlobFile(thumbKey, thumbBuffer),
      ]);
    } catch (error) {
      await Promise.all([
        deleteBlobFile(originalKey).catch(() => undefined),
        deleteBlobFile(thumbKey).catch(() => undefined),
      ]);
      throw createError({
        statusCode: 500,
        statusMessage: translate(
          options.locale ?? "en",
          "{file}: 写入 Netlify Blobs 失败。",
          { file: file.filename },
        ),
        cause: error,
      });
    }
  } else if (isRemoteStrategy(options.strategy)) {
    try {
      await writeRemoteFiles(options.strategy, [
        { name: filename, data: file.data },
        { name: thumb, data: thumbBuffer },
      ]);
    } catch (error) {
      await removeRemoteFiles(options.strategy, [filename, thumb]).catch(
        () => undefined,
      );
      throw createError({
        statusCode: 500,
        statusMessage: translate(
          options.locale ?? "en",
          "{file}: 写入 {driver} 存储失败。",
          {
            file: file.filename,
            driver: options.strategy.driver.toUpperCase(),
          },
        ),
        cause: error,
      });
    }
  } else {
    const root = strategyRootPath(options.strategy);
    await mkdir(root, { recursive: true });
    const originalPath = join(root, filename);
    const thumbPath = join(root, thumb);
    try {
      await writeFile(originalPath, file.data);
      await writeFile(thumbPath, thumbBuffer);
    } catch (error) {
      await Promise.all([
        rm(originalPath, { force: true }),
        rm(thumbPath, { force: true }),
      ]);
      throw createError({
        statusCode: 500,
        statusMessage: translate(
          options.locale ?? "en",
          "{file}: 保存图片失败。",
          { file: file.filename },
        ),
        cause: error,
      });
    }
  }

  const record: ImageRecord = {
    id,
    userId: options.userId,
    storageId: options.strategy.id,
    name: cleanName(file.filename),
    filename,
    thumb,
    mime: MIME[ext]!,
    size: file.data.byteLength,
    width: metadata.width,
    height: metadata.height,
    albumId: options.albumId,
    createdAt: new Date().toISOString(),
  };

  return { record, warnings };
}

export async function removeImageFiles(
  record: ImageRecord,
  strategy: StorageStrategyRecord | undefined,
): Promise<void> {
  if (!strategy) return;
  if (strategy.driver === "netlify" || isNetlifyMode()) {
    await Promise.all([
      deleteBlobFile(blobImageKey(strategy.root, record.filename)),
      deleteBlobFile(blobImageKey(strategy.root, record.thumb)),
    ]);
    return;
  }
  if (isRemoteStrategy(strategy)) {
    await removeRemoteFiles(strategy, [record.filename, record.thumb]);
    return;
  }
  const root = strategyRootPath(strategy);
  await Promise.all([
    rm(join(root, record.filename), { force: true }),
    rm(join(root, record.thumb), { force: true }),
  ]);
}

export interface ImageFile {
  name: string;
  size: number;
  path?: string;
  data?: Buffer;
}

export async function resolveImageFile(
  event: H3Event,
  options: { withBody?: boolean } = {},
): Promise<ImageFile> {
  const withBody = options.withBody !== false;
  const name = getRouterParam(event, "file");
  if (
    !name ||
    !/^[A-Za-z0-9_-]{8,100}(-thumb)?\.(jpg|jpeg|png|webp|gif|avif)$/.test(name)
  ) {
    throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "图片不存在。"),
    });
  }

  const db = await readDatabase();
  const record = db.images.find(
    (image) => image.filename === name || image.thumb === name,
  );
  if (!record)
    throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "图片不存在。"),
    });
  const strategy =
    db.strategies.find((item) => item.id === record.storageId) ||
    db.strategies.find((item) => item.id === db.settings.storageId) ||
    db.strategies[0];
  if (!strategy)
    throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "图片不存在。"),
    });

  if (strategy.driver === "netlify" || isNetlifyMode()) {
    const key = blobImageKey(strategy.root, name);
    if (!withBody) {
      const size = await readBlobSize(key);
      if (size === null)
        throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "图片不存在。"),
    });
      return { name, size };
    }
    const data = await readBlobBuffer(key);
    if (!data)
      throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "图片不存在。"),
    });
    return { name, size: data.byteLength, data };
  }

  if (isRemoteStrategy(strategy)) {
    if (!withBody) {
      let size: number | null;
      try {
        size = await statRemoteFile(strategy, name);
      } catch (error) {
        throw createError({
          statusCode: 502,
          statusMessage: eventT(event, "读取远端存储失败。"),
          cause: error,
        });
      }
      if (size === null)
        throw createError({
          statusCode: 404,
          statusMessage: eventT(event, "图片不存在。"),
        });
      return { name, size };
    }
    let data: Buffer | null;
    try {
      data = await readRemoteFile(strategy, name);
    } catch (error) {
      throw createError({
        statusCode: 502,
        statusMessage: eventT(event, "读取远端存储失败。"),
        cause: error,
      });
    }
    if (!data)
      throw createError({
        statusCode: 404,
        statusMessage: eventT(event, "图片不存在。"),
      });
    return { name, size: data.byteLength, data };
  }

  const root = strategyRootPath(strategy);
  const path = join(root, name);
  if (!path.startsWith(root + sep)) {
    throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "图片不存在。"),
    });
  }

  let info: Stats;
  try {
    info = await stat(path);
  } catch {
    throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "图片不存在。"),
    });
  }
  if (!info.isFile())
    throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "图片不存在。"),
    });
  return { name, size: info.size, path };
}
