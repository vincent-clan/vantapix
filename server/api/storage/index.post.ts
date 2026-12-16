import { randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import type {
  StorageStrategyRecord,
  StorageStrategyView,
} from "../../../shared/types";
import { strategyView } from "../../utils/access";
import { strategyRootPath } from "../../utils/db";
import { verifyRemoteStrategy } from "../../utils/remote-storage";
import { isNetlifyMode } from "../../utils/runtime-mode";
import { buildStrategyDraft } from "../../utils/storage-strategy";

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
    const draft = buildStrategyDraft(event, body);
    const strategy: StorageStrategyRecord = {
      id: randomBytes(9).toString("base64url"),
      ...draft,
      createdAt: new Date().toISOString(),
    };

    if (strategy.driver === "local") {
      try {
        await mkdir(strategyRootPath(strategy), { recursive: true });
      } catch {
        throw createError({
          statusCode: 400,
          statusMessage: eventT(event, "无法创建这个存储目录，检查路径权限。"),
        });
      }
    } else {
      try {
        await verifyRemoteStrategy(strategy);
      } catch (error) {
        throw createError({
          statusCode: 400,
          statusMessage:
            strategy.driver === "sftp"
              ? eventT(event, "无法连接 SFTP 存储，请检查主机、凭据和远程目录。")
              : eventT(event, "无法连接 WebDAV 存储，请检查地址、凭据和远程目录。"),
          cause: error,
        });
      }
    }

    const created = await mutateDatabase((db) => {
      if (
        db.strategies.some(
          (item) => item.name.toLowerCase() === draft.name.toLowerCase(),
        )
      ) {
        throw createError({
          statusCode: 409,
          statusMessage: eventT(event, "同名存储策略已经存在。"),
        });
      }
      db.strategies.push(strategy);
      return strategyView(db, strategy);
    });
    setResponseStatus(event, 201);
    return created;
  },
);
