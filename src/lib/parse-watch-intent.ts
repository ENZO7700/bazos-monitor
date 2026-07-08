import { getCategoryName } from "@/lib/categories";

export interface ParsedWatchIntent {
  name: string;
  category: string;
  keywords: string[];
  minPrice: number | null;
  maxPrice: number | null;
  confidence: "high" | "low";
}

const CATEGORY_HINTS: Array<{ pattern: RegExp; category: string }> = [
  { pattern: /\b(iphone|mobil|telef[oó]n|samsung|xiaomi)\b/i, category: "mo" },
  { pattern: /\b(auto|automobil|škoda|skoda|bmw|audi|vw|octavia)\b/i, category: "au" },
  { pattern: /\b(byt|pren[aá]jom|reality|dom na predaj)\b/i, category: "re" },
  { pattern: /\b(ps5|xbox|nintendo|konzol|playstation)\b/i, category: "pc" },
  { pattern: /\b(notebook|laptop|macbook)\b/i, category: "pc" },
  { pattern: /\b(hodinky|watch)\b/i, category: "os" },
  { pattern: /\b(n[aá]bytok)\b/i, category: "na" },
];

const STOP_WORDS = new Set([
  "a",
  "aj",
  "v",
  "vo",
  "na",
  "do",
  "od",
  "pod",
  "max",
  "min",
  "eur",
  "€",
  "e",
  "sk",
  "celé",
  "cele",
  "ba",
  "bratislava",
  "kosice",
  "košice",
]);

function parsePrice(text: string): {
  cleaned: string;
  minPrice: number | null;
  maxPrice: number | null;
} {
  let minPrice: number | null = null;
  let maxPrice: number | null = null;
  let cleaned = text;

  const maxMatch = cleaned.match(
    /\b(?:pod|do|max(?:im[aá]lne)?)\s*(\d[\d\s]*)\s*(?:€|eur|euro)?\b/i
  );
  if (maxMatch) {
    maxPrice = parseInt(maxMatch[1].replace(/\s/g, ""), 10);
    cleaned = cleaned.replace(maxMatch[0], " ");
  }

  const minMatch = cleaned.match(
    /\b(?:od|min(?:im[aá]lne)?|nad)\s*(\d[\d\s]*)\s*(?:€|eur|euro)?\b/i
  );
  if (minMatch) {
    minPrice = parseInt(minMatch[1].replace(/\s/g, ""), 10);
    cleaned = cleaned.replace(minMatch[0], " ");
  }

  const barePrice = cleaned.match(/\b(\d{2,6})\s*(?:€|eur)\b/i);
  if (barePrice && maxPrice === null && minPrice === null) {
    maxPrice = parseInt(barePrice[1], 10);
    cleaned = cleaned.replace(barePrice[0], " ");
  }

  return { cleaned, minPrice, maxPrice };
}

function detectCategory(text: string): string | null {
  for (const hint of CATEGORY_HINTS) {
    if (hint.pattern.test(text)) return hint.category;
  }
  return null;
}

function extractKeywords(text: string): string[] {
  const tokens = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));

  return [...new Set(tokens)].slice(0, 6);
}

export function parseWatchIntent(input: string): ParsedWatchIntent {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      name: "",
      category: "mo",
      keywords: [],
      minPrice: null,
      maxPrice: null,
      confidence: "low",
    };
  }

  const { cleaned, minPrice, maxPrice } = parsePrice(trimmed);
  const category = detectCategory(trimmed) ?? detectCategory(cleaned) ?? "mo";
  const keywords = extractKeywords(cleaned);

  const name =
    trimmed.length > 40 ? `${trimmed.slice(0, 37).trim()}…` : trimmed;

  const hasCategoryHint = CATEGORY_HINTS.some((h) => h.pattern.test(trimmed));
  const hasPrice = minPrice !== null || maxPrice !== null;
  const hasKeywords = keywords.length > 0;

  const confidence: "high" | "low" =
    hasCategoryHint || (hasPrice && hasKeywords) ? "high" : "low";

  return {
    name,
    category,
    keywords,
    minPrice,
    maxPrice,
    confidence,
  };
}

export function formatWatchIntentSummary(intent: ParsedWatchIntent): string {
  const parts = [getCategoryName(intent.category)];
  if (intent.keywords.length) parts.push(intent.keywords.join(", "));
  if (intent.maxPrice !== null) parts.push(`max ${intent.maxPrice} €`);
  if (intent.minPrice !== null) parts.push(`min ${intent.minPrice} €`);
  return parts.join(" · ");
}

export function buildWatchPrefillUrl(intent: ParsedWatchIntent): string {
  const params = new URLSearchParams();
  if (intent.name) params.set("name", intent.name);
  if (intent.category) params.set("category", intent.category);
  if (intent.keywords.length) params.set("keywords", intent.keywords.join(", "));
  if (intent.minPrice !== null) params.set("minPrice", String(intent.minPrice));
  if (intent.maxPrice !== null) params.set("maxPrice", String(intent.maxPrice));
  return `/watches/new?${params.toString()}`;
}
