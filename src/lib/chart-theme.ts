// Model name → chart color mapping
// Colors chosen for visual distinctiveness on both light and dark backgrounds

export const MODEL_COLORS: Record<string, string> = {
  // Claude 4.x
  "claude-opus-4-6": "#7C3AED",       // violet
  "claude-opus-4-5": "#6D28D9",
  "claude-sonnet-4-6": "#2563EB",     // blue
  "claude-sonnet-4-5": "#1D4ED8",
  "claude-haiku-4-5": "#059669",      // emerald

  // Claude 3.7
  "claude-3-7-sonnet-20250219": "#0891B2", // cyan

  // Claude 3.5
  "claude-3-5-sonnet-20241022": "#0284C7",
  "claude-3-5-sonnet-20240620": "#0369A1",
  "claude-3-5-haiku-20241022": "#10B981",

  // Claude 3
  "claude-3-opus-20240229": "#7C3AED",
  "claude-3-sonnet-20240229": "#3B82F6",
  "claude-3-haiku-20240307": "#34D399",
};

const FALLBACK_COLORS = [
  "#6366F1", "#F59E0B", "#EF4444", "#8B5CF6",
  "#F97316", "#14B8A6", "#EC4899", "#84CC16",
];

const colorCache = new Map<string, string>();
let fallbackIdx = 0;

export function modelColor(model: string): string {
  if (MODEL_COLORS[model]) return MODEL_COLORS[model];
  if (colorCache.has(model)) return colorCache.get(model)!;
  const color = FALLBACK_COLORS[fallbackIdx % FALLBACK_COLORS.length];
  fallbackIdx++;
  colorCache.set(model, color);
  return color;
}

// Friendly short names for labels
export function modelShortName(model: string): string {
  if (model.includes("opus-4-6")) return "Opus 4.6";
  if (model.includes("opus-4-5")) return "Opus 4.5";
  if (model.includes("sonnet-4-6")) return "Sonnet 4.6";
  if (model.includes("sonnet-4-5")) return "Sonnet 4.5";
  if (model.includes("haiku-4-5")) return "Haiku 4.5";
  if (model.includes("3-7")) return "3.7 Sonnet";
  if (model.includes("3-5-sonnet-20241022")) return "3.5 Sonnet";
  if (model.includes("3-5-sonnet")) return "3.5 Sonnet";
  if (model.includes("3-5-haiku")) return "3.5 Haiku";
  if (model.includes("3-opus")) return "3 Opus";
  if (model.includes("3-sonnet")) return "3 Sonnet";
  if (model.includes("3-haiku")) return "3 Haiku";
  // Generic truncation
  return model.length > 20 ? model.slice(0, 18) + "…" : model;
}
