import type { ReadingTheme } from "../hooks/useReadingPreferences.ts";
import type { FiqhCategory, MadhabKey } from "../types/fiqh.ts";

export type OrnamentVariant = "khatam" | "arch" | "rosette" | "diamond";

export interface IssueVisualTheme {
  id: string;
  accentColor: string;
  borderColor: string;
  innerFrameColor: string;
  headerBg: string;
  badgeBg: string;
  badgeText: string;
  goldColor: string;
  ornament: OrnamentVariant;
  iconName:
    | "scale"
    | "handshake"
    | "bookHeart"
    | "feather"
    | "landmark"
    | "bookOpen";
}

export interface MadhabVisualIdentity {
  key: MadhabKey;
  accentColor: string;
  buttonBg: string;
  buttonText: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  cardBorder: string;
  dividerColor: string;
  shortLabel: string;
  iconName: "scale" | "bookMarked" | "scrollText" | "bookOpen";
}

type PaletteBase = Omit<IssueVisualTheme, "ornament" | "iconName">;

/* ==================== LIGHT PALETTES ==================== */
const LIGHT_PALETTES: Record<string, PaletteBase> = {
  emerald: {
    id: "emerald",
    accentColor: "#1B4D3E",
    borderColor: "#C5D7CF",
    innerFrameColor: "rgba(27, 77, 62, 0.22)",
    headerBg: "#EFF5F2",
    badgeBg: "#E3EFEA",
    badgeText: "#164033",
    goldColor: "#A67C37",
  },
  burgundy: {
    id: "burgundy",
    accentColor: "#7A2431",
    borderColor: "#DFC5C9",
    innerFrameColor: "rgba(122, 36, 49, 0.20)",
    headerBg: "#F8EFF0",
    badgeBg: "#F2E2E5",
    badgeText: "#691E29",
    goldColor: "#A87B3B",
  },
  lapis: {
    id: "lapis",
    accentColor: "#1E3A5F",
    borderColor: "#C6D3E3",
    innerFrameColor: "rgba(30, 58, 95, 0.22)",
    headerBg: "#EFF3F8",
    badgeBg: "#E2EAF4",
    badgeText: "#193050",
    goldColor: "#A37E3C",
  },
  bronze: {
    id: "bronze",
    accentColor: "#7C4D1E",
    borderColor: "#E2CFAF",
    innerFrameColor: "rgba(124, 77, 30, 0.22)",
    headerBg: "#FBF4E9",
    badgeBg: "#F4E6D0",
    badgeText: "#693F16",
    goldColor: "#B08436",
  },
  olive: {
    id: "olive",
    accentColor: "#4A5D23",
    borderColor: "#CFD8BC",
    innerFrameColor: "rgba(74, 93, 35, 0.22)",
    headerBg: "#F3F6EC",
    badgeBg: "#E7EDDB",
    badgeText: "#3C4C1C",
    goldColor: "#9C7434",
  },
  teal: {
    id: "teal",
    accentColor: "#164E63",
    borderColor: "#BFD6DE",
    innerFrameColor: "rgba(22, 78, 99, 0.22)",
    headerBg: "#EEF5F7",
    badgeBg: "#DFECF0",
    badgeText: "#123F50",
    goldColor: "#A37B34",
  },
};

