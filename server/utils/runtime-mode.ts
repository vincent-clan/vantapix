import type { StorageMode } from "../../shared/types";

const DEFAULT_SESSION_SECRET = "dev-only-change-this-secret";
const DEFAULT_TOKEN_PEPPER = "dev-only-token-pepper";
const DEPLOY_PLACEHOLDER_SESSION =
  "replace-with-a-long-random-session-secret-at-least-32-chars";
const DEPLOY_PLACEHOLDER_PEPPER =
  "replace-with-a-long-random-token-pepper-at-least-32-chars";
const DEPLOY_PLACEHOLDER_PASSWORD = "change-this-password";
const MIN_SECRET_LENGTH = 32;
const MIN_ADMIN_PASSWORD_LENGTH = 8;

// Netlify Functions limit synchronous request bodies to 6 MB. Keep a margin for
// the multipart envelope and JSON responses.
export const NETLIFY_MAX_REQUEST_BYTES = 6 * 1024 * 1024;
export const NETLIFY_SAFE_UPLOAD_BYTES = 5 * 1024 * 1024;

export function storageMode(): StorageMode {
  const configured = (process.env.VANTAPIX_STORAGE_MODE || "")
    .trim()
    .toLowerCase();
  if (configured === "local" || configured === "netlify") return configured;
  return process.env.NETLIFY === "true" ? "netlify" : "local";
}

export function isNetlifyMode(): boolean {
  return storageMode() === "netlify";
}

export function assertNetlifySecrets(): void {
  if (!isNetlifyMode()) return;
  const session = String(process.env.VANTAPIX_SESSION_SECRET || "");
  const pepper = String(process.env.VANTAPIX_API_TOKEN_PEPPER || "");
  const weak = (value: string, fallback: string, placeholder: string) =>
    !value ||
    value === fallback ||
    value === placeholder ||
    value.length < MIN_SECRET_LENGTH;
  if (
    weak(session, DEFAULT_SESSION_SECRET, DEPLOY_PLACEHOLDER_SESSION) ||
    weak(pepper, DEFAULT_TOKEN_PEPPER, DEPLOY_PLACEHOLDER_PEPPER)
  ) {
    throw createError({
      statusCode: 500,
      statusMessage:
        "Netlify 部署缺少安全密钥：请设置 VANTAPIX_SESSION_SECRET 和 VANTAPIX_API_TOKEN_PEPPER（各至少 32 个字符）后重新部署。",
    });
  }
}

export function assertNetlifyAdminPassword(password: string): void {
  if (!isNetlifyMode()) return;
  if (
    !password ||
    password === "vantapix-demo" ||
    password === DEPLOY_PLACEHOLDER_PASSWORD ||
    password.length < MIN_ADMIN_PASSWORD_LENGTH
  ) {
    throw createError({
      statusCode: 500,
      statusMessage:
        "Netlify 首次启动需要设置 VANTAPIX_ADMIN_PASSWORD（至少 8 个字符，不能使用默认值）后重新部署。",
    });
  }
}
