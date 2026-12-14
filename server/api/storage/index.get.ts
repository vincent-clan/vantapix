import type { StorageStrategyView } from "../../../shared/types";

export default defineEventHandler(
  async (event): Promise<StorageStrategyView[]> => {
    await requireAdmin(event);
    const db = await readDatabase();
    return db.strategies.map((strategy) => {
      const images = db.images.filter(
        (image) => image.storageId === strategy.id,
      );
      return {
        ...strategy,
        isDefault: db.settings.storageId === strategy.id,
        imageCount: images.length,
        bytes: images.reduce((sum, image) => sum + image.size, 0),
      };
    });
  },
);
