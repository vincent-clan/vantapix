import type { ImageView } from "../../../shared/types";
import { publicImage } from "../../utils/storage";
import { requestOrigin } from "../../utils/url";

export default defineEventHandler(async (event) => {
  const { user } = await requireAuth(event);
  const db = await readDatabase();
  const query = getQuery(event);
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 24));
  const search = String(query.search || "")
    .trim()
    .toLowerCase();
  const album = String(query.album || "all");
  const order = String(query.order || "new");

  let items =
    user.role === "admin"
      ? db.images
      : db.images.filter((image) => image.userId === user.id);
  if (search) {
    items = items.filter((image) => image.name.toLowerCase().includes(search));
  }
  if (album === "none") {
    items = items.filter((image) => !image.albumId);
  } else if (album !== "all") {
    items = items.filter((image) => image.albumId === album);
  }
  items = [...items].sort((a, b) =>
    order === "old"
      ? a.createdAt.localeCompare(b.createdAt)
      : b.createdAt.localeCompare(a.createdAt),
  );

  const total = items.length;
  const start = (page - 1) * limit;
  const origin = requestOrigin(event);
  const users = new Map(
    db.users.map((item) => [item.id, item.displayName || item.username]),
  );
  const strategies = new Map(db.strategies.map((item) => [item.id, item.name]));
  const views: ImageView[] = items.slice(start, start + limit).map((image) => ({
    ...publicImage(
      image,
      db.strategies.find((strategy) => strategy.id === image.storageId),
      origin,
      db.settings.siteUrl,
    ),
    ownerName: users.get(image.userId) || "unknown",
    storageName: strategies.get(image.storageId) || "Local disk",
  }));
  return { items: views, total, page, limit };
});
