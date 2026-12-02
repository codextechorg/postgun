// Grant or revoke admin access. Admin is a database role, never an email allowlist.
//   npm run admin:grant -- you@example.com
//   npm run admin:revoke -- you@example.com
import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, schema } from "../src/db";

async function main() {
  const [mode, rawEmail] = process.argv.slice(2);
  if ((mode !== "grant" && mode !== "revoke") || !rawEmail) {
    console.error("Usage: tsx scripts/admin.ts <grant|revoke> <email>");
    process.exit(1);
  }
  const email = rawEmail.toLowerCase().trim();
  const [user] = await db.select({ id: schema.users.id, role: schema.users.role }).from(schema.users).where(eq(schema.users.email, email));
  if (!user) {
    console.error(`No account with email ${email}. Register it in the app first.`);
    process.exit(1);
  }
  const role = mode === "grant" ? "admin" : "user";
  await db.update(schema.users).set({ role }).where(eq(schema.users.id, user.id));
  await db.insert(schema.adminActions).values({ adminId: user.id, targetUserId: user.id, action: `cli_${mode}`, detail: null });
  console.log(`${email} is now ${role === "admin" ? "an admin" : "a regular user"}.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
