import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { startOfDay } from "date-fns";

export async function GET() {
  try {
    const today = startOfDay(new Date());

    const [activeWatches, newToday, unread] = await Promise.all([
      db.watch.count({ where: { isActive: true } }),
      db.listing.count({ where: { createdAt: { gte: today } } }),
      db.listing.count({ where: { isRead: false } }),
    ]);

    return NextResponse.json({ activeWatches, newToday, unread });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch stats";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
