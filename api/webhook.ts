import type { VercelRequest, VercelResponse } from "@vercel/node";
import { Telegraf } from "telegraf";
import { config, assertRuntimeConfig } from "../src/config";
import { getAirQuality, getWeather, describeAqi, weatherCodeText } from "../src/weather";
import { getNews } from "../src/news";
import { estimateClosure } from "../src/predictor";

let bot: Telegraf | undefined;

function getBot() {
  if (bot) return bot;
  assertRuntimeConfig();
  bot = new Telegraf(config.botToken);

  bot.start(async (ctx) => ctx.reply(
    "سلام! من رادار تعطیلی مدارس اراک هستم.\n\nشهر: اراک\nمقاطع: متوسطه اول و دوم\n\nاز منوی زیر استفاده کن.",
    { reply_markup: { keyboard: [[{ text: "📊 احتمال تعطیلی" }, { text: "🌫 آلودگی هوا" }], [{ text: "🌡 وضعیت هوا" }, { text: "📰 آخرین اخبار" }]], resize_keyboard: true } }
  ));

  bot.command("about", (ctx) => ctx.reply(
    "این بات داده‌های هواشناسی و کیفیت هوا را بررسی می‌کند. درصد تعطیلی در نسخه اولیه صرفاً تخمین آزمایشی است و جایگزین اطلاعیه رسمی آموزش‌وپرورش یا استانداری نیست."
  ));

  bot.command("air", async (ctx) => {
    try {
      const air = await getAirQuality();
      const aqi = air.current?.us_aqi;
      await ctx.reply(
        `🌫 کیفیت هوای اراک\nشاخص آمریکا (US AQI): ${aqi ?? "نامشخص"}\nوضعیت: ${describeAqi(aqi)}\nPM2.5: ${air.current?.pm2_5 ?? "نامشخص"} µg/m³\nPM10: ${air.current?.pm10 ?? "نامشخص"} µg/m³\n\nمنبع: Open-Meteo Air Quality`
      );
    } catch { await ctx.reply("دریافت اطلاعات آلودگی موقتاً ممکن نیست."); }
  });

  bot.command("weather", async (ctx) => {
    try {
      const data = await getWeather();
      const c = data.current;
      await ctx.reply(
        `🌡 وضعیت هوای اراک\nدما: ${c?.temperature_2m ?? "؟"}°C\nدمای محسوس: ${c?.apparent_temperature ?? "؟"}°C\nکمینه فردا: ${data.daily?.temperature_2m_min?.[1] ?? "؟"}°C\nبیشینه فردا: ${data.daily?.temperature_2m_max?.[1] ?? "؟"}°C\nبارش برف فردا: ${data.daily?.snowfall_sum?.[1] ?? "؟"} mm\nوضعیت: ${weatherCodeText(c?.weather_code)}\n\nمنبع: Open-Meteo`
      );
    } catch { await ctx.reply("دریافت اطلاعات هواشناسی موقتاً ممکن نیست."); }
  });

  bot.command("news", async (ctx) => {
    try {
      const items = await getNews();
      if (!items.length) return ctx.reply("هنوز منبع RSS در تنظیمات بات ثبت نشده یا خبری دریافت نشده است.");
      await ctx.reply(items.map((item, index) => `${index + 1}. ${item.title}\n${item.link}`).join("\n\n"));
    } catch { await ctx.reply("دریافت اخبار موقتاً ممکن نیست."); }
  });

  bot.command("report", async (ctx) => {
    await ctx.reply("در حال جمع‌آوری داده‌های هوا و آلودگی اراک...");
    try {
      const [weather, air] = await Promise.all([getWeather(), getAirQuality()]);
      const aqi = air.current?.us_aqi;
      const minTemp = weather.daily?.temperature_2m_min?.[1];
      const snow = weather.daily?.snowfall_sum?.[1];
      const estimate = estimateClosure({
        aqi,
        minTemperature: minTemp,
        snowProbability: typeof snow === "number" && snow > 0 ? 60 : 0
      });
      await ctx.reply(
        `📊 گزارش رادار تعطیلی اراک\nمقاطع: متوسطه اول و دوم\n\n🌫 شاخص هوا: ${aqi ?? "نامشخص"} (${describeAqi(aqi)})\n🌡 کمینه دمای فردا: ${minTemp ?? "نامشخص"}°C\n❄️ برف پیش‌بینی‌شده: ${snow ?? "نامشخص"} mm\n\n🔎 برآورد اولیه: ${estimate.percent}٪\nوضعیت: ${estimate.status}\nاطمینان: ${estimate.confidence}\n\nدلایل:\n${estimate.reasons?.map((reason) => "• " + reason).join("\n") ?? "• تعطیلی رسمی اعلام شده است"}\n\n⚠️ این عدد پیش‌بینی رسمی نیست. تا اعلام مرجع رسمی، وضعیت مدارس قطعی محسوب نمی‌شود.\nمنابع داده: Open-Meteo`
      );
    } catch { await ctx.reply("ساخت گزارش موقتاً ممکن نیست؛ کمی بعد دوباره تلاش کن."); }
  });

  bot.hears("🌫 آلودگی هوا", (ctx) => ctx.reply("برای مشاهده آلودگی دستور /air را بفرست."));
  bot.hears("🌡 وضعیت هوا", (ctx) => ctx.reply("برای مشاهده هواشناسی دستور /weather را بفرست."));
  bot.hears("📰 آخرین اخبار", (ctx) => ctx.reply("برای مشاهده اخبار دستور /news را بفرست."));
  bot.hears("📊 احتمال تعطیلی", (ctx) => ctx.reply("برای دریافت گزارش دستور /report را بفرست."));

  return bot;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).send("Method not allowed");
  const supplied = req.headers["x-telegram-bot-api-secret-token"];
  if (supplied !== config.webhookSecret) return res.status(401).send("Unauthorized");
  try {
    await getBot().handleUpdate(req.body);
    return res.status(200).send("OK");
  } catch (error) {
    console.error("Telegram webhook error", error);
    return res.status(500).send("Webhook failed");
  }
}