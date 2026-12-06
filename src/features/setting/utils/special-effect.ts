import type {
  SpecialEffectConfig,
  SpecialEffectIntensity,
  SpecialEffectType,
} from "../types/setting.types.ts";

export interface ResolvedSpecialEffect {
  effectType: SpecialEffectType;
  intensity: SpecialEffectIntensity;
  showGreetingBanner: boolean;
  badge: string;
  title: string;
  message: string;
  dismissKey: string;
}

const DEFAULT_GREETINGS: Record<
  SpecialEffectType,
  {
    badgeVi: string;
    badgeEn: string;
    titleVi: string;
    titleEn: string;
    messageVi: string;
    messageEn: string;
  }
> = {
  tet: {
    badgeVi: "CHÚC MỪNG NĂM MỚI",
    badgeEn: "HAPPY NEW YEAR",
    titleVi: "Xuân An Khang — Vạn Sự Như Ý",
    titleEn: "Happy Lunar New Year — Prosperity & Peace",
    messageVi:
      "Trường Kỹ thuật và Công nghệ – Trường Đại học Vinh kính chúc Quý Thầy Cô, Sinh viên và Đối tác năm mới Sức khỏe, Hạnh phúc và Thành công.",
    messageEn:
      "College of Engineering and Technology – Vinh University wishes Faculty, Students and Partners a joyful and prosperous New Year.",
  },
  noel: {
    badgeVi: "GIÁNG SINH AN LÀNH",
    badgeEn: "MERRY CHRISTMAS",
    titleVi: "Chúc Mừng Giáng Sinh An Lành & Ấm Áp",
    titleEn: "Wishing You a Peaceful & Warm Christmas",
    messageVi:
      "Kính chúc Quý Thầy Cô và các bạn Sinh viên một mùa Giáng sinh an lành, hạnh phúc và tràn đầy năng lượng tích cực.",
    messageEn:
      "Wishing our Faculty and Students a peaceful, joyful and inspiring holiday season.",
  },
  teachers_day: {
    badgeVi: "TRI ÂN NHÀ GIÁO 20/11",
    badgeEn: "VIETNAMESE TEACHERS' DAY",
    titleVi: "Chào Mừng Ngày Nhà Giáo Việt Nam 20/11",
    titleEn: "Happy Vietnamese Teachers' Day 20/11",
    messageVi:
      "Trân trọng tri ân các thế hệ Nhà giáo Trường Kỹ thuật và Công nghệ – Trường Đại học Vinh vì sự nghiệp trồng người cao quý.",
    messageEn:
      "With deepest gratitude to generations of Educators at the College of Engineering and Technology – Vinh University.",
  },
  celebration: {
    badgeVi: "SỰ KIỆN KỶ NIỆM",
    badgeEn: "SPECIAL CELEBRATION",
    titleVi: "Nhiệt Liệt Chào Mừng Sự Kiện Kỷ Niệm Trọng Đại",
    titleEn: "Celebrating Our Milestone Event",
    messageVi:
      "Tự hào truyền thống xây dựng, đổi mới và phát triển bền vững của Trường Kỹ thuật và Công nghệ – Trường Đại học Vinh.",
    messageEn:
      "Proudly celebrating excellence and innovation at the College of Engineering and Technology – Vinh University.",
  },
};

const LUNAR_TET_WINDOWS: [string, string][] = [
  ["2026-02-14", "2026-02-22"],
  ["2027-02-03", "2027-02-11"],
  ["2028-01-24", "2028-02-01"],
  ["2029-02-10", "2029-02-18"],
  ["2030-01-31", "2030-02-08"],
];

function getVietnamDateString(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function detectAutoHoliday(isoDate: string): SpecialEffectType | null {
  const monthDay = isoDate.slice(5);
  if (monthDay >= "01-01" && monthDay <= "01-03") return "tet";
  if (LUNAR_TET_WINDOWS.some(([start, end]) => isoDate >= start && isoDate <= end)) {
    return "tet";
  }
  if (monthDay >= "11-17" && monthDay <= "11-21") return "teachers_day";
  if (monthDay >= "12-20" && monthDay <= "12-26") return "noel";
  if (monthDay >= "08-31" && monthDay <= "09-03") return "celebration";
  return null;
}

function isHomePathname(pathname: string, locale: string): boolean {
  const clean = pathname.replace(/\/+$/, "") || "/";
  return clean === "/" || clean === `/${locale}`;
}

export function resolveActiveSpecialEffect(
  config: SpecialEffectConfig | null | undefined,
  options: { pathname?: string; locale?: string; now?: Date } = {},
): ResolvedSpecialEffect | null {
  if (!config || config.mode === "off") {
    return null;
  }

  const locale = options.locale === "en" ? "en" : "vi";
  const pathname = options.pathname || "/";
  if (config.home_only && !isHomePathname(pathname, locale)) {
    return null;
  }

  let activeType: SpecialEffectType | null = null;
  const today = getVietnamDateString(options.now ?? new Date());

  if (config.mode === "manual") {
    activeType = config.effect_type;
  } else if (config.mode === "scheduled") {
    const hasRange = Boolean(config.start_date || config.end_date);
    const inRange =
      hasRange &&
      (!config.start_date || today >= config.start_date) &&
      (!config.end_date || today <= config.end_date);
    if (inRange) {
      activeType = config.effect_type;
    } else if (config.auto_holiday) {
      activeType = detectAutoHoliday(today);
    }
  }

  if (!activeType) {
    return null;
  }

  const defaults = DEFAULT_GREETINGS[activeType] ?? DEFAULT_GREETINGS.tet;
  const isEn = locale === "en";
  const title =
    (isEn ? config.greeting_title_en || config.greeting_title_vi : config.greeting_title_vi)?.trim() ||
    (isEn ? defaults.titleEn : defaults.titleVi);
  const message =
    (isEn ? config.greeting_message_en || config.greeting_message_vi : config.greeting_message_vi)?.trim() ||
    (isEn ? defaults.messageEn : defaults.messageVi);

  return {
    effectType: activeType,
    intensity: config.intensity === "normal" ? "normal" : "subtle",
    showGreetingBanner: Boolean(config.show_greeting_banner),
    badge: isEn ? defaults.badgeEn : defaults.badgeVi,
    title,
    message,
    dismissKey: `ktcn_fx_banner_${activeType}_${config.start_date || "live"}`,
  };
}
