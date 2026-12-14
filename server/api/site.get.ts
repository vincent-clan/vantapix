import type { SiteView } from "../../shared/types";
import { APP_VERSION, DEVELOPER } from "../../shared/site";

export default defineEventHandler(async (): Promise<SiteView> => {
  const db = await readDatabase();
  return {
    siteName: db.settings.siteName,
    description: db.settings.description,
    icp: db.settings.icp,
    developer: { ...DEVELOPER },
    version: APP_VERSION,
  };
});
