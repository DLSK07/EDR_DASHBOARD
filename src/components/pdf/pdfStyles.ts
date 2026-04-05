// ─── PDF Design Tokens ──────────────────────────────────────────────────────
// A4 page at 96 DPI = 794 × 1123 px

export const PDF = {
  PAGE_W: 794,
  PAGE_H: 1123,
  MARGIN: 48,
  CONTENT_W: 698,   // 794 - 48*2
  HEADER_H: 52,
  FOOTER_H: 38,
} as const;

// All color values used across PDF pages
export const COLORS = {
  // Cover page
  COVER_BG:          "#060A14",
  COVER_STOP:        "#0D1729",
  COVER_MID:         "#091223",

  // Accent / brand
  ACCENT:            "#7C3AED",
  ACCENT_LIGHT:      "#A78BFA",
  ACCENT_DIM:        "rgba(124, 58, 237, 0.12)",
  ACCENT_RULE:       "rgba(124, 58, 237, 0.35)",

  // Body text
  INK:               "#0F172A",
  INK_MUTED:         "#475569",
  INK_DIM:           "#94A3B8",

  // Cover text
  SNOW:              "#E2E8F0",
  SNOW_DIM:          "#7B92A8",

  // Page backgrounds
  PAGE:              "#FFFFFF",
  SURFACE:           "#F8FAFC",
  SURFACE_DEEP:      "#F1F5F9",
  RULE:              "#E2E8F0",
  RULE_STRONG:       "#CBD5E1",

  // Severity / confidence
  CRITICAL:          "#DC2626",
  HIGH:              "#D97706",
  MEDIUM:            "#0891B2",
  LOW:               "#059669",
  SUSPICIOUS:        "#7C3AED",

  // Status
  MATCHED:           "#059669",
  UNPROTECTED:       "#DC2626",
  GHOST:             "#6366F1",

  // Callout boxes
  FIND_BG:           "rgba(124, 58, 237, 0.06)",
  FIND_EDGE:         "#7C3AED",
  REC_BG:            "rgba(5, 150, 105, 0.06)",
  REC_EDGE:          "#059669",
  WARN_BG:           "rgba(220, 38, 38, 0.06)",
  WARN_EDGE:         "#DC2626",
  INFO_BG:           "rgba(8, 145, 178, 0.06)",
  INFO_EDGE:         "#0891B2",
} as const;

// Chart color sequences
export const CHART_PALETTE = [
  "#7C3AED", "#06B6D4", "#10B981", "#F59E0B",
  "#EF4444", "#EC4899", "#6366F1", "#14B8A6",
];

export const CONFIDENCE_COLORS: Record<string, string> = {
  Critical:   COLORS.CRITICAL,
  High:       COLORS.HIGH,
  Medium:     COLORS.MEDIUM,
  Low:        COLORS.LOW,
  Suspicious: COLORS.SUSPICIOUS,
};

// Badge background colours (light tint versions)
export const CONFIDENCE_BG: Record<string, string> = {
  Critical:   "rgba(220,38,38,0.10)",
  High:       "rgba(217,119,6,0.10)",
  Medium:     "rgba(8,145,178,0.10)",
  Low:        "rgba(5,150,105,0.10)",
  Suspicious: "rgba(124,58,237,0.10)",
};
