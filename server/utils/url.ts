import type { H3Event } from "h3";

function firstHeader(event: H3Event, name: string): string {
  return (getHeader(event, name) || "").split(",")[0]?.trim() || "";
}

export function requestProtocol(event: H3Event): "http" | "https" {
  const forwarded = firstHeader(event, "x-forwarded-proto").toLowerCase();
  if (forwarded === "https" || forwarded === "http") return forwarded;
  const url = getRequestURL(event);
  if (url.protocol === "https:") return "https";
  if (process.env.NETLIFY === "true") return "https";
  return "http";
}

export function requestOrigin(event: H3Event): string {
  const forwardedHost = firstHeader(event, "x-forwarded-host");
  const host =
    forwardedHost ||
    firstHeader(event, "host") ||
    getRequestURL(event).host;
  const envBase = (
    process.env.DEPLOY_PRIME_URL ||
    process.env.URL ||
    ""
  ).replace(/\/+$/, "");
  // Nitro's Netlify preset passes a relative URL to the local handler, so the
  // host can fall back to localhost inside the function. Prefer Netlify's
  // built-in deploy URL in that case.
  const loopback = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host);
  if (!host || loopback) return envBase || (host ? `${requestProtocol(event)}://${host}` : "");
  return `${requestProtocol(event)}://${host}`;
}

export function clientIp(event: H3Event): string {
  const netlifyIp = firstHeader(event, "x-nf-client-connection-ip");
  if (netlifyIp) return netlifyIp;
  return getRequestIP(event, { xForwardedFor: true }) || "local";
}
