import { randomBytes } from "node:crypto";
import { mkdir, rm, stat } from "node:fs/promises";
import { join, sep } from "node:path";
import type { Stats } from "node:fs";
import type { H3Event } from "h3";
import sharp from "sharp";
import { dataDir } from "./db";

export const avatarsDir = join(dataDir, "avatars");
const AVATAR_SIZE = 256;
const MAX_INPUT_PIXELS = 50_000_000;
const AVATAR_FILE = /^[A-Za-z0-9_-]{8,100}\.webp$/;
const AVATAR_FORMATS = new Set(["jpeg", "png", "webp", "gif", "avif"]);

export function avatarUrl(filename: string | null | undefined): string | null {
  return filename ? `/a/${filename}` : null;
}

export async function saveAvatar(data: Buffer): Promise<string> {
  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(data, {
      limitInputPixels: MAX_INPUT_PIXELS,
      animated: false,
      failOn: "error",
    }).metadata();
  } catch {
    throw createError({
      statusCode: 415,
      statusMessage: "无法读取这张图片。",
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
      statusMessage: "头像只支持 JPEG、PNG、WebP、GIF 或 AVIF 图片。",
    });
  }

  const filename = `${randomBytes(12).toString("base64url")}.webp`;
  const target = join(avatarsDir, filename);
  await mkdir(avatarsDir, { recursive: true });
  try {
    await sharp(data, {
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
      .toFile(target);
  } catch (error) {
    await rm(target, { force: true });
    throw createError({
      statusCode: 415,
      statusMessage: "头像处理失败。",
      cause: error,
    });
  }
  return filename;
}

export async function removeAvatarFile(
  filename: string | null | undefined,
): Promise<void> {
  if (!filename || !AVATAR_FILE.test(filename)) return;
  await rm(join(avatarsDir, filename), { force: true });
}

export interface AvatarFile {
  name: string;
  path: string;
  info: Stats;
}

export async function resolveAvatarFile(event: H3Event): Promise<AvatarFile> {
  const name = getRouterParam(event, "file");
  if (!name || !AVATAR_FILE.test(name)) {
    throw createError({ statusCode: 404, statusMessage: "头像不存在。" });
  }
  const path = join(avatarsDir, name);
  if (!path.startsWith(avatarsDir + sep)) {
    throw createError({ statusCode: 404, statusMessage: "头像不存在。" });
  }
  let info: Stats;
  try {
    info = await stat(path);
  } catch {
    throw createError({ statusCode: 404, statusMessage: "头像不存在。" });
  }
  if (!info.isFile()) {
    throw createError({ statusCode: 404, statusMessage: "头像不存在。" });
  }
  return { name, path, info };
}

