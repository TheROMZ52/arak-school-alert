type Inputs = {
  aqi?: number;
  minTemperature?: number;
  snowfallAmount?: number;
  officialClosureConfirmed?: boolean;
  diseaseNoticeConfirmed?: boolean;
};

export function estimateClosure(input: Inputs) {
  if (input.officialClosureConfirmed) {
    return { percent: 100, status: "تعطیلی رسمی اعلام شده", confidence: "اطلاعیه رسمی" };
  }

  let score = 5;
  const reasons: string[] = [];

  if (typeof input.aqi === "number") {
    if (input.aqi > 200) { score += 30; reasons.push("شاخص آلودگی بسیار بالا است"); }
    else if (input.aqi > 150) { score += 22; reasons.push("شاخص آلودگی در محدوده ناسالم است"); }
    else if (input.aqi > 100) { score += 12; reasons.push("آلودگی برای گروه‌های حساس ناسالم است"); }
    else if (input.aqi > 50) { score += 4; reasons.push("کیفیت هوا کاملاً پاک نیست"); }
  } else {
    reasons.push("داده معتبر آلودگی در دسترس نیست");
  }

  if (typeof input.minTemperature === "number" && input.minTemperature <= -10) {
    score += 12; reasons.push("دمای بسیار پایین پیش‌بینی شده است");
  } else if (typeof input.minTemperature === "number" && input.minTemperature <= -5) {
    score += 7; reasons.push("سرمای قابل توجه پیش‌بینی شده است");
  }

  if (typeof input.snowfallAmount === "number" && input.snowfallAmount >= 5) {
    score += 12; reasons.push("بارش برف قابل توجه پیش‌بینی شده است");
  } else if (typeof input.snowfallAmount === "number" && input.snowfallAmount > 0) {
    score += 5; reasons.push("بارش برف پیش‌بینی شده است");
  }

  if (input.diseaseNoticeConfirmed) {
    score += 10; reasons.push("اطلاعیه معتبر مرتبط با بیماری دریافت شده است");
  }

  return {
    percent: Math.min(score, 65),
    status: "برآورد اولیه و غیررسمی",
    confidence: "پایین؛ تا زمان جمع‌آوری سوابق و اعتبارسنجی",
    reasons
  };
}