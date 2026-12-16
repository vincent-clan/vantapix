import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, resolve } from "node:path";
import type {
  Database,
  ImageRecord,
  SettingsRecord,
  StorageDriver,
  StorageStrategyRecord,
  UserRecord,
} from "../../shared/types";
import {
  NETLIFY_DB_KEY,
  readBlobText,
  safeBlobPrefix,
  writeBlobText,
} from "./blobs";
import { hashPassword } from "./password";
import {
  assertNetlifyAdminPassword,
  assertNetlifySecrets,
  isNetlifyMode,
  NETLIFY_SAFE_UPLOAD_BYTES,
} from "./runtime-mode";

const config = useRuntimeConfig();
const storageSetting = process.env.VANTAPIX_STORAGE_DIR || config.storageDir;
const base = isAbsolute(storageSetting)
  ? storageSetting
  : resolve(process.cwd(), storageSetting);

export const dataDir = base;
export const uploadsDir = join(base, "uploads");
export const databaseFile = join(base, "db.json");
export const DEFAULT_STRATEGY_ID = "local";
const DEFAULT_MAX_FILE = 25 * 1024 * 1024;
const DEFAULT_MAX_BATCH = 100 * 1024 * 1024;
const DEFAULT_MAX_FILES = 20;
const NETLIFY_MAX_FILES = 10;
const DEFAULT_THUMB_WIDTH = 640;
const FORMATS = ["jpeg", "png", "webp", "gif", "avif"];

let initialized: Promise<void> | null = null;
let queue: Promise<unknown> = Promise.resolve();

export function strategyRootPath(
  strategy: Pick<StorageStrategyRecord, "root">,
): string {
  return isAbsolute(strategy.root)
    ? strategy.root
    : resolve(dataDir, strategy.root);
}

function defaultStrategy(): StorageStrategyRecord {
  if (isNetlifyMode()) {
    return {
      id: "netlify",
      name: "Netlify Blobs",
      driver: "netlify",
      root: "uploads",
      publicBase: null,
      createdAt: new Date().toISOString(),
      host: null,
      port: null,
      username: null,
      password: null,
      url: null,
    };
  }
  return {
    id: DEFAULT_STRATEGY_ID,
    name: "Local disk",
    driver: "local",
    root: "uploads",
    publicBase: null,
    createdAt: new Date().toISOString(),
    host: null,
    port: null,
    username: null,
    password: null,
    url: null,
  };
}

function defaultSettings(storageId?: string): SettingsRecord {
  const netlify = isNetlifyMode();
  return {
    siteName: "Vantapix",
    siteUrl: "",
    description: "",
    icp: "",
    registrationEnabled: false,
    maxFileBytes: netlify ? NETLIFY_SAFE_UPLOAD_BYTES : DEFAULT_MAX_FILE,
    maxBatchBytes: netlify ? NETLIFY_SAFE_UPLOAD_BYTES : DEFAULT_MAX_BATCH,
    maxFilesPerUpload: netlify ? NETLIFY_MAX_FILES : DEFAULT_MAX_FILES,
    thumbnailWidth: DEFAULT_THUMB_WIDTH,
    allowedFormats: [...FORMATS],
    storageId: storageId || defaultStrategy().id,
  };
}

function now(): string {
  return new Date().toISOString();
}

function nonNegative(value: unknown, fallback: number): number {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
}

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim().slice(0, max);
  return text || null;
}

function normalizePort(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const port = Math.floor(Number(value));
  return Number.isFinite(port) && port >= 1 && port <= 65535 ? port : null;
}

