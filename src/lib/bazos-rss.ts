export interface ParsedListing {
  externalId: string;
  title: string;
  price: number | null;
  priceLabel: string;
  url: string;
  thumbnail: string | null;
  description: string | null;
  location: string | null;
  publishedAt: Date;
}

import { BAZOS_USER_AGENT } from "@/lib/bazos-phone";

export { BAZOS_USER_AGENT };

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

/** Parsuje mesto z meta tagov detailu inzerátu na Bazoši. */
export function parseLocationFromListingHtml(html: string): string | null {
  const metaMatch = html.match(/Lokalita:\s*([^.<]+)/i);
  if (metaMatch?.[1]) {
    return metaMatch[1].trim();
  }

  const ogTitleMatch = html.match(/property="og:title"\s+content="[^"]+\s-\s([^"]+)"/i);
  if (ogTitleMatch?.[1]) {
    return ogTitleMatch[1].trim();
  }

  return null;
}

export async function fetchListingLocation(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": BAZOS_USER_AGENT },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;

    const html = await response.text();
    return parseLocationFromListingHtml(html.slice(0, 16384));
  } catch {
    return null;
  }
}
