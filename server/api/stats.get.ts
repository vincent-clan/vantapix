import type { StatsView } from "../../shared/types";
import { usedBytes, visibleImages } from "../utils/access";

export default defineEventHandler(async (event): Promise<StatsView> => {
  const { user } = await requireAuth(event);
  const db = await readDatabase();
  const images = visibleImages(db, user);
  const albums =
    user.role === "admin"
      ? db.albums
      : db.albums.filter((album) => album.userId === user.id);
  const tokens =
    user.role === "admin"
      ? db.tokens.length
      : db.tokens.filter((token) => token.userId === user.id).length;
  return {
    images: images.length,
    albums: albums.length,
    tokens,
    users: user.role === "admin" ? db.users.length : 0,
    strategies: user.role === "admin" ? db.strategies.length : 1,
    bytes: usedBytes(images),
    latest: images.reduce<string | null>(
      (latest, image) =>
        !latest || image.createdAt > latest ? image.createdAt : latest,
      null,
    ),
    quotaBytes: user.quotaBytes,
  };
});