/* ==================== SEPIA / WARM PAPER PALETTES ==================== */
const SEPIA_PALETTES: Record<string, PaletteBase> = {
  emerald: {
    id: "emerald",
    accentColor: "#1E5241",
    borderColor: "#BCCAA9",
    innerFrameColor: "rgba(30, 82, 65, 0.22)",
    headerBg: "#ECE8D3",
    badgeBg: "#E1DFC5",
    badgeText: "#184335",
    goldColor: "#8D6222",
  },
  burgundy: {
    id: "burgundy",
    accentColor: "#7B2B35",
    borderColor: "#D6B7B3",
    innerFrameColor: "rgba(123, 43, 53, 0.20)",
    headerBg: "#F2E4D4",
    badgeBg: "#EBD7C7",
    badgeText: "#65212A",
    goldColor: "#8E6324",
  },
  lapis: {
    id: "lapis",
    accentColor: "#254466",
    borderColor: "#BFC7CC",
    innerFrameColor: "rgba(37, 68, 102, 0.20)",
    headerBg: "#ECE6D4",
    badgeBg: "#E1DAC6",
    badgeText: "#1E3855",
    goldColor: "#8D6222",
  },
  bronze: {
    id: "bronze",
    accentColor: "#7A4C1E",
    borderColor: "#D7BF95",
    innerFrameColor: "rgba(122, 76, 30, 0.22)",
    headerBg: "#F3E7CC",
    badgeBg: "#EAD9B6",
    badgeText: "#643C15",
    goldColor: "#956923",
  },
  olive: {
    id: "olive",
    accentColor: "#4C5E24",
    borderColor: "#C5CCA6",
    innerFrameColor: "rgba(76, 94, 36, 0.22)",
    headerBg: "#EFEAD1",
    badgeBg: "#E5E0C2",
    badgeText: "#3C4B1B",
    goldColor: "#8D6222",
  },
  teal: {
    id: "teal",
    accentColor: "#1C5364",
    borderColor: "#B6C9C9",
    innerFrameColor: "rgba(28, 83, 100, 0.22)",
    headerBg: "#EAE8D5",
    badgeBg: "#DFDFC9",
    badgeText: "#164351",
    goldColor: "#8D6222",
  },
};

/* ==================== ROYAL NIGHT / NAVY PALETTES (Gold & Jewel Accents) ==================== */
const NIGHT_PALETTES: Record<string, PaletteBase> = {
  emerald: {
    id: "emerald",
    accentColor: "#5FD3A8",
    borderColor: "rgba(95, 211, 168, 0.34)",
    innerFrameColor: "rgba(212, 175, 55, 0.22)",
    headerBg: "#0F2F3E",
    badgeBg: "#123C4A",
    badgeText: "#8EE8C6",
    goldColor: "#E5C158",
  },
  burgundy: {
    id: "burgundy",
    accentColor: "#EC9AA6",
    borderColor: "rgba(236, 154, 166, 0.34)",
    innerFrameColor: "rgba(212, 175, 55, 0.22)",
    headerBg: "#211E36",
    badgeBg: "#2E2542",
    badgeText: "#F5BCC4",
    goldColor: "#E5C158",
  },
  lapis: {
    id: "lapis",
    accentColor: "#85BDF2",
    borderColor: "rgba(133, 189, 242, 0.36)",
    innerFrameColor: "rgba(212, 175, 55, 0.24)",
    headerBg: "#112C4A",
    badgeBg: "#173A60",
    badgeText: "#B1D7FA",
    goldColor: "#E5C158",
  },
  bronze: {
    id: "bronze",
    accentColor: "#E5C158",
    borderColor: "rgba(229, 193, 88, 0.40)",
    innerFrameColor: "rgba(229, 193, 88, 0.24)",
    headerBg: "#1B2938",
    badgeBg: "#273545",
    badgeText: "#F3D98B",
    goldColor: "#E5C158",
  },
  olive: {
    id: "olive",
    accentColor: "#B7D47B",
    borderColor: "rgba(183, 212, 123, 0.34)",
    innerFrameColor: "rgba(212, 175, 55, 0.22)",
    headerBg: "#162C36",
    badgeBg: "#1E3A42",
    badgeText: "#D0E89E",
    goldColor: "#E5C158",
  },
  teal: {
    id: "teal",
    accentColor: "#6CD0E6",
    borderColor: "rgba(108, 208, 230, 0.35)",
    innerFrameColor: "rgba(212, 175, 55, 0.22)",
    headerBg: "#0D2D42",
    badgeBg: "#133B54",
    badgeText: "#9FE3F2",
    goldColor: "#E5C158",
  },
};

const PALETTE_KEYS = [
  "emerald",
  "burgundy",
  "lapis",
  "bronze",
  "olive",
  "teal",
] as const;

const ORNAMENTS: OrnamentVariant[] = ["khatam", "arch", "rosette", "diamond"];

const CATEGORY_META: Record<
  FiqhCategory,
  { paletteKey: string; ornament: OrnamentVariant; iconName: IssueVisualTheme["iconName"] }
