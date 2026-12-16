import { readDatabase } from "../../utils/db";
import { getSessionUser, usingDefaultPassword } from "../../utils/auth";
import { avatarUrl } from "../../utils/avatar";
import type { SessionView } from "../../../shared/types";

export default defineEventHandler(async (event): Promise<SessionView> => {
  const user = await getSessionUser(event);
  const db = await readDatabase();
  return {
    authenticated: Boolean(user),
    user: user
      ? {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          avatarUrl: avatarUrl(user.avatar),
          role: user.role,
          quotaBytes: user.quotaBytes,
          storageId: user.storageId,
          storageName:
            db.strategies.find(
              (strategy) =>
                strategy.id === (user.storageId || db.settings.storageId),
            )?.name || "Local disk",
        }
      : null,
    siteName: db.settings.siteName,
    usingDefaultPassword: await usingDefaultPassword(user),
  };
});
