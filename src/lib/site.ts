// Public URL of the app. Read at request time: Docker builds don't have APP_URL.
export const siteUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const site = {
  name: "Postgun",
  title: "Postgun: Mass Email Campaigns via Your Own Mailgun",
  description:
    "Import CSV or Excel lists, design emails without code, attach a file to every recipient and send thousands of campaigns through your own Mailgun account.",
};
