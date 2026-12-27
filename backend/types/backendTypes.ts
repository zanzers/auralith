import Database from "better-sqlite3";
import { initialSchema } from "../db/schema/initials";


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
] as const;