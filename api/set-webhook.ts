import type { VercelRequest, VercelResponse } from "@vercel/node";
import { config } from "../src/config";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).send("Method not allowed");
  if (!config.setWebhookSecret || req.query.secret !== config.setWebhookSecret) {
    return res.status(401).send("Unauthorized");
  }
  if (!config.botToken || !config.webhookSecret || !config.publicBaseUrl) {
    return res.status(500).send("Missing BOT_TOKEN, WEBHOOK_SECRET or PUBLIC_BASE_URL");
  }

  const url = `https://api.telegram.org/bot${config.botToken}/setWebhook`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      url: `${config.publicBaseUrl.replace(/\/$/, "")}/api/webhook`,
      secret_token: config.webhookSecret,
      allowed_updates: ["message"]
    })
  });
  const result = await response.json();
  return res.status(response.ok ? 200 : 502).json(result);
}