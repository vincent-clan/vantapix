import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { resolveImageFile } from "../../utils/storage";

export default defineEventHandler(async (event) => {
  const file = await resolveImageFile(event);
  setHeader(event, "Content-Type", mimeFor(file.name));
  setHeader(event, "Content-Length", file.size);
  setHeader(event, "Cache-Control", "public, max-age=31536000, immutable");
  setHeader(event, "X-Content-Type-Options", "nosniff");
  if (file.data) return sendStream(event, Readable.from([file.data]));
  return sendStream(event, createReadStream(file.path!));
});
