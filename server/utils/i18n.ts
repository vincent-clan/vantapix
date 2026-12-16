import type { H3Event } from "h3";
import {
  LOCALE_COOKIE,
  resolveLocale,
  translate,
  type Locale,
  type MessageParams,
} from "~~/shared/i18n";

export function eventLocale(event: H3Event): Locale {
  return resolveLocale(
    getCookie(event, LOCALE_COOKIE),
    getHeader(event, "accept-language") || "",
  );
}

export function eventT(
  event: H3Event,
  source: string,
  params?: MessageParams,
): string {
  return translate(eventLocale(event), source, params);
}
