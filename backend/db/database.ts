import { config } from '../core/config'
import { mkdirSync } from 'node:fs'
import Database from 'better-sqlite3';
import path from 'node:path';

export default function openDatabase(dir = config.AURALITH_DATA_DIR || ".data") {

    mkdirSync(dir, { recursive: true});
    const db = new Database(path.join(dir, "auralith.db"));

    db.pragma("journal_mode = WAL");
    db.pragma("foriegn_keys = ON");

    return db;
}


