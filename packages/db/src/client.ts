import type { ExtractTablesWithRelations } from "drizzle-orm";
import type { NeonQueryResultHKT } from "drizzle-orm/neon-serverless";
import type { PgTransaction } from "drizzle-orm/pg-core";
import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";

import * as schema from "./schema";

if (!process.env.POSTGRES_URL) {
  throw new Error("Missing process.env.POSTGRES_URL");
}

// Local Postgres: route the driver through scripts/ws-proxy.mjs.
// POSTGRES_WS_PROXY (e.g. "ws-proxy:5433" in Docker) overrides the proxy address.
const wsProxy = process.env.POSTGRES_WS_PROXY;
if (
  wsProxy ||
  ["localhost", "127.0.0.1"].includes(new URL(process.env.POSTGRES_URL).hostname)
) {
  neonConfig.wsProxy = (host, port) =>
    `${wsProxy ?? `${host}:5433`}/v1?address=${host}:${port}`;
  neonConfig.useSecureWebSocket = false;
  neonConfig.pipelineTLS = false;
  neonConfig.pipelineConnect = false;
}

const pool = new Pool({ connectionString: process.env.POSTGRES_URL });

export const db = drizzle({ client: pool, schema, casing: "snake_case" });

export type Schema = typeof schema;

export type Database = typeof db;

export type Transaction = PgTransaction<
  NeonQueryResultHKT,
  Schema,
  ExtractTablesWithRelations<Schema>
>;
