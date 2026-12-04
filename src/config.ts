export const config = {
  city: "اراک",
  province: "مرکزی",
  latitude: 34.0917,
  longitude: 49.6892,
  timezone: "Asia/Tehran",
  grades: "متوسطه اول و دوم",
  botToken: process.env.BOT_TOKEN ?? "",
  webhookSecret: process.env.WEBHOOK_SECRET ?? "",
  publicBaseUrl: process.env.PUBLIC_BASE_URL ?? "",
  setWebhookSecret: process.env.SET_WEBHOOK_SECRET ?? "",
  newsFeeds: (process.env.NEWS_FEEDS ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
};

export function assertRuntimeConfig(): void {
  if (!config.botToken) throw new Error("BOT_TOKEN is not configured");
  if (!config.webhookSecret) throw new Error("WEBHOOK_SECRET is not configured");
}