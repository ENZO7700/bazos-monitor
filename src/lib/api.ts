export interface Watch {
  id: string;
  name: string;
  category: string;
  keywords: string[];
  minPrice: number | null;
  maxPrice: number | null;
  isActive: boolean;
  lastChecked: string | null;
  createdAt: string;
  _count?: { listings: number };
}

export interface Listing {
  id: string;
  externalId: string;
  title: string;
  price: number | null;
  priceLabel: string | null;
  url: string;
  thumbnail: string | null;
  description: string | null;
  location: string | null;
  publishedAt: string;
  isRead: boolean;
  watchId: string;
  watch?: { name: string; category: string };
}

export interface Stats {
  activeWatches: number;
  newToday: number;
  unread: number;
}

export interface PollResponse {
  watchesProcessed: number;
  newListings: number;
  notificationsSent: number;
}

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? "Request failed");
  }
  return res.json();
}

export function getWatches(): Promise<Watch[]> {
  return fetchJson("/api/watches");
}

export function createWatch(data: {
  name: string;
  category: string;
  keywords: string[];
  minPrice?: number | null;
  maxPrice?: number | null;
}): Promise<Watch> {
  return fetchJson("/api/watches", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export function updateWatch(
  id: string,
  data: Partial<{
    name: string;
    category: string;
    keywords: string[];
    minPrice: number | null;
    maxPrice: number | null;
    isActive: boolean;
  }>
): Promise<Watch> {
  return fetchJson(`/api/watches/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export function deleteWatch(id: string): Promise<void> {
  return fetchJson(`/api/watches/${id}`, { method: "DELETE" });
}

export function getListings(params?: {
  watchId?: string;
  unread?: boolean;
  limit?: number;
}): Promise<Listing[]> {
  const search = new URLSearchParams();
  if (params?.watchId) search.set("watchId", params.watchId);
  if (params?.unread) search.set("unread", "true");
  if (params?.limit) search.set("limit", String(params.limit));
  const qs = search.toString();
  return fetchJson(`/api/listings${qs ? `?${qs}` : ""}`);
}

export function markListingRead(id: string): Promise<Listing> {
  return fetchJson(`/api/listings/${id}/read`, { method: "PATCH" });
}

export function getStats(): Promise<Stats> {
  return fetchJson("/api/stats");
}

export function triggerPoll(): Promise<PollResponse> {
  return fetchJson("/api/poll", { method: "POST" });
}

export function subscribePush(subscription: PushSubscription): Promise<void> {
  const json = subscription.toJSON();
  return fetchJson("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(json),
  });
}

export function unsubscribePush(endpoint: string): Promise<void> {
  return fetchJson("/api/push/subscribe", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint }),
  });
}
