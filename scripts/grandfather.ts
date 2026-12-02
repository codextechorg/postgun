// One-off, hosted instance only: when billing launches, give every existing free user Pro for a while
// so nobody's running campaigns break. Run ONCE at launch:
//   npm run billing:grandfather -- 60      (days, default 60)
// Self-hosted installs never need this (billing is off, nothing is limited).
import "dotenv/config";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "../src/db";

async function main() {
  const days = Number(process.argv[2] ?? 60);
  if (!Number.isFinite(days) || days <= 0) throw new Error("Days must be a positive number");
  const until = new Date(Date.now() + days * 86_400_000);
  const [res] = (await db
    .update(schema.users)
    .set({ plan: "pro", planSource: "admin", planExpiresAt: until })
    .where(and(eq(schema.users.plan, "free"), isNull(schema.users.planSource)))) as unknown as [{ affectedRows: number }];
  console.log(`Granted Pro until ${until.toISOString().slice(0, 10)} to ${res.affectedRows} existing users.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
