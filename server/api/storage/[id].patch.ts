import { mkdir } from "node:fs/promises";
import type { H3Event } from "h3";
import type { StorageStrategyView } from "../../../shared/types";
import { strategyRootPath } from "../../utils/db";
import { isNetlifyMode } from "../../utils/runtime-mode";

function normalizePublicBase(
  event: H3Event,
  value: unknown,
): string | null | undefined {
  if (value === undefined) return undefined;
  const base =
    typeof value === "string" ? value.trim().replace(/\/+$/, "") : "";
  if (!base) return null;
  if (!/^https?:\/\//i.test(base) && !base.startsWith("/")) {
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "公开地址必须以 http(s):// 或 / 开头。"),
    });
  }
  return base;
}

export default defineEventHandler(
  async (event): Promise<StorageStrategyView> => {
    await requireAdmin(event);
    if (isNetlifyMode()) {
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "Netlify 模式使用默认 Netlify Blobs 存储，不能修改存储策略。"),
      });
    }
    const id = getRouterParam(event, "id");
    if (!id)
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "缺少存储策略 id。"),
      });
    const body = await readBody<Record<string, unknown>>(event).catch(
      () => null,
    );
    const name =
      typeof body?.name === "string"
        ? body.name.trim().slice(0, 48)
        : undefined;
    const root =
      typeof body?.root === "string"
        ? body.root.trim().slice(0, 500)
        : undefined;
    const publicBase = normalizePublicBase(event, body?.publicBase);
    if (name !== undefined && !name)
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "策略需要一个名字。"),
      });
    if (root !== undefined && !root)
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "策略需要一个本地目录。"),
      });

    const db = await readDatabase();
    const strategy = db.strategies.find((item) => item.id === id);
    if (!strategy)
      throw createError({ statusCode: 404, statusMessage: eventT(event, "存储策略不存在。") });
    if (
      root !== undefined &&
      root !== strategy.root &&
      db.images.some((image) => image.storageId === id)
    ) {
      throw createError({
        statusCode: 409,
        statusMessage: eventT(event, "这个策略里已有图片，不能直接改目录。先迁走图片。"),
      });
    }
    if (
      name !== undefined &&
      db.strategies.some(
        (item) =>
          item.id !== id && item.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      throw createError({
        statusCode: 409,
        statusMessage: eventT(event, "同名存储策略已经存在。"),
      });
    }
    if (root !== undefined) {
      try {
        await mkdir(strategyRootPath({ root }), { recursive: true });
      } catch {
        throw createError({
          statusCode: 400,
          statusMessage: eventT(event, "无法创建这个存储目录，检查路径权限。"),
        });
      }
    }

    const updated = await mutateDatabase((database) => {
      const found = database.strategies.find((item) => item.id === id);
      if (!found) return null;
      if (name !== undefined) found.name = name;
      if (root !== undefined) found.root = root;
      if (publicBase !== undefined) found.publicBase = publicBase;
      return found;
    });
    if (!updated)
      throw createError({ statusCode: 404, statusMessage: eventT(event, "存储策略不存在。") });
    const images = db.images.filter((image) => image.storageId === id);
    return {
      ...updated,
      isDefault: db.settings.storageId === id,
      imageCount: images.length,
      bytes: images.reduce((sum, image) => sum + image.size, 0),
    };
  },
);
