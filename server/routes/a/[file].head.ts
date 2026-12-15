import { resolveAvatarFile } from "../../utils/avatar";

export default defineEventHandler(async (event) => {
  const file = await resolveAvatarFile(event);
  setHeader(event, "Content-Type", "image/webp");
  setHeader(event, "Content-Length", file.info.size);
  setHeader(event, "Cache-Control", "public, max-age=31536000, immutable");
  setHeader(event, "X-Content-Type-Options", "nosniff");
  setResponseStatus(event, 200);
  return "";
});
