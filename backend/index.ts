
import { join } from "node:path";

import { config } from "./core/config.js";
import { ProjectService } from "./modules/projects/project.service.js";
import { createDatabase } from "./db/connection.js";
import { runMigrations } from "./db/migrations.js";

const dataDirectory = config.AURALITH_DATA_DIR?.trim() || join(process.cwd(), "data");

const databasePath = join(dataDirectory, "auralith.db");

const db = createDatabase(databasePath);

try {
  runMigrations(db);

  const projectService = new ProjectService(db);
  const projects = projectService.list();

  console.log("[Auralith] Backend initialized.");
  console.log(`[Auralith] Database ready: ${databasePath}`);
  console.log(`[Auralith] Registered projects: ${projects.length}`);
} catch (error) {
  console.error("[Auralith] Backend initialization failed:", error);
  process.exitCode = 1;
} finally {
  db.close();
}