function normalizeDatabase(raw: Partial<Database> | null): Database {
  const netlify = isNetlifyMode();
  const strategies =
    Array.isArray(raw?.strategies) && raw.strategies.length
      ? raw.strategies
          .filter((item): item is StorageStrategyRecord =>
            Boolean(
              item &&
              typeof item.id === "string" &&
              typeof item.name === "string",
            ),
          )
          .map((item) => {
            const remote =
              item.driver === "sftp" || item.driver === "webdav"
                ? item.driver
                : null;
            const driver: StorageDriver = netlify
              ? "netlify"
              : (remote ?? "local");
            const remoteDriver =
              driver === "sftp" || driver === "webdav" ? driver : null;
            return {
              id: item.id,
              name: item.name,
              driver,
              root:
                typeof item.root === "string" && item.root.trim()
                  ? netlify
                    ? safeBlobPrefix(item.root)
                    : item.root.trim()
                  : "uploads",
              publicBase:
                typeof item.publicBase === "string" && item.publicBase.trim()
                  ? item.publicBase.trim()
                  : null,
              createdAt:
                typeof item.createdAt === "string" ? item.createdAt : now(),
              host:
                remoteDriver === "sftp" ? cleanText(item.host, 255) : null,
              port:
                remoteDriver === "sftp" ? normalizePort(item.port) : null,
              username: remoteDriver ? cleanText(item.username, 200) : null,
              password:
                remoteDriver &&
                typeof item.password === "string" &&
                item.password.length
                  ? item.password
                  : null,
              url: remoteDriver === "webdav" ? cleanText(item.url, 500) : null,
            };
          })
      : [];

  if (!strategies.length) strategies.push(defaultStrategy());
  const fallbackStrategy = strategies[0]!.id;
  const rawSettings = raw?.settings;
  const settings = defaultSettings(
    typeof rawSettings?.storageId === "string" &&
      strategies.some((item) => item.id === rawSettings.storageId)
      ? rawSettings.storageId
      : fallbackStrategy,
  );
  if (rawSettings) {
    settings.siteName =
      typeof rawSettings.siteName === "string" && rawSettings.siteName.trim()
        ? rawSettings.siteName.trim().slice(0, 80)
        : settings.siteName;
    settings.siteUrl =
      typeof rawSettings.siteUrl === "string"
        ? rawSettings.siteUrl.trim().slice(0, 300)
        : settings.siteUrl;
    settings.description =
      typeof rawSettings.description === "string"
        ? rawSettings.description.slice(0, 500)
        : settings.description;
    settings.icp =
      typeof rawSettings.icp === "string"
        ? rawSettings.icp.trim().slice(0, 120)
        : settings.icp;
    settings.registrationEnabled = rawSettings.registrationEnabled === true;
    settings.maxFileBytes = nonNegative(
      rawSettings.maxFileBytes,
      settings.maxFileBytes,
    );
    settings.maxBatchBytes = nonNegative(
      rawSettings.maxBatchBytes,
      settings.maxBatchBytes,
    );
    settings.maxFilesPerUpload = Math.max(
      1,
      Math.floor(
        nonNegative(rawSettings.maxFilesPerUpload, settings.maxFilesPerUpload),
      ),
    );
    settings.thumbnailWidth = Math.max(
      160,
      Math.min(
        1600,
        Math.floor(
          nonNegative(rawSettings.thumbnailWidth, settings.thumbnailWidth),
        ),
      ),
    );
    if (Array.isArray(rawSettings.allowedFormats)) {
      const allowed = rawSettings.allowedFormats.filter(
        (format): format is string =>
          typeof format === "string" && FORMATS.includes(format),
      );
      if (allowed.length) settings.allowedFormats = [...new Set(allowed)];
    }
    settings.storageId = strategies.some(
      (item) => item.id === rawSettings.storageId,
    )
      ? String(rawSettings.storageId)
      : fallbackStrategy;
  }
  if (netlify) {
    settings.maxFileBytes = Math.min(
      Math.max(1024, settings.maxFileBytes),
      NETLIFY_SAFE_UPLOAD_BYTES,
    );
    settings.maxBatchBytes = Math.min(
      Math.max(settings.maxBatchBytes, settings.maxFileBytes),
      NETLIFY_SAFE_UPLOAD_BYTES,
    );
  }

  const users: UserRecord[] = Array.isArray(raw?.users)
    ? raw.users
        .filter((item): item is UserRecord =>
          Boolean(
            item &&
            typeof item.id === "string" &&
            typeof item.username === "string" &&
            typeof item.passwordHash === "string",
          ),
        )
        .map((item) => ({
          id: item.id,
          username: item.username.toLowerCase(),
          displayName: item.displayName || item.username,
          avatar:
            typeof item.avatar === "string" && item.avatar.trim()
              ? item.avatar.trim()
              : null,
          passwordHash: item.passwordHash,
          role: item.role === "admin" ? "admin" : "user",
          active: item.active !== false,
          quotaBytes:
            item.quotaBytes === null || item.quotaBytes === undefined
              ? null
              : Math.max(0, Math.floor(Number(item.quotaBytes) || 0)),
          storageId:
            typeof item.storageId === "string" &&
            strategies.some((strategy) => strategy.id === item.storageId)
              ? item.storageId
              : null,
          createdAt: item.createdAt || now(),
          lastLoginAt: item.lastLoginAt || null,
        }))
    : [];

  const owner = users.find((user) => user.role === "admin") || users[0] || null;
  const ownerId = owner?.id || "";
  const images: ImageRecord[] = Array.isArray(raw?.images)
    ? raw.images
        .filter((item): item is ImageRecord =>
          Boolean(
            item &&
            typeof item.id === "string" &&
            typeof item.filename === "string" &&
            typeof item.thumb === "string",
          ),
        )
        .map((item) => ({
          id: item.id,
          userId: typeof item.userId === "string" ? item.userId : ownerId,
          storageId:
            typeof item.storageId === "string" &&
            strategies.some((strategy) => strategy.id === item.storageId)
              ? item.storageId
              : settings.storageId,
          name: item.name || "image",
          filename: item.filename,
          thumb: item.thumb,
          mime: item.mime || "image/jpeg",
          size: nonNegative(item.size, 0),
          width: Math.max(0, Math.floor(nonNegative(item.width, 0))),
          height: Math.max(0, Math.floor(nonNegative(item.height, 0))),
          albumId: typeof item.albumId === "string" ? item.albumId : null,
          createdAt: item.createdAt || now(),
        }))
    : [];

  const albums = Array.isArray(raw?.albums)
    ? raw.albums
        .filter((item) =>
          Boolean(
            item &&
            typeof item.id === "string" &&
            typeof item.name === "string",
          ),
        )
        .map((item) => ({
          id: item.id,
          userId: typeof item.userId === "string" ? item.userId : ownerId,
          name: item.name,
          createdAt: item.createdAt || now(),
        }))
    : [];

  const tokens = Array.isArray(raw?.tokens)
    ? raw.tokens
        .filter((item) =>
          Boolean(
            item &&
            typeof item.id === "string" &&
            typeof item.hash === "string",
          ),
        )
        .map((item) => ({
          id: item.id,
          userId: typeof item.userId === "string" ? item.userId : ownerId,
          name: item.name || "token",
          prefix: item.prefix || "",
          hash: item.hash,
          createdAt: item.createdAt || now(),
          lastUsedAt: item.lastUsedAt || null,
        }))
    : [];

  return { version: 2, users, images, albums, tokens, strategies, settings };
}

