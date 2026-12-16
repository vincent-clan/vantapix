import type {
  Database,
  ImageRecord,
  StorageStrategyRecord,
  StorageStrategyView,
  UserRecord,
} from "../../shared/types";
import { avatarUrl } from "./avatar";

export function canManage(user: UserRecord, ownerId: string): boolean {
  return user.role === "admin" || user.id === ownerId;
}

export function visibleImages(db: Database, user: UserRecord): ImageRecord[] {
  return user.role === "admin"
    ? db.images
    : db.images.filter((image) => image.userId === user.id);
}

export function usedBytes(images: ImageRecord[]): number {
  return images.reduce((sum, image) => sum + image.size, 0);
}

export function strategyView(
  database: Database,
  strategy: StorageStrategyRecord,
): StorageStrategyView {
  const { password, ...record } = strategy;
  const images = database.images.filter(
    (image) => image.storageId === strategy.id,
  );
  return {
    ...record,
    hasPassword: Boolean(password),
    isDefault: database.settings.storageId === strategy.id,
    imageCount: images.length,
    bytes: images.reduce((sum, image) => sum + image.size, 0),
  };
}

export function formatSettings(database: Database) {
  const storage = database.strategies.find(
    (strategy) => strategy.id === database.settings.storageId,
  );
  return { ...database.settings, storageName: storage?.name || "Local disk" };
}

export function userView(
  database: Database,
  user: UserRecord,
): import("../../shared/types").UserView {
  const defaultStorage = database.strategies.find(
    (strategy) => strategy.id === database.settings.storageId,
  );
  const storage = database.strategies.find(
    (strategy) =>
      strategy.id === (user.storageId || database.settings.storageId),
  );
  const images = database.images.filter((image) => image.userId === user.id);
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: avatarUrl(user.avatar),
    role: user.role,
    active: user.active,
    quotaBytes: user.quotaBytes,
    storageId: user.storageId,
    storageName: (storage || defaultStorage)?.name || "Local disk",
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
    imageCount: images.length,
    bytes: usedBytes(images),
  };
}
