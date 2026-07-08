"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { runManualPoll } from "@/app/actions/poll";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/ListingCard";
import { StatsCards } from "@/components/StatsCards";
import { PageHeader } from "@/components/layout/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { WatchQuickStart } from "@/components/WatchQuickStart";
import { QueryErrorBanner } from "@/components/QueryErrorBanner";
import { getListings, getStats, markListingRead } from "@/lib/api";

export default function DashboardPage() {
  const queryClient = useQueryClient();

  const { data: stats, isLoading: statsLoading, isError: statsError } = useQuery({
    queryKey: ["stats"],
    queryFn: getStats,
  });

  const {
    data: listings,
    isLoading: listingsLoading,
    isError: listingsError,
  } = useQuery({
    queryKey: ["listings", { limit: 6 }],
    queryFn: () => getListings({ limit: 6 }),
  });

  const pollMutation = useMutation({
    mutationFn: runManualPoll,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      queryClient.invalidateQueries({ queryKey: ["watches"] });
    },
  });

  const markReadMutation = useMutation({
    mutationFn: markListingRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });

  const hasWatches = (stats?.activeWatches ?? 0) > 0;
  const hasQueryError = statsError || listingsError;

  return (
    <div className="space-y-8">
      <WatchQuickStart compact={hasWatches} />

      {hasQueryError && (
        <QueryErrorBanner
          onRetry={() => {
            void queryClient.invalidateQueries({ queryKey: ["stats"] });
            void queryClient.invalidateQueries({ queryKey: ["listings"] });
          }}
        />
      )}

      <PageHeader
        title="Bazoš Monitor"
        description="Povedz čo hľadáš — my to budeme sledovať"
        actions={
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => pollMutation.mutate()}
            disabled={pollMutation.isPending}
          >
            <RefreshCw className={`h-4 w-4 ${pollMutation.isPending ? "animate-spin" : ""}`} />
            Obnoviť teraz
          </Button>
        }
      />

      {pollMutation.isError && (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          Obnovenie zlyhalo. Skús znova alebo skontroluj databázu.
        </p>
      )}

      {pollMutation.isSuccess && (
        <p className="rounded-md border border-primary/30 bg-primary/10 px-4 py-2 text-sm text-primary">
          Spracovaných {pollMutation.data.watchesProcessed} sledovaní,{" "}
          {pollMutation.data.newListings} nových inzerátov
        </p>
      )}

      {statsLoading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : stats ? (
        <StatsCards
          activeWatches={stats.activeWatches}
          newToday={stats.newToday}
          unread={stats.unread}
        />
      ) : null}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Najnovšie inzeráty</h2>
          <Button variant="link" asChild className="text-primary">
            <Link href="/listings">Zobraziť všetky</Link>
          </Button>
        </div>

        {listingsLoading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        ) : listings && listings.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {listings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                onMarkRead={(id) => markReadMutation.mutate(id)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-12 text-center">
            <p className="text-muted-foreground">
              Zatiaľ žiadne inzeráty. Vyber šablónu vyššie alebo napíš čo hľadáš.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
