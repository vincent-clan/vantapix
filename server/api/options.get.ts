import type { UploadOptions } from "../../shared/types";

export default defineEventHandler(async (): Promise<UploadOptions> => {
  const db = await readDatabase();
  return {
    maxFileBytes: db.settings.maxFileBytes,
    maxBatchBytes: db.settings.maxBatchBytes,
    maxFilesPerUpload: db.settings.maxFilesPerUpload,
    thumbnailWidth: db.settings.thumbnailWidth,
    allowedFormats: [...db.settings.allowedFormats],
  };
});