async function seedAdmin(database: Database): Promise<boolean> {
  if (database.users.length) return false;
  const username =
    String(
      process.env.VANTAPIX_ADMIN_USERNAME || config.adminUsername || "admin",
    )
      .trim()
      .toLowerCase() || "admin";
  const password = String(
    process.env.VANTAPIX_ADMIN_PASSWORD ||
      config.adminPassword ||
      "vantapix-demo",
  );
  assertNetlifyAdminPassword(password);
  database.users.push({
    id: randomBytes(9).toString("base64url"),
    username,
    displayName: username,
    avatar: null,
    passwordHash: await hashPassword(password),
    role: "admin",
    active: true,
    quotaBytes: null,
    storageId: null,
    createdAt: now(),
    lastLoginAt: null,
  });
  return true;
}

async function prepareDatabase(
  raw: Partial<Database> | null,
  hasFile: boolean,
): Promise<{ database: Database; changed: boolean }> {
  const database = normalizeDatabase(raw);
  const seeded = await seedAdmin(database);
  if (!database.users.length)
    throw new Error("The default admin user could not be created.");
  const fallbackOwner =
    database.users.find((user) => user.role === "admin")?.id ||
    database.users[0]!.id;
  const fallbackStorage = database.strategies[0]!.id;
  const driverMismatch = isNetlifyMode()
    ? raw?.strategies?.some((item) => item && item.driver !== "netlify")
    : raw?.strategies?.some(
        (item) =>
          item &&
          item.driver !== "local" &&
          item.driver !== "sftp" &&
          item.driver !== "webdav",
      );

  let changed =
    !hasFile ||
    seeded ||
    raw?.version !== 2 ||
    !raw?.settings ||
    !raw?.strategies?.length ||
    !raw?.users?.length ||
    Boolean(driverMismatch);
  for (const image of database.images) {
    if (!image.userId) {
      image.userId = fallbackOwner;
      changed = true;
    }
    if (!image.storageId) {
      image.storageId = fallbackStorage;
      changed = true;
    }
  }
  for (const album of database.albums) {
    if (!album.userId) {
      album.userId = fallbackOwner;
      changed = true;
    }
  }
  for (const token of database.tokens) {
    if (!token.userId) {
      token.userId = fallbackOwner;
      changed = true;
    }
  }
  return { database, changed };
}

