import { config } from "./config";

type Json = Record<string, any>;

async function getJson(url: string): Promise<Json> {
  const response = await fetch(url, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`Upstream API error: ${response.status}`);
  return response.json() as Promise<Json>;
}

export async function getWeather() {
  const params = new URLSearchParams({
    latitude: String(config.latitude),
    longitude: String(config.longitude),
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,wind_speed_10m",
    daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max,snowfall_sum",
    timezone: config.timezone,
    forecast_days: "2"
  });
  const data = await getJson(`https://api.open-meteo.com/v1/forecast?${params}`);
  return { current: data.current, daily: data.daily, units: data.current_units };
}

export async function getAirQuality() {
  const params = new URLSearchParams({
    latitude: String(config.latitude),
    longitude: String(config.longitude),
    current: "pm10,pm2_5,us_aqi,us_aqi_pm2_5,us_aqi_pm10",
    hourly: "pm10,pm2_5,us_aqi",
    timezone: config.timezone,
    forecast_days: "1"
  });
  const data = await getJson(`https://air-quality-api.open-meteo.com/v1/air-quality?${params}`);
  return { current: data.current, units: data.current_units };
}

export function describeAqi(aqi?: number): string {
  if (typeof aqi !== "number") return "نامشخص";
  if (aqi <= 50) return "پاک";
  if (aqi <= 100) return "قابل‌قبول";
  if (aqi <= 150) return "ناسالم برای گروه‌های حساس";
  if (aqi <= 200) return "ناسالم";
  if (aqi <= 300) return "بسیار ناسالم";
  return "خطرناک";
}

export function weatherCodeText(code?: number): string {
  const labels: Record<number, string> = {
    0: "آسمان صاف", 1: "عمدتاً صاف", 2: "نیمه‌ابری", 3: "ابری",
    45: "مه", 48: "مه یخ‌زده", 51: "نم‌نم باران سبک",
    53: "نم‌نم باران", 55: "نم‌نم باران شدید",
    61: "باران سبک", 63: "باران", 65: "باران شدید",
    71: "برف سبک", 73: "برف", 75: "برف شدید",
    80: "رگبار باران", 81: "رگبار", 82: "رگبار شدید",
    85: "رگبار برف", 86: "رگبار برف شدید",
    95: "رعدوبرق", 96: "رعدوبرق و تگرگ", 99: "رعدوبرق و تگرگ شدید"
  };
  return typeof code === "number" ? (labels[code] ?? "نامشخص") : "نامشخص";
}