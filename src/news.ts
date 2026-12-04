import { XMLParser } from "fast-xml-parser";
import { config } from "./config";

export type NewsItem = { title: string; link: string; published?: string; source: string };

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });

export async function getNews(limit = 8): Promise<NewsItem[]> {
  const feeds = await Promise.allSettled(config.newsFeeds.map(async (url) => {
    const response = await fetch(url, { headers: { "user-agent": "ArakSchoolAlert/0.1" } });
    if (!response.ok) throw new Error(`RSS error: ${response.status}`);
    const xml = await response.text();
    const parsed = parser.parse(xml);
    const channel = parsed.rss?.channel ?? parsed.feed ?? {};
    const rawItems = channel.item ?? channel.entry ?? [];
    const items = Array.isArray(rawItems) ? rawItems : [rawItems];
    return items.map((item: any) => ({
      title: String(item.title?.["#text"] ?? item.title ?? "بدون عنوان"),
      link: String(item.link?.["@_href"] ?? item.link ?? item.guid ?? ""),
      published: String(item.pubDate ?? item.published ?? item.updated ?? ""),
      source: new URL(url).hostname
    }));
  }));

  return feeds.flatMap((result) => result.status === "fulfilled" ? result.value : [])
    .filter((item) => item.title && item.link.startsWith("http"))
    .slice(0, limit);
}