async function migrateLocal(): Promise<void> {
  await mkdir(uploadsDir, { recursive: true });
  let raw: Partial<Database> | null = null;
  let hasFile = true;
  try {
    const text = await readFile(databaseFile, "utf8");
    const parsed: unknown = JSON.parse(text);
    raw =
      parsed && typeof parsed === "object"
        ? (parsed as Partial<Database>)
        : null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    hasFile = false;
  }

  const { database, changed } = await prepareDatabase(raw, hasFile);
  if (changed) {
    await mkdir(dirname(databaseFile), { recursive: true });
    const tmp = `${databaseFile}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(database, null, 2), "utf8");
    await rename(tmp, databaseFile);
  }
  await Promise.all(
    database.strategies
      .filter((strategy) => strategy.driver === "local")
      .map((strategy) =>
        mkdir(strategyRootPath(strategy), { recursive: true }),
      ),
  );
}

async function migrateNetlify(): Promise<void> {
  assertNetlifySecrets();
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const existing = await readBlobText(NETLIFY_DB_KEY);
    let raw: Partial<Database> | null = null;
    let hasFile = false;
    if (existing) {
      hasFile = true;
      let parsed: unknown;
      try {
        parsed = JSON.parse(existing.text);
      } catch (error) {
        throw createError({
          statusCode: 500,
          statusMessage:
            "The database file is not valid JSON. Restore db.json and restart.",
          cause: error,
        });
      }
      raw =
        parsed && typeof parsed === "object"
          ? (parsed as Partial<Database>)
          : null;
    }

    const { database, changed } = await prepareDatabase(raw, hasFile);
    if (!changed) return;
    const result = await writeBlobText(
      NETLIFY_DB_KEY,
      JSON.stringify(database, null, 2),
      existing?.etag ? { etag: existing.etag } : { onlyIfNew: true },
    );
    if (result.modified) return;
    await new Promise((resolve) => setTimeout(resolve, 30 * (attempt + 1)));
  }
  throw createError({
    statusCode: 503,
    statusMessage: "数据库初始化发生并发冲突，请重试。",
  });
}

export function ensureStorage(): Promise<void> {
  if (!initialized) {
    initialized = (isNetlifyMode() ? migrateNetlify() : migrateLocal()).catch(
      (error) => {
        initialized = null;
        throw error;
      },
    );
  }
  return initialized;
}

function parseDatabaseText(text: string): Database {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw createError({
      statusCode: 500,
      statusMessage:
        "The database file is not valid JSON. Restore db.json and restart.",
      cause: error,
    });
  }
  return normalizeDatabase(
    parsed && typeof parsed === "object" ? (parsed as Partial<Database>) : null,
  );
}

export async function readDatabase(): Promise<Database> {
  await ensureStorage();
  if (isNetlifyMode()) {
    const existing = await readBlobText(NETLIFY_DB_KEY);
    if (!existing) {
      throw createError({
        statusCode: 500,
        statusMessage: "db.json is missing from Netlify Blobs.",
      });
    }
    return parseDatabaseText(existing.text);
  }
  const text = await readFile(databaseFile, "utf8");
  return parseDatabaseText(text);
}

async function mutateNetlifyDatabase<T>(
  mutator: (db: Database) => T | Promise<T>,
): Promise<T> {
  await ensureStorage();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const existing = await readBlobText(NETLIFY_DB_KEY);
    if (!existing) {
      throw createError({
        statusCode: 500,
        statusMessage: "db.json is missing from Netlify Blobs.",
      });
    }
    const database = parseDatabaseText(existing.text);
    const result = await mutator(database);
    const write = await writeBlobText(
      NETLIFY_DB_KEY,
      JSON.stringify(database, null, 2),
      existing.etag ? { etag: existing.etag } : undefined,
    );
    if (write.modified) return result;
    await new Promise((resolve) => setTimeout(resolve, 25 * (attempt + 1)));
  }
  throw createError({
    statusCode: 503,
    statusMessage: "数据库写入冲突，请重试。",
  });
}

export function mutateDatabase<T>(
  mutator: (db: Database) => T | Promise<T>,
): Promise<T> {
  if (isNetlifyMode()) {
    const run = queue.then(() => mutateNetlifyDatabase(mutator));
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }
  const run = queue.then(async () => {
    const database = await readDatabase();
    const result = await mutator(database);
    const tmp = `${databaseFile}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(database, null, 2), "utf8");
    await rename(tmp, databaseFile);
    return result;
  });
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}
