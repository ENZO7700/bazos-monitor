export interface ParsedListing {
  externalId: string;
  title: string;
  price: number | null;
  priceLabel: string;
  url: string;
  thumbnail: string | null;
  description: string | null;
  publishedAt: Date;
}

export function buildRssUrl(category: string): string {
  return `https://www.bazos.sk/rss.php?rub=${category}`;
}

export function extractExternalId(url: string): string | null {
  const match = url.match(/\/inzerat\/(\d+)\//);
  return match?.[1] ?? null;
}

export function parsePriceFromTitle(title: string): {
  name: string;
  price: number | null;
  label: string;
} {
  const colonIndex = title.lastIndexOf(":");
  if (colonIndex === -1) {
    return { name: title.trim(), price: null, label: "Dohodou" };
  }

  const name = title.slice(0, colonIndex).trim();
  const rawPrice = title.slice(colonIndex + 1).trim();
  const lower = rawPrice.toLowerCase();

  if (lower === "dohodou" || lower === "v texte" || lower === "ponúknite") {
    return { name, price: null, label: rawPrice };
  }

  const numeric = rawPrice.replace(/\s/g, "").replace(/€/g, "").replace(/,/g, "");
  const parsed = parseInt(numeric, 10);
  if (!isNaN(parsed)) {
    return { name, price: parsed, label: rawPrice };
  }

  return { name, price: null, label: rawPrice };
}

export function extractThumbnail(description: string | undefined): string | null {
  if (!description) return null;
  const match = description.match(/<img[^>]+src="([^"]+)"/i);
  return match?.[1] ?? null;
}

export function stripHtml(description: string | undefined): string | null {
  if (!description) return null;
  return description
    .replace(/<img[^>]*>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}
