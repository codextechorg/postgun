import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { pool?: mysql.Pool };

// Reuse one pool across hot reloads in dev.
const pool =
  globalForDb.pool ??
  mysql.createPool({
    uri: process.env.DATABASE_URL,
    connectionLimit: 10,
    charset: "utf8mb4",
    timezone: "Z",
  });
if (!globalForDb.pool) {
  // Keep NOW() and stored datetimes in UTC regardless of the server's time zone.
  pool.pool.on("connection", (conn) => conn.query("SET time_zone = '+00:00'"));
}
if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

export const db = drizzle(pool, { schema, mode: "default" });
export { schema };
