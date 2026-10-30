import "dotenv/config";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";

async function main() {
  const url = new URL(process.env.DATABASE_URL!);
  const database = url.pathname.slice(1);

  // Create the database on first boot so a fresh MariaDB works out of the box.
  const bootstrapUrl = new URL(url);
  bootstrapUrl.pathname = "/";
  // Skipped quietly when the user lacks CREATE rights (the database then already exists).
  try {
    const bootstrap = await mysql.createConnection({ uri: bootstrapUrl.toString() });
    await bootstrap.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    await bootstrap.end();
  } catch (err) {
    console.warn(`Could not create database ${database}: ${(err as Error).message}`);
  }

  const connection = await mysql.createConnection({ uri: url.toString() });
  await migrate(drizzle(connection), { migrationsFolder: "./drizzle" });
  await connection.end();
  console.log("Migrations applied");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
