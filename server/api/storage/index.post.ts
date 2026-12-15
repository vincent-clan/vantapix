import { mkdir } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import type { H3Event } from "h3";
import type { StorageStrategyView } from "../../../shared/types";
import { strategyRootPath } from "../../utils/db";
import { isNetlifyMode } from "../../utils/runtime-mode";

function normalizePublicBase(event: H3Event, value: unknown): string | null {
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
        statusMessage: eventT(event, "Netlify 模式使用默认 Netlify Blobs 存储，不能新增存储策略。"),
      });
    }
    const body = await readBody<Record<string, unknown>>(event).catch(
      () => null,
    );
    const name =
      typeof body?.name === "string" ? body.name.trim().slice(0, 48) : "";
    const root =
      typeof body?.root === "string" ? body.root.trim().slice(0, 500) : "";
    if (!name)
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "策略需要一个名字。"),
      });
    if (!root)
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "策略需要一个本地目录。"),
      });
    const publicBase = normalizePublicBase(event, body?.publicBase);
    const strategy = {
      id: randomBytes(9).toString("base64url"),
      name,
      driver: "local" as const,
      root,
      publicBase,
      createdAt: new Date().toISOString(),
    };

    try {
      await mkdir(strategyRootPath(strategy), { recursive: true });
    } catch {
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "无法创建这个存储目录，检查路径权限。"),
      });
    }

    const created = await mutateDatabase((db) => {
      if (
        db.strategies.some(
          (item) => item.name.toLowerCase() === name.toLowerCase(),
        )
      ) {
        throw createError({
          statusCode: 409,
          statusMessage: eventT(event, "同名存储策略已经存在。"),
        });
      }
      db.strategies.push(strategy);
      return strategy;
    });
    setResponseStatus(event, 201);
    return { ...created, isDefault: false, imageCount: 0, bytes: 0 };
  },
);