> = {
  "عقيدة وآداب": {
    paletteKey: "lapis",
    ornament: "arch",
    iconName: "bookOpen",
  },
  "البدع في عصرنا اليوم": {
    paletteKey: "bronze",
    ornament: "khatam",
    iconName: "bookOpen",
  },
  "قضايا طبية معاصرة": {
    paletteKey: "teal",
    ornament: "diamond",
    iconName: "bookHeart",
  },
  "معاملات مالية": {
    paletteKey: "emerald",
    ornament: "khatam",
    iconName: "scale",
  },
  "تقنية ورقمية": {
    paletteKey: "lapis",
    ornament: "diamond",
    iconName: "scale",
  },
  "آداب وأخلاق": {
    paletteKey: "burgundy",
    ornament: "arch",
    iconName: "handshake",
  },
  "أسرة ومرأة": {
    paletteKey: "lapis",
    ornament: "rosette",
    iconName: "bookHeart",
  },
  "فنون وترفيه": {
    paletteKey: "bronze",
    ornament: "diamond",
    iconName: "feather",
  },
  "عادات ومجتمع": {
    paletteKey: "olive",
    ornament: "khatam",
    iconName: "landmark",
  },
  "عبادات وطهارة": {
    paletteKey: "teal",
    ornament: "rosette",
    iconName: "bookOpen",
  },
};

function getPaletteMap(readingTheme: ReadingTheme): Record<string, PaletteBase> {
  if (readingTheme === "night") return NIGHT_PALETTES;
  if (readingTheme === "sepia") return SEPIA_PALETTES;
  return LIGHT_PALETTES;
}

/**
 * Returns a distinct manuscript visual theme per issue adapted to Light, Sepia, or Night mode.
 */
export function getIssueVisualTheme(
  category: FiqhCategory,
  indexInList: number,
  sameCategoryOffset: number,
  readingTheme: ReadingTheme = "light"
): IssueVisualTheme {
  const palettes = getPaletteMap(readingTheme);
  const meta = CATEGORY_META[category] || CATEGORY_META["عبادات وطهارة"];
  const ornament = ORNAMENTS[(indexInList + sameCategoryOffset) % ORNAMENTS.length];

  if (sameCategoryOffset === 0) {
    return {
      ...palettes[meta.paletteKey],
      ornament,
      iconName: meta.iconName,
    };
  }

  const baseIdx = PALETTE_KEYS.indexOf(
    meta.paletteKey as (typeof PALETTE_KEYS)[number]
  );
  const shiftedKey =
    PALETTE_KEYS[
      ((baseIdx >= 0 ? baseIdx : 0) + sameCategoryOffset) % PALETTE_KEYS.length
    ];

  return {
    ...palettes[shiftedKey],
    ornament,
    iconName: meta.iconName,
  };
}

export const MADHAB_VISUALS: Record<MadhabKey, MadhabVisualIdentity> = {
  hanafi: {
    key: "hanafi",
    accentColor: "#1B4D3E",
    buttonBg: "#1B4D3E",
    buttonText: "#FDFBF7",
    badgeBg: "#EBF4F0",
    badgeBorder: "#BFD7CD",
    badgeText: "#154033",
    cardBorder: "#D2E2DB",
    dividerColor: "#C5D9D0",
    shortLabel: "الحنفي",
    iconName: "scale",
  },
  maliki: {
    key: "maliki",
    accentColor: "#1E3A6D",
    buttonBg: "#1E3A6D",
    buttonText: "#FDFBF7",
    badgeBg: "#EDF2FA",
    badgeBorder: "#C3D2EA",
    badgeText: "#19315C",
    cardBorder: "#D0DCEE",
    dividerColor: "#C4D3E8",
    shortLabel: "المالكي",
    iconName: "bookMarked",
  },
  shafii: {
    key: "shafii",
    accentColor: "#8F5B14",
    buttonBg: "#8F5B14",
    buttonText: "#FDFBF7",
    badgeBg: "#FBF3E4",
    badgeBorder: "#E5CE9E",
    badgeText: "#73470C",
    cardBorder: "#EADAC0",
    dividerColor: "#E0CCA7",
    shortLabel: "الشافعي",
    iconName: "scrollText",
  },
  hanbali: {
    key: "hanbali",
    accentColor: "#6E2B2B",
    buttonBg: "#6E2B2B",
    buttonText: "#FDFBF7",
    badgeBg: "#F8ECEC",
    badgeBorder: "#DFC0C0",
    badgeText: "#5B2121",
    cardBorder: "#E6D0D0",
    dividerColor: "#DCC2C2",
    shortLabel: "الحنبلي",
    iconName: "bookOpen",
  },
};

