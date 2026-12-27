import { AuralithDatabase, migrations } from "../types/backendTypes";



export function runMigrations(db: AuralithDatabase): void {

    db.exec(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
    `);

    const appliedRows = db.prepare("SELECT version FROM schema_migrations").all() as Array<{ version: number }>;
    const appliedVersions = new Set(appliedRows.map((row) => row.version));


    for (const migration of migrations) {
        if (appliedVersions.has(migration.version)) {
        continue;
        }

        const applyMigration = db.transaction(() => {
        db.exec(migration.sql);

        db.prepare(`INSERT INTO schema_migrations (version, name) VALUES (?, ?)`).run(migration.version, migration.name);
        });

        applyMigration.immediate();

        console.log(
        `[Database] Applied migration ${migration.version}: ${migration.name}`
        );
    }
}