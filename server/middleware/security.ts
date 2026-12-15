import { requestProtocol } from "../utils/url";

export default defineEventHandler((event) => {
  setHeader(event, "X-Content-Type-Options", "nosniff");
  setHeader(event, "Referrer-Policy", "strict-origin-when-cross-origin");
  setHeader(event, "X-Frame-Options", "SAMEORIGIN");
  setHeader(
    event,
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  if (requestProtocol(event) === "https") {
    setHeader(
      event,
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }
});
