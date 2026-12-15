import type { Store } from "@netlify/blobs";
import { getStore } from "@netlify/blobs";

export const NETLIFY_DB_KEY = "db.json";
export const NETLIFY_AVATARS_PREFIX = "avatars";
export const NETLIFY_DEFAULT_PREFIX = "uploads";

let cachedStore: Store | null = null;
let cachedStoreName = "";

function storeName(): string {
  return (process.env.VANTAPIX_BLOBS_STORE || "vantapix").trim() || "vantapix";
}

function readBlobsContext(): Record<string, unknown> | null {
  const raw = process.env.NETLIFY_BLOBS_CONTEXT;
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(raw, "base64").toString("utf8"),
    );
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function blobConsistency(): "strong" | "eventual" {
  const explicit = (process.env.VANTAPIX_BLOBS_CONSISTENCY || "")
    .trim()
    .toLowerCase();
  if (explicit === "eventual") return "eventual";
  if (explicit === "strong") return "strong";
  // Strong reads need the runtime's uncached edge endpoint. Older context
  // shapes only provide edgeURL, where Blobs supports eventual reads.
  const context = readBlobsContext();
  if (context && !context.uncachedEdgeURL) return "eventual";
  return "strong";
}

export function blobStore(): Store {
  const name = storeName();
  if (!cachedStore || cachedStoreName !== name) {
    cachedStore = getStore({ name, consistency: blobConsistency() });
    cachedStoreName = name;
  }
  return cachedStore;
}

export function safeBlobPrefix(value: string): string {
  const normalized = value.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
  const parts = normalized
    .split("/")
    .map((part) => part.trim())
    .filter((part) => part && part !== "." && part !== "..");
  return parts.join("/") || NETLIFY_DEFAULT_PREFIX;
}

export function blobImageKey(root: string, filename: string): string {
  return `${safeBlobPrefix(root)}/${filename}`;
}

export function blobAvatarKey(filename: string): string {
  return `${NETLIFY_AVATARS_PREFIX}/${filename}`;
}

export async function readBlobText(
  key: string,
): Promise<{ text: string; etag?: string } | null> {
  const result = await blobStore().getWithMetadata(key, {
    type: "text",
    consistency: "strong",
  });
  if (!result) return null;
  return { text: result.data, etag: result.etag };
}

export async function readBlobBuffer(key: string): Promise<Buffer | null> {
  const result = await blobStore().get(key, {
    type: "arrayBuffer",
    consistency: "strong",
  });
  return result ? Buffer.from(result) : null;
}

export async function readBlobSize(key: string): Promise<number | null> {
  const result = await blobStore().getMetadata(key, {
    consistency: "strong",
  });
  if (!result) return null;
  const size = result.metadata?.size;
  return typeof size === "number" && Number.isFinite(size) ? size : null;
}

function toArrayBuffer(data: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  return copy.buffer;
}

export async function writeBlobFile(
  key: string,
  data: Uint8Array,
): Promise<void> {
  await blobStore().set(key, toArrayBuffer(data), {
    metadata: { size: data.byteLength },
  });
}

export async function writeBlobText(
  key: string,
  text: string,
  condition?: { etag?: string; onlyIfNew?: boolean },
): Promise<{ modified: boolean }> {
  const options = condition?.etag
    ? { onlyIfMatch: condition.etag }
    : condition?.onlyIfNew
      ? { onlyIfNew: true }
      : undefined;
  return blobStore().set(key, text, options);
}

export async function deleteBlobFile(key: string): Promise<void> {
  await blobStore().delete(key);
}
