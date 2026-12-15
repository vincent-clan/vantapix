import { randomBytes } from "node:crypto";
import { translate, type Locale } from "~~/shared/i18n";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import type { Stats } from "node:fs";
import { join, sep } from "node:path";
import type { H3Event } from "h3";
import sharp from "sharp";
import type { Metadata } from "sharp";
import {
  blobAvatarKey,
  deleteBlobFile,
  readBlobBuffer,
  readBlobSize,
  writeBlobFile,
} from "./blobs";
import { dataDir } from "./db";
import { isNetlifyMode } from "./runtime-mode";

export const avatarsDir = join(dataDir, "avatars");
const AVATAR_SIZE = 256;
const MAX_INPUT_PIXELS = 50_000_000;
const AVATAR_FILE = /^[A-Za-z0-9_-]{8,100}\.webp$/;
const AVATAR_FORMATS = new Set(["jpeg", "png", "webp", "gif", "avif"]);

export function avatarUrl(filename: string | null | undefined): string | null {
  return filename ? `/a/${filename}` : null;
}

export async function saveAvatar(
  data: Buffer,
  locale: Locale = "en",
): Promise<string> {
  let metadata: Metadata;
  try {
    metadata = await sharp(data, {
      limitInputPixels: MAX_INPUT_PIXELS,
      animated: false,
      failOn: "error",
    }).metadata();
  } catch {
    throw createError({
      statusCode: 415,
      statusMessage: translate(locale, "无法读取这张图片。"),
    });
  }
  if (
    !metadata.format ||
    !AVATAR_FORMATS.has(metadata.format) ||
    !metadata.width ||
    !metadata.height
  ) {
    throw createError({
      statusCode: 415,
      statusMessage: translate(
        locale,
        "头像只支持 JPEG、PNG、WebP、GIF 或 AVIF 图片。",
      ),
    });
  }

  const filename = `${randomBytes(12).toString("base64url")}.webp`;
  let processed: Buffer;
  try {
    processed = await sharp(data, {
      limitInputPixels: MAX_INPUT_PIXELS,
      animated: false,
      failOn: "error",
    })
      .rotate()
      .resize(AVATAR_SIZE, AVATAR_SIZE, {
        fit: "cover",
        position: "attention",
      })
      .webp({ quality: 84 })
      .toBuffer();
  } catch (error) {
    throw createError({
      statusCode: 415,
      statusMessage: translate(locale, "头像处理失败。"),
      cause: error,
    });
  }

  if (isNetlifyMode()) {
    const key = blobAvatarKey(filename);
    try {
      await writeBlobFile(key, processed);
    } catch (error) {
      await deleteBlobFile(key).catch(() => undefined);
      throw createError({
        statusCode: 500,
        statusMessage: translate(locale, "头像写入 Netlify Blobs 失败。"),
        cause: error,
      });
    }
    return filename;
  }

  const target = join(avatarsDir, filename);
  await mkdir(avatarsDir, { recursive: true });
  try {
    await writeFile(target, processed);
  } catch (error) {
    await rm(target, { force: true });
    throw createError({
      statusCode: 500,
      statusMessage: translate(locale, "头像保存失败。"),
      cause: error,
    });
  }
  return filename;
}

export async function removeAvatarFile(
  filename: string | null | undefined,
): Promise<void> {
  if (!filename || !AVATAR_FILE.test(filename)) return;
  if (isNetlifyMode()) {
    await deleteBlobFile(blobAvatarKey(filename));
    return;
  }
  await rm(join(avatarsDir, filename), { force: true });
}

export interface AvatarFile {
  name: string;
  size: number;
  path?: string;
  data?: Buffer;
}

export async function resolveAvatarFile(
  event: H3Event,
  options: { withBody?: boolean } = {},
): Promise<AvatarFile> {
  const withBody = options.withBody !== false;
  const name = getRouterParam(event, "file");
  if (!name || !AVATAR_FILE.test(name)) {
    throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "头像不存在。"),
    });
  }

  if (isNetlifyMode()) {
    const key = blobAvatarKey(name);
    if (!withBody) {
      const size = await readBlobSize(key);
      if (size === null)
        throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "头像不存在。"),
    });
      return { name, size };
    }
    const data = await readBlobBuffer(key);
    if (!data)
      throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "头像不存在。"),
    });
    return { name, size: data.byteLength, data };
  }

  const path = join(avatarsDir, name);
  if (!path.startsWith(avatarsDir + sep)) {
    throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "头像不存在。"),
    });
  }
  let info: Stats;
  try {
    info = await stat(path);
  } catch {
    throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "头像不存在。"),
    });
  }
  if (!info.isFile())
    throw createError({
      statusCode: 404,
      statusMessage: eventT(event, "头像不存在。"),
    });
  return { name, size: info.size, path };
}
