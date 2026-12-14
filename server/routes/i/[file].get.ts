import { createReadStream } from "node:fs";

export default defineEventHandler(async (event) => {
  const file = await resolveImageFile(event);
  setHeader(event, "Content-Type", mimeFor(file.name));
  setHeader(event, "Content-Length", file.info.size);
  setHeader(event, "Cache-Control", "public, max-age=31536000, immutable");
  setHeader(event, "X-Content-Type-Options", "nosniff");
  return sendStream(event, createReadStream(file.path));
});
