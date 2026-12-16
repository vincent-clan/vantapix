import SftpClient from "ssh2-sftp-client";
import type { StorageStrategyRecord } from "../../shared/types";

const REMOTE_TIMEOUT_MS = 20_000;
const SFTP_READY_TIMEOUT_MS = 15_000;

export function isRemoteStrategy(
  strategy: Pick<StorageStrategyRecord, "driver">,
): boolean {
  return strategy.driver === "sftp" || strategy.driver === "webdav";
}

function remoteSegments(root: string): string[] {
  const parts = root
    .replace(/\\/g, "/")
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.some((part) => part === "." || part === "..")) {
    throw new Error("Remote paths cannot contain . or .. segments.");
  }
  return parts;
}

function sftpRoot(strategy: Pick<StorageStrategyRecord, "root">): string {
  const raw = strategy.root.replace(/\\/g, "/").trim();
  const parts = remoteSegments(raw);
  if (!parts.length) {
    if (raw.startsWith("/")) return "/";
    throw new Error("SFTP strategy needs a remote directory.");
  }
  return `${raw.startsWith("/") ? "/" : ""}${parts.join("/")}`;
}

function sftpPath(
  strategy: Pick<StorageStrategyRecord, "root">,
  name?: string,
): string {
  const root = sftpRoot(strategy);
  if (!name) return root;
  return root === "/" ? `/${name}` : `${root}/${name}`;
}

async function withSftp<T>(
  strategy: StorageStrategyRecord,
  run: (client: SftpClient) => Promise<T>,
): Promise<T> {
  if (!strategy.host || !strategy.username) {
    throw new Error("SFTP strategy is missing a host or username.");
  }
  const client = new SftpClient("vantapix");
  try {
    await client.connect({
      host: strategy.host,
      port: strategy.port || 22,
      username: strategy.username,
      password: strategy.password ?? "",
      readyTimeout: SFTP_READY_TIMEOUT_MS,
    });
    return await run(client);
  } finally {
    await client.end().catch(() => undefined);
  }
}

async function ensureSftpRoot(
  client: SftpClient,
  strategy: StorageStrategyRecord,
): Promise<void> {
  const root = sftpRoot(strategy);
  const exists = await client.exists(root);
  if (exists === "d") return;
  if (exists) throw new Error(`SFTP path is not a directory: ${root}`);
  await client.mkdir(root, true);
}

function webdavBase(strategy: StorageStrategyRecord): string {
  if (!strategy.url || !/^https?:\/\//i.test(strategy.url)) {
    throw new Error("WebDAV strategy needs an http(s) URL.");
  }
  return strategy.url.replace(/\/+$/, "");
}

function webdavUrl(strategy: StorageStrategyRecord, name?: string): string {
  const root = remoteSegments(strategy.root);
  const parts = name ? [...root, ...remoteSegments(name)] : root;
  const encoded = parts.map(encodeURIComponent).join("/");
  const base = webdavBase(strategy);
  if (!encoded) return `${base}/`;
  return `${base}/${encoded}${name ? "" : "/"}`;
}

function webdavHeaders(
  strategy: StorageStrategyRecord,
): Record<string, string> {
  if (!strategy.username) return {};
  const credentials = Buffer.from(
    `${strategy.username}:${strategy.password ?? ""}`,
  ).toString("base64");
  return { Authorization: `Basic ${credentials}` };
}

async function webdavFetch(
  strategy: StorageStrategyRecord,
  url: string,
  init: RequestInit = {},
): Promise<Response> {
  return fetch(url, {
    ...init,
    headers: {
      ...webdavHeaders(strategy),
      ...(init.headers as Record<string, string> | undefined),
    },
    signal: AbortSignal.timeout(REMOTE_TIMEOUT_MS),
  });
}

async function ensureWebdavRoot(strategy: StorageStrategyRecord): Promise<void> {
  const segments = remoteSegments(strategy.root);
  if (!segments.length) return;
  let current = webdavBase(strategy);
  for (const segment of segments) {
    current += `/${encodeURIComponent(segment)}`;
    const response = await webdavFetch(strategy, `${current}/`, {
      method: "MKCOL",
    });
    if (![200, 201, 204, 405].includes(response.status)) {
      throw new Error(`WebDAV MKCOL failed with status ${response.status}.`);
    }
  }
}

async function writeSftpFiles(
  strategy: StorageStrategyRecord,
  files: { name: string; data: Buffer }[],
): Promise<void> {
  await withSftp(strategy, async (client) => {
    await ensureSftpRoot(client, strategy);
    for (const file of files) {
      await client.put(file.data, sftpPath(strategy, file.name));
    }
  });
}

async function removeSftpFiles(
  strategy: StorageStrategyRecord,
  names: string[],
): Promise<void> {
  await withSftp(strategy, async (client) => {
    for (const name of names) {
      await client.delete(sftpPath(strategy, name), true);
    }
  });
}

