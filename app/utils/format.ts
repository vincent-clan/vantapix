import { normalizeLocale, translate, type Locale } from "~~/shared/i18n";

export function formatBytes(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const power = Math.min(
    units.length - 1,
    Math.floor(Math.log(value) / Math.log(1024)),
  );
  const amount = value / 1024 ** power;
  return `${amount >= 10 || power === 0 ? Math.round(amount) : amount.toFixed(1)} ${units[power]}`;
}

export function formatDate(value: string | null, locale: Locale = "en"): string {
  if (!value) return translate(locale, "从未");
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return translate(locale, "未知");
  return new Intl.DateTimeFormat(locale === "zh-CN" ? "zh-CN" : "en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function apiMessage(reason: unknown, fallback: string): string {
  const value = reason as {
    data?: {
      statusMessage?: string;
      message?: string;
      data?: { errors?: string[] };
    };
    statusMessage?: string;
    message?: string;
  };
  const raw =
    value?.data?.data?.errors?.[0] ||
    value?.data?.statusMessage ||
    value?.statusMessage ||
    value?.data?.message ||
    value?.message ||
    "";
  if (!raw) return fallback;
  const documentLocale = import.meta.client
    ? normalizeLocale(document.documentElement.lang)
    : null;
  return translate(documentLocale ?? "en", raw);
}
