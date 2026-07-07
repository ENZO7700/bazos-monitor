import Parser from "rss-parser";
import {
  buildRssUrl,
  extractExternalId,
  extractThumbnail,
  parsePriceFromTitle,
  stripHtml,
  type ParsedListing,
} from "./bazos-rss";
import { matchesWatchFilters, type WatchFilters } from "./filters";

const parser = new Parser({
  customFields: {
    item: [],
  },
});

export async function fetchCategoryListings(category: string): Promise<ParsedListing[]> {
  const feed = await parser.parseURL(buildRssUrl(category));
  const listings: ParsedListing[] = [];

  for (const item of feed.items) {
    if (!item.link) continue;

    const externalId = extractExternalId(item.link);
    if (!externalId) continue;

    const { name, price, label } = parsePriceFromTitle(item.title ?? "");
    const description = stripHtml(item.content ?? item.contentSnippet ?? item.summary);

    listings.push({
      externalId,
      title: name,
      price,
      priceLabel: label,
      url: item.link,
      thumbnail: extractThumbnail(item.content ?? item.contentSnippet),
      description,
      location: null,
      publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
    });
  }

  return listings;
}

export async function fetchFilteredListings(
  category: string,
  filters: WatchFilters
): Promise<ParsedListing[]> {
  const all = await fetchCategoryListings(category);
  return all.filter((listing) => matchesWatchFilters(listing, filters));
}
