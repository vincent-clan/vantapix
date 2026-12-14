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

export function formatDate(value: string | null): string {
  if (!value) return "从未";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "未知";
  return new Intl.DateTimeFormat("zh-CN", {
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
  return (
    value?.data?.data?.errors?.[0] ||
    value?.data?.statusMessage ||
    value?.statusMessage ||
    value?.data?.message ||
    value?.message ||
    fallback
  );
}
