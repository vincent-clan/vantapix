import type { UserView } from "../../../shared/types";
import { userView } from "../../utils/access";

export default defineEventHandler(async (event): Promise<UserView[]> => {
  await requireAdmin(event);
  const db = await readDatabase();
  return db.users
    .map((user) => userView(db, user))
    .sort((a, b) => {
      if (a.role !== b.role) return a.role === "admin" ? -1 : 1;
      return a.createdAt.localeCompare(b.createdAt);
    });
});
