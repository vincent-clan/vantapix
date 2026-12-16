import type { H3Event } from "h3";
import type { StorageDriver, StorageStrategyRecord } from "../../shared/types";

export type EditableStrategyDriver = "local" | "sftp" | "webdav";

export interface StrategyDraft {
  name: string;
  driver: EditableStrategyDriver;
  root: string;
  publicBase: string | null;
  host: string | null;
  port: number | null;
  username: string | null;
  password: string | null;
  url: string | null;
}

export function normalizePublicBase(
  event: H3Event,
  value: unknown,
): string | null {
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

function editableDriver(value: unknown): EditableStrategyDriver | null {
  return value === "local" || value === "sftp" || value === "webdav"
    ? value
    : null;
}

function trimmed(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim().slice(0, max);
  return text || null;
}

function validateRemoteRoot(event: H3Event, root: string): void {
  const parts = root
    .replace(/\\/g, "/")
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.some((part) => part === "." || part === "..")) {
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "远程目录不能包含 . 或 .. 路径。"),
    });
  }
}

export function buildStrategyDraft(
  event: H3Event,
  body: Record<string, unknown> | null,
  existing?: StorageStrategyRecord,
): StrategyDraft {
  const source = body ?? {};
  let driver: EditableStrategyDriver;
  if (existing) {
    const requested =
      source.driver === undefined ? existing.driver : editableDriver(source.driver);
    if (requested !== existing.driver) {
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "不能修改已有存储策略的驱动。"),
      });
    }
    driver = editableDriver(existing.driver) ?? "local";
  } else {
    const requested =
      source.driver === undefined
        ? "local"
        : editableDriver(source.driver);
    if (!requested) {
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "存储驱动只能是 local、sftp 或 webdav。"),
      });
    }
    driver = requested;
  }

  const rawName =
    source.name !== undefined ? source.name : existing?.name;
  const name =
    typeof rawName === "string" ? rawName.trim().slice(0, 48) : "";
  if (!name) {
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "策略需要一个名字。"),
    });
  }

  const publicBase =
    source.publicBase !== undefined
      ? normalizePublicBase(event, source.publicBase)
      : (existing?.publicBase ?? null);

  const rawRoot = source.root !== undefined ? source.root : existing?.root;
  const root = typeof rawRoot === "string" ? rawRoot.trim().slice(0, 500) : "";
  if (!root) {
    throw createError({
      statusCode: 400,
      statusMessage:
        driver === "local"
          ? eventT(event, "策略需要一个本地目录。")
          : eventT(event, "策略需要一个远程目录。"),
    });
  }
  if (driver !== "local") validateRemoteRoot(event, root);

  const base: StrategyDraft = {
    name,
    driver,
    root,
    publicBase,
    host: null,
    port: null,
    username: null,
    password: null,
    url: null,
  };

  if (driver === "local") return base;

  const rawUsername =
    source.username !== undefined ? source.username : existing?.username;
  const username = trimmed(rawUsername, 200);
  const rawPassword =
    typeof source.password === "string" && source.password.length
      ? source.password
      : (existing?.password ?? null);

  if (driver === "sftp") {
    const rawHost = source.host !== undefined ? source.host : existing?.host;
    const host = trimmed(rawHost, 255);
    if (!host || /\s|\//.test(host)) {
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "填写有效的 SFTP 主机地址。"),
      });
    }
    let port = existing?.port ?? null;
    if (source.port !== undefined) {
      if (source.port === null || source.port === "") {
        port = null;
      } else {
        const parsed = Number(source.port);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
          throw createError({
            statusCode: 400,
            statusMessage: eventT(event, "SFTP 端口需在 1 到 65535 之间。"),
          });
        }
        port = parsed;
      }
    }
    if (!username) {
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "SFTP 需要一个用户名。"),
      });
    }
    if (!rawPassword) {
      throw createError({
        statusCode: 400,
        statusMessage: eventT(event, "SFTP 需要一个密码。"),
      });
    }
    return {
      ...base,
      host,
      port,
      username,
      password: rawPassword,
    };
  }

  const rawUrl = source.url !== undefined ? source.url : existing?.url;
  const url = trimmed(rawUrl, 500);
  if (!url || !/^https?:\/\//i.test(url)) {
    throw createError({
      statusCode: 400,
      statusMessage: eventT(event, "WebDAV 地址必须以 http(s):// 开头。"),
    });
  }
  return {
    ...base,
    url: url.replace(/\/+$/, ""),
    username,
    password: username ? rawPassword : null,
  };
}

export function isEditableDriver(
  driver: StorageDriver,
): driver is EditableStrategyDriver {
  return driver === "local" || driver === "sftp" || driver === "webdav";
}
