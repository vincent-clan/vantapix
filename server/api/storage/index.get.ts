import type { StorageStrategyView } from "../../../shared/types";
import { strategyView } from "../../utils/access";

export default defineEventHandler(
  async (event): Promise<StorageStrategyView[]> => {
    await requireAdmin(event);
    const db = await readDatabase();
    return db.strategies.map((strategy) => strategyView(db, strategy));
  },
);
