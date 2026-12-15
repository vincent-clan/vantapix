import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { resolveAvatarFile } from "../../utils/avatar";

export default defineEventHandler(async (event) => {
  const file = await resolveAvatarFile(event);
  setHeader(event, "Content-Type", "image/webp");
  setHeader(event, "Content-Length", file.size);
  setHeader(event, "Cache-Control", "public, max-age=31536000, immutable");
  setHeader(event, "X-Content-Type-Options", "nosniff");
  if (file.data) return sendStream(event, Readable.from([file.data]));
  return sendStream(event, createReadStream(file.path!));
});
