export type UserRole = "admin" | "user";
export type ConsoleView =
  | "dashboard"
  | "library"
  | "albums"
  | "users"
  | "storage"
  | "settings"
  | "tokens"
  | "account"
  | "about";
export type StorageDriver = "local" | "netlify" | "sftp" | "webdav";
export type StorageMode = "local" | "netlify";

export interface UserRecord {
  id: string;
  username: string;
  displayName: string;
  avatar: string | null;
  passwordHash: string;
  role: UserRole;
  active: boolean;
  quotaBytes: number | null;
  storageId: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface StorageStrategyRecord {
  id: string;
  name: string;
  driver: StorageDriver;
  root: string;
  publicBase: string | null;
  createdAt: string;
  host: string | null;
  port: number | null;
  username: string | null;
  password: string | null;
  url: string | null;
}

export interface SettingsRecord {
  siteName: string;
  siteUrl: string;
  description: string;
  icp: string;
  registrationEnabled: boolean;
  maxFileBytes: number;
  maxBatchBytes: number;
  maxFilesPerUpload: number;
  thumbnailWidth: number;
  allowedFormats: string[];
  storageId: string;
}

export interface ImageRecord {
  id: string;
  userId: string;
  storageId: string;
  name: string;
  filename: string;
  thumb: string;
  mime: string;
  size: number;
  width: number;
  height: number;
  albumId: string | null;
  createdAt: string;
}

export interface AlbumRecord {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
}

export interface TokenRecord {
  id: string;
  userId: string;
  name: string;
  prefix: string;
  hash: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface Database {
  version: 2;
  users: UserRecord[];
  images: ImageRecord[];
  albums: AlbumRecord[];
  tokens: TokenRecord[];
  strategies: StorageStrategyRecord[];
  settings: SettingsRecord;
}

export interface ImageView extends ImageRecord {
  url: string;
  thumbUrl: string;
  ownerName?: string;
  storageName?: string;
}

export interface AlbumView extends AlbumRecord {
  count: number;
}

export interface TokenView {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface UserView {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
  active: boolean;
  quotaBytes: number | null;
  storageId: string | null;
  storageName: string | null;
  createdAt: string;
  lastLoginAt: string | null;
  imageCount: number;
  bytes: number;
}

export interface SessionUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
  quotaBytes: number | null;
  storageId: string | null;
  storageName: string;
}

export interface SessionView {
  authenticated: boolean;
  user: SessionUser | null;
  siteName: string;
  usingDefaultPassword: boolean;
}

export interface StorageStrategyView
  extends Omit<StorageStrategyRecord, "password"> {
  hasPassword: boolean;
  isDefault: boolean;
  imageCount: number;
  bytes: number;
}

export interface SettingsView extends SettingsRecord {
  storageName: string;
}

export interface UploadOptions {
  maxFileBytes: number;
  maxBatchBytes: number;
  maxFilesPerUpload: number;
  thumbnailWidth: number;
  allowedFormats: string[];
}

export interface SiteView {
  siteName: string;
  description: string;
  icp: string;
  storageMode: StorageMode;
  registrationEnabled: boolean;
  developer: {
    name: string;
    url: string;
  };
  version: string;
}

export interface StatsView {
  images: number;
  albums: number;
  tokens: number;
  users: number;
  strategies: number;
  bytes: number;
  latest: string | null;
  quotaBytes: number | null;
}

export interface Paged<T> {
  items: T[];
  total: number;
}

export interface ToastItem {
  id: number;
  text: string;
  tone?: "ok" | "error";
}
