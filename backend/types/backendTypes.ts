import Database from "better-sqlite3";
import { initialSchema } from "../db/schema/initials";
import { contextSchema } from "../db/schema/context";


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
] as const;