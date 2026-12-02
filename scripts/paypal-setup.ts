// Creates the Pro product and monthly plan in PayPal and prints the plan id for .env.
// Usage: PAYPAL_ENV=sandbox npm run paypal:setup
import "dotenv/config";
import { createProductAndMonthlyPlan } from "../src/lib/paypal";
import { PLANS } from "../src/lib/plans";

createProductAndMonthlyPlan(PLANS.pro.priceMonthlyUsd)
  .then(({ productId, planId }) => {
    console.log(`PayPal env: ${process.env.PAYPAL_ENV === "live" ? "live" : "sandbox"}`);
    console.log(`Product: ${productId}`);
    console.log(`Add to .env:\nPAYPAL_PLAN_PRO=${planId}`);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
