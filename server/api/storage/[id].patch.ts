import { mkdir } from "node:fs/promises";
import type { StorageStrategyView } from "../../../shared/types";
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
    const db = await readDatabase();
    const strategy = db.strategies.find((item) => item.id === id);
    if (!strategy)
      throw createError({
        statusCode: 404,
        statusMessage: eventT(event, "存储策略不存在。"),
      });
    const draft = buildStrategyDraft(event, body, strategy);

    const hasImages = db.images.some((image) => image.storageId === id);
    const locationChanged =
      strategy.driver === "local"
        ? draft.root !== strategy.root
        : strategy.driver === "sftp"
          ? draft.root !== strategy.root ||
            draft.host !== strategy.host ||
            draft.port !== strategy.port
          : draft.root !== strategy.root || draft.url !== strategy.url;
    if (hasImages && locationChanged) {
      throw createError({
        statusCode: 409,
        statusMessage: eventT(
          event,
          "这个策略里已有图片，不能直接改存储位置。先迁走图片。",
        ),
      });
    }

    const connectionChanged =
      draft.root !== strategy.root ||
      draft.host !== strategy.host ||
      draft.port !== strategy.port ||
      draft.username !== strategy.username ||
      draft.password !== strategy.password ||
      draft.url !== strategy.url;
    if (connectionChanged) {
      const candidate = { ...strategy, ...draft };
      if (candidate.driver === "local") {
        try {
          await mkdir(strategyRootPath(candidate), { recursive: true });
        } catch {
          throw createError({
            statusCode: 400,
            statusMessage: eventT(event, "无法创建这个存储目录，检查路径权限。"),
          });
        }
      } else {
        try {
          await verifyRemoteStrategy(candidate);
        } catch (error) {
          throw createError({
            statusCode: 400,
            statusMessage:
              candidate.driver === "sftp"
                ? eventT(event, "无法连接 SFTP 存储，请检查主机、凭据和远程目录。")
                : eventT(event, "无法连接 WebDAV 存储，请检查地址、凭据和远程目录。"),
            cause: error,
          });
        }
      }
    }

    const updated = await mutateDatabase((database) => {
      const found = database.strategies.find((item) => item.id === id);
      if (!found)
        throw createError({
          statusCode: 404,
          statusMessage: eventT(event, "存储策略不存在。"),
        });
      if (
        database.strategies.some(
          (item) =>
            item.id !== id &&
            item.name.toLowerCase() === draft.name.toLowerCase(),
        )
      ) {
        throw createError({
          statusCode: 409,
          statusMessage: eventT(event, "同名存储策略已经存在。"),
        });
      }
      found.name = draft.name;
      found.root = draft.root;
      found.publicBase = draft.publicBase;
      found.host = draft.host;
      found.port = draft.port;
      found.username = draft.username;
      found.password = draft.password;
      found.url = draft.url;
      return strategyView(database, found);
    });
    return updated;
  },
);