async function statSftpFile(
  strategy: StorageStrategyRecord,
  name: string,
): Promise<number | null> {
  return withSftp(strategy, async (client) => {
    const path = sftpPath(strategy, name);
    const exists = await client.exists(path);
    if (!exists || exists === "d") return null;
    const info = await client.stat(path);
    return info.isFile ? info.size : null;
  });
}

async function readSftpFile(
  strategy: StorageStrategyRecord,
  name: string,
): Promise<Buffer | null> {
  return withSftp(strategy, async (client) => {
    const path = sftpPath(strategy, name);
    const exists = await client.exists(path);
    if (!exists || exists === "d") return null;
    const data = await client.get(path);
    if (Buffer.isBuffer(data)) return data;
    if (typeof data === "string") return Buffer.from(data);
    throw new Error("Unexpected SFTP read result.");
  });
}

async function writeWebdavFiles(
  strategy: StorageStrategyRecord,
  files: { name: string; data: Buffer }[],
): Promise<void> {
  await ensureWebdavRoot(strategy);
  for (const file of files) {
    const response = await webdavFetch(strategy, webdavUrl(strategy, file.name), {
      method: "PUT",
      body: new Uint8Array(file.data),
      headers: { "Content-Type": "application/octet-stream" },
    });
    if (!response.ok) {
      throw new Error(`WebDAV PUT failed with status ${response.status}.`);
    }
  }
}

async function removeWebdavFiles(
  strategy: StorageStrategyRecord,
  names: string[],
): Promise<void> {
  for (const name of names) {
    const response = await webdavFetch(strategy, webdavUrl(strategy, name), {
      method: "DELETE",
    });
    if (![200, 202, 204, 404].includes(response.status)) {
      throw new Error(`WebDAV DELETE failed with status ${response.status}.`);
    }
  }
}

async function statWebdavFile(
  strategy: StorageStrategyRecord,
  name: string,
): Promise<number | null> {
  const url = webdavUrl(strategy, name);
  const head = await webdavFetch(strategy, url, { method: "HEAD" });
  if (head.status === 404) return null;
  if (head.ok) {
    const header = head.headers.get("content-length");
    if (header !== null) {
      const size = Number(header);
      if (Number.isFinite(size)) return size;
    }
  } else if (head.status !== 405 && head.status !== 501) {
    throw new Error(`WebDAV HEAD failed with status ${head.status}.`);
  }
  const get = await webdavFetch(strategy, url, { method: "GET" });
  if (get.status === 404) return null;
  if (!get.ok) {
    throw new Error(`WebDAV GET failed with status ${get.status}.`);
  }
  return (await get.arrayBuffer()).byteLength;
}

async function readWebdavFile(
  strategy: StorageStrategyRecord,
  name: string,
): Promise<Buffer | null> {
  const response = await webdavFetch(strategy, webdavUrl(strategy, name), {
    method: "GET",
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`WebDAV GET failed with status ${response.status}.`);
  }
  return Buffer.from(await response.arrayBuffer());
}

export async function verifyRemoteStrategy(
  strategy: StorageStrategyRecord,
): Promise<void> {
  if (strategy.driver === "sftp") {
    await withSftp(strategy, async (client) => {
      await ensureSftpRoot(client, strategy);
    });
    return;
  }
  if (strategy.driver === "webdav") {
    await ensureWebdavRoot(strategy);
    return;
  }
  throw new Error(`Unsupported remote driver: ${strategy.driver}`);
}

export async function writeRemoteFiles(
  strategy: StorageStrategyRecord,
  files: { name: string; data: Buffer }[],
): Promise<void> {
  if (strategy.driver === "sftp") {
    await writeSftpFiles(strategy, files);
    return;
  }
  if (strategy.driver === "webdav") {
    await writeWebdavFiles(strategy, files);
    return;
  }
  throw new Error(`Unsupported remote driver: ${strategy.driver}`);
}

export async function removeRemoteFiles(
  strategy: StorageStrategyRecord,
  names: string[],
): Promise<void> {
  if (strategy.driver === "sftp") {
    await removeSftpFiles(strategy, names);
    return;
  }
  if (strategy.driver === "webdav") {
    await removeWebdavFiles(strategy, names);
    return;
  }
  throw new Error(`Unsupported remote driver: ${strategy.driver}`);
}

export async function statRemoteFile(
  strategy: StorageStrategyRecord,
  name: string,
): Promise<number | null> {
  if (strategy.driver === "sftp") return statSftpFile(strategy, name);
  if (strategy.driver === "webdav") return statWebdavFile(strategy, name);
  throw new Error(`Unsupported remote driver: ${strategy.driver}`);
}

export async function readRemoteFile(
  strategy: StorageStrategyRecord,
  name: string,
): Promise<Buffer | null> {
  if (strategy.driver === "sftp") return readSftpFile(strategy, name);
  if (strategy.driver === "webdav") return readWebdavFile(strategy, name);
  throw new Error(`Unsupported remote driver: ${strategy.driver}`);
}
