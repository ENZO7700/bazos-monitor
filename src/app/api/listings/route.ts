import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const watchId = searchParams.get("watchId");
    const unread = searchParams.get("unread") === "true";
    const limit = searchParams.get("limit");

    const listings = await db.listing.findMany({
      where: {
        ...(watchId ? { watchId } : {}),
        ...(unread ? { isRead: false } : {}),
      },
      include: { watch: { select: { name: true, category: true } } },
      orderBy: { publishedAt: "desc" },
      ...(limit ? { take: parseInt(limit, 10) } : {}),
    });

    return NextResponse.json(listings);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch listings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
