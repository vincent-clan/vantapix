export default defineEventHandler(async (event) => {
  const { user } = await requireAuth(event);
  const db = await readDatabase();
  const albums =
    user.role === "admin"
      ? db.albums
      : db.albums.filter((album) => album.userId === user.id);
  return albums
    .map((album) => ({
      ...album,
      count: db.images.filter(
        (image) =>
          image.albumId === album.id &&
          (user.role === "admin" || image.userId === user.id),
      ).length,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
});
