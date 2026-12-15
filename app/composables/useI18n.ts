import {
  LOCALE_COOKIE,
  normalizeLocale,
  resolveLocale,
  translate,
  type Locale,
} from "~~/shared/i18n";

export function useI18n() {
  const cookie = useCookie<string | null>(LOCALE_COOKIE, {
    default: () => null,
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
  const headers = import.meta.server
    ? useRequestHeaders(["accept-language"])
    : undefined;
  const locale = useState<Locale>("vantapix-locale", () => {
    const fromCookie = normalizeLocale(cookie.value);
    if (fromCookie) return fromCookie;
    if (import.meta.server) {
      return resolveLocale(null, headers?.["accept-language"] || "");
    }
    return resolveLocale(
      null,
      (import.meta.client && navigator.language) || "",
    );
  });

  function setLocale(next: Locale) {
    locale.value = next;
    cookie.value = next;
    if (import.meta.client) {
      document.documentElement.lang = next;
    }
  }

  function t(
    source: string,
    params?: Record<string, string | number>,
    context?: string,
  ): string {
    return translate(locale.value, source, params, context);
  }

  function storageLabel(name?: string | null): string {
    if (!name || name === "本地磁盘" || name === "Local disk") {
      return t("本地磁盘");
    }
    return name;
  }

  return { locale, setLocale, t, storageLabel };
}
