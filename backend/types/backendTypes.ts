import Database from "better-sqlite3";
import { initialSchema } from "../db/schema/initials";
import { contextSchema } from "../db/schema/context";
import { sessionsSchema } from "../db/schema/sessions";


interface Migration {
    version: number;
    name: string;
    sql: string;
}

export type AuralithDatabase = InstanceType<typeof Database>;



export const migrations: Migration[] = [
  {
    version: 1,
    name: "initial_schema",
    sql: initialSchema,
  },
  {
    version: 2,
    name: "project_context",
    sql: contextSchema,
  },
  {
    version: 3,
    name: "ai_sessions",
    sql: sessionsSchema,
  },
] as const;