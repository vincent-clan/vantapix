import type { SettingsView } from "../../../shared/types";
import { formatSettings } from "../../utils/access";

export default defineEventHandler(async (event): Promise<SettingsView> => {
  await requireAdmin(event);
  const db = await readDatabase();
  return formatSettings(db);
});
