import { mkdirSync } from "node:fs";
import { AuralithDatabase } from "../types/backendTypes";
import { dirname } from "node:path";
import Database from "better-sqlite3";



export function createDatabase(databasePath: string) : AuralithDatabase{

    mkdirSync(dirname(databasePath), { recursive: true });

    const db = new Database(databasePath);

    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    db.pragma("busy_timeout = 5000");

    return db;

}