const MADHAB_VISUALS_SEPIA: Record<MadhabKey, MadhabVisualIdentity> = {
  hanafi: {
    ...MADHAB_VISUALS.hanafi,
    badgeBg: "#E7E7D1",
    badgeBorder: "#BACAA9",
    cardBorder: "#CBD2B4",
    dividerColor: "#C2CAA8",
  },
  maliki: {
    ...MADHAB_VISUALS.maliki,
    badgeBg: "#E7E3D4",
    badgeBorder: "#BCC5CC",
    cardBorder: "#CCC9BA",
    dividerColor: "#C2C0B1",
  },
  shafii: {
    ...MADHAB_VISUALS.shafii,
    badgeBg: "#F3E6C6",
    badgeBorder: "#D8BE8D",
    cardBorder: "#DFCCA3",
    dividerColor: "#D6C093",
  },
  hanbali: {
    ...MADHAB_VISUALS.hanbali,
    badgeBg: "#EFE0CD",
    badgeBorder: "#D3B4A7",
    cardBorder: "#DBC2B4",
    dividerColor: "#D2B6A6",
  },
};

const MADHAB_VISUALS_NIGHT: Record<MadhabKey, MadhabVisualIdentity> = {
  hanafi: {
    key: "hanafi",
    accentColor: "#65D4AA",
    buttonBg: "#1B6E52",
    buttonText: "#F2FAF7",
    badgeBg: "#0F3138",
    badgeBorder: "rgba(101, 212, 170, 0.36)",
    badgeText: "#92E8C7",
    cardBorder: "rgba(101, 212, 170, 0.28)",
    dividerColor: "rgba(101, 212, 170, 0.28)",
    shortLabel: "الحنفي",
    iconName: "scale",
  },
  maliki: {
    key: "maliki",
    accentColor: "#86BDF5",
    buttonBg: "#1F508F",
    buttonText: "#F2F7FD",
    badgeBg: "#122D4D",
    badgeBorder: "rgba(134, 189, 245, 0.38)",
    badgeText: "#B3D7FC",
    cardBorder: "rgba(134, 189, 245, 0.30)",
    dividerColor: "rgba(134, 189, 245, 0.28)",
    shortLabel: "المالكي",
    iconName: "bookMarked",
  },
  shafii: {
    key: "shafii",
    accentColor: "#EBC663",
    buttonBg: "#8B6418",
    buttonText: "#FDF8EC",
    badgeBg: "#1E2B38",
    badgeBorder: "rgba(235, 198, 99, 0.42)",
    badgeText: "#F6DB8E",
    cardBorder: "rgba(235, 198, 99, 0.32)",
    dividerColor: "rgba(235, 198, 99, 0.30)",
    shortLabel: "الشافعي",
    iconName: "scrollText",
  },
  hanbali: {
    key: "hanbali",
    accentColor: "#EE9AA5",
    buttonBg: "#7D303B",
    buttonText: "#FCF2F3",
    badgeBg: "#241F35",
    badgeBorder: "rgba(238, 154, 165, 0.36)",
    badgeText: "#F6BDC5",
    cardBorder: "rgba(238, 154, 165, 0.28)",
    dividerColor: "rgba(238, 154, 165, 0.28)",
    shortLabel: "الحنبلي",
    iconName: "bookOpen",
  },
};

export function getMadhabVisuals(
  key: MadhabKey,
  readingTheme: ReadingTheme = "light"
): MadhabVisualIdentity {
  if (readingTheme === "night") return MADHAB_VISUALS_NIGHT[key];
  if (readingTheme === "sepia") return MADHAB_VISUALS_SEPIA[key];
  return MADHAB_VISUALS[key];
}

const EASTERN_ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

export function toArabicNumber(num: number): string {
  return String(num)
    .split("")
    .map((ch) => {
      const code = ch.charCodeAt(0) - 48;
      return code >= 0 && code <= 9 ? EASTERN_ARABIC_DIGITS[code] : ch;
    })
    .join("");
}
