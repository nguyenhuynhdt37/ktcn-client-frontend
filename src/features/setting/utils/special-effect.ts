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
  logoDecorationKey: string | null;
}

const DEFAULT_GREETINGS = {
  tet: {
    badgeVi: "CHÚC MỪNG NĂM MỚI",
    badgeEn: "HAPPY NEW YEAR",
    titleVi: "Chúc Mừng Năm Mới — Xuân An Khang Thịnh Vượng",
    titleEn: "Happy Lunar New Year — Prosperity & Peace",
    messageVi:
      "Trường Kỹ thuật và Công nghệ – Trường Đại học Vinh kính chúc Quý Thầy Cô, Sinh viên và Đối tác một năm mới Sức khỏe, Hạnh phúc và Thành công.",
    messageEn:
      "College of Engineering and Technology – Vinh University wishes Faculty, Students and Partners a joyful and prosperous New Year.",
  },
  noel: {
    badgeVi: "GIÁNG SINH AN LÀNH",
    badgeEn: "MERRY CHRISTMAS",
    titleVi: "Chúc Mừng Giáng Sinh An Lành & Năm Mới Hạnh Phúc",
    titleEn: "Merry Christmas & Happy New Year",
    messageVi:
      "Kính chúc Quý Thầy Cô và các bạn Sinh viên một mùa Giáng sinh ấm áp, bình an và tràn đầy niềm vui.",
    messageEn: "Wishing our Faculty and Students a warm, peaceful and joyful holiday season.",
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
    titleEn: "Celebrating Our Milestone Anniversary",
    messageVi:
      "Tự hào truyền thống xây dựng, đổi mới và phát triển bền vững của Trường Kỹ thuật và Công nghệ – Trường Đại học Vinh.",
    messageEn:
      "Proudly celebrating the tradition of excellence and innovation at the College of Engineering and Technology – Vinh University.",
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

function validDate(value: string | null | undefined): boolean {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function campaignHash(value: string): string {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
}

function greetingText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function decorationKey(images: unknown, type: SpecialEffectType): string | null {
  if (
    !images ||
    typeof images !== "object" ||
    Array.isArray(images) ||
    !Object.hasOwn(images, type)
  )
    return null;
  const value = (images as Record<string, unknown>)[type];
  if (typeof value !== "string" || /[\u0000-\u001f\u007f]/.test(value)) return null;
  const key = value.trim();
  if (
    !key ||
    key.length > 512 ||
    !/^[A-Za-z0-9._/-]+$/.test(key) ||
    key.startsWith("/") ||
    key.split("/").some((part) => !part || part === "." || part === "..")
  )
    return null;
  return key;
}

export function resolveActiveSpecialEffect(
  config: SpecialEffectConfig | null | undefined,
  options: { pathname?: string; locale?: string; now?: Date } = {},
): ResolvedSpecialEffect | null {
  if (
    !config ||
    !["manual", "scheduled"].includes(config.mode) ||
    !Object.hasOwn(DEFAULT_GREETINGS, config.effect_type) ||
    !validDate(config.start_date) ||
    !validDate(config.end_date) ||
    (config.start_date && config.end_date && config.end_date < config.start_date)
  ) {
    return null;
  }

  const locale = options.locale === "en" ? "en" : "vi";
  const pathname = options.pathname || "/";
  if (config.home_only && !isHomePathname(pathname, locale)) {
    return null;
  }

  let activeType: SpecialEffectType | null = null;
  let customCampaignActive = false;
  const today = getVietnamDateString(options.now ?? new Date());

  if (config.mode === "manual") {
    activeType = config.effect_type;
    customCampaignActive = true;
  } else if (config.mode === "scheduled") {
    const hasRange = Boolean(config.start_date || config.end_date);
    const inRange =
      hasRange &&
      (!config.start_date || today >= config.start_date) &&
      (!config.end_date || today <= config.end_date);
    if (inRange) {
      activeType = config.effect_type;
      customCampaignActive = true;
    } else if (config.auto_holiday) {
      activeType = detectAutoHoliday(today);
    }
  }

  if (!activeType) {
    return null;
  }

  const defaults = DEFAULT_GREETINGS[activeType];
  const isEn = locale === "en";
  const useCustomGreeting = customCampaignActive && activeType === config.effect_type;
  const title =
    greetingText(
      useCustomGreeting ? (isEn ? config.greeting_title_en : config.greeting_title_vi) : "",
      200,
    ) || (isEn ? defaults.titleEn : defaults.titleVi);
  const message =
    greetingText(
      useCustomGreeting ? (isEn ? config.greeting_message_en : config.greeting_message_vi) : "",
      500,
    ) || (isEn ? defaults.messageEn : defaults.messageVi);

  const logoDecorationKey = decorationKey(config.logo_decorations, activeType);
  const campaignContent = [
    config.mode,
    config.start_date,
    config.end_date,
    title,
    message,
    config.intensity,
    config.show_greeting_banner,
  ];
  if (logoDecorationKey) campaignContent.push(logoDecorationKey);

  return {
    effectType: activeType,
    intensity: config.intensity === "normal" ? "normal" : "subtle",
    showGreetingBanner: Boolean(config.show_greeting_banner),
    badge: isEn ? defaults.badgeEn : defaults.badgeVi,
    title,
    message,
    logoDecorationKey,
    dismissKey: `ktcn_fx_${activeType}_${today}_${campaignHash(JSON.stringify(campaignContent))}`,
  };
}
