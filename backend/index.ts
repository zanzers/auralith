
import { join } from "node:path";

import { config } from "./core/config.js";
import { createDatabase } from "./db/connection.js";
import { runMigrations } from "./db/migrations.js";


const dataDirectory = config.AURALITH_DATA_DIR?.trim() || join(process.cwd(), "data");
const databasePath = join(dataDirectory, "auralith.db");
const db = createDatabase(databasePath);



try {
  runMigrations(db);

  console.log("[Auralith] Backend initialized.");
  console.log(`[Auralith] Database ready: ${databasePath}`);
} finally {
  db.close();
}