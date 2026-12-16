import { randomBytes } from "node:crypto";

export default defineEventHandler(async (event) => {
  const { user } = await requireAuth(event);
  const body = await readBody<{ name?: unknown }>(event).catch(() => null);
  const name =
    typeof body?.name === "string" ? body.name.trim().slice(0, 48) : "";
  if (!name)
    throw createError({ statusCode: 400, statusMessage: eventT(event, "相册需要一个名字。") });

  const album = await mutateDatabase((db) => {
    if (
      db.albums.some(
        (item) =>
          item.userId === user.id &&
          item.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      throw createError({
        statusCode: 409,
        statusMessage: eventT(event, "同名相册已经存在。"),
      });
    }
    const created = {
      id: randomBytes(9).toString("base64url"),
      userId: user.id,
      name,
      createdAt: new Date().toISOString(),
    };
    db.albums.push(created);
    return created;
  });

  setResponseStatus(event, 201);
  return { ...album, count: 0 };
});
