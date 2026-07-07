import { db } from "@/lib/db";
import { fetchListingLocation } from "@/lib/bazos-rss";
import { fetchFilteredListings } from "@/lib/rss-fetcher";
import { sendPushNotification } from "@/lib/push";
import { sleep } from "@/lib/utils";

export interface PollResult {
  watchesProcessed: number;
  newListings: number;
  notificationsSent: number;
}

export async function pollAllWatches(): Promise<PollResult> {
  const watches = await db.watch.findMany({ where: { isActive: true } });
  let newListings = 0;
  let notificationsSent = 0;

  for (const watch of watches) {
    const listings = await fetchFilteredListings(watch.category, {
      keywords: watch.keywords,
      minPrice: watch.minPrice,
      maxPrice: watch.maxPrice,
    });

    for (const listing of listings) {
      const existing = await db.listing.findUnique({
        where: {
          watchId_externalId: {
            watchId: watch.id,
            externalId: listing.externalId,
          },
        },
      });

      if (existing) continue;

      const location = await fetchListingLocation(listing.url);

      await db.listing.create({
        data: {
          externalId: listing.externalId,
          title: listing.title,
          price: listing.price,
          priceLabel: listing.priceLabel,
          url: listing.url,
          thumbnail: listing.thumbnail,
          description: listing.description,
          location,
          publishedAt: listing.publishedAt,
          watchId: watch.id,
        },
      });

      newListings++;
      const sent = await sendPushNotification(
        `Nový inzerát: ${watch.name}`,
        `${listing.title}${location ? ` — ${location}` : ""} — ${listing.priceLabel}`,
        listing.url
      );
      notificationsSent += sent;

      await sleep(400);
    }

    await db.watch.update({
      where: { id: watch.id },
      data: { lastChecked: new Date() },
    });

    await sleep(1500);
  }

  return {
    watchesProcessed: watches.length,
    newListings,
    notificationsSent,
  };
}
