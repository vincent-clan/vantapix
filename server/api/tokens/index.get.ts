export default defineEventHandler(async (event) => {
  const { user } = await requireAuth(event);
  const db = await readDatabase();
  return db.tokens
    .filter((token) => token.userId === user.id)
    .map(({ hash: _hash, userId: _userId, ...token }) => token)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
});
