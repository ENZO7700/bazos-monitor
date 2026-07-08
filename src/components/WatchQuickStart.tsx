"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Car,
  Gamepad2,
  Home,
  Laptop,
  Search,
  Settings,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import { runManualPoll } from "@/app/actions/poll";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { createWatch } from "@/lib/api";
import {
  buildWatchPrefillUrl,
  formatWatchIntentSummary,
  parseWatchIntent,
  type ParsedWatchIntent,
} from "@/lib/parse-watch-intent";
import { WATCH_TEMPLATES, type WatchTemplateInput } from "@/lib/watch-templates";
import { cn } from "@/lib/utils";

const TEMPLATE_ICONS: Record<string, LucideIcon> = {
  smartphone: Smartphone,
  car: Car,
  home: Home,
  gamepad: Gamepad2,
  laptop: Laptop,
  settings: Settings,
};

interface WatchQuickStartProps {
  compact?: boolean;
}

export function WatchQuickStart({ compact = false }: WatchQuickStartProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState<ParsedWatchIntent | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: createWatch,
    onSuccess: async (watch) => {
      setSuccessMessage(`Sledovanie „${watch.name}" je aktívne.`);
      setPreview(null);
      setQuery("");
      setErrorMessage(null);
      queryClient.invalidateQueries({ queryKey: ["watches"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      try {
        await runManualPoll();
        queryClient.invalidateQueries({ queryKey: ["listings"] });
        queryClient.invalidateQueries({ queryKey: ["stats"] });
      } catch {
        // poll is best-effort after quick start
      }
    },
    onError: (error: Error) => {
      setErrorMessage(error.message);
    },
  });

  const createFromInput = (data: WatchTemplateInput) => {
    createMutation.mutate({
      name: data.name,
      category: data.category,
      keywords: data.keywords,
      minPrice: data.minPrice ?? null,
      maxPrice: data.maxPrice ?? null,
    });
  };

  const handleParse = () => {
    const intent = parseWatchIntent(query);
    if (!query.trim()) return;

    if (intent.confidence === "low") {
      router.push(buildWatchPrefillUrl(intent));
      return;
    }

    setPreview(intent);
    setErrorMessage(null);
  };

  const handleConfirmPreview = () => {
    if (!preview) return;
    createFromInput({
      name: preview.name,
      category: preview.category,
      keywords: preview.keywords,
      minPrice: preview.minPrice,
      maxPrice: preview.maxPrice,
    });
  };

  return (
    <section
      className={cn(
        "rounded-xl border border-primary/20 bg-linear-to-b from-primary/10 to-transparent",
        compact ? "p-4" : "p-6"
      )}
    >
      <div className={cn("space-y-2", compact ? "mb-3" : "mb-5")}>
        <h2 className={cn("font-semibold", compact ? "text-lg" : "text-2xl")}>
          Čo hľadáš?
        </h2>
        <p className="text-sm text-muted-foreground">
          Napíš alebo vyber šablónu — sledovanie spustíme za teba.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (preview) setPreview(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleParse();
              }
            }}
            placeholder="napr. iPhone 15 pod 400€ v BA"
            className="pl-9"
            aria-label="Čo hľadáš"
          />
        </div>
        <Button
          type="button"
          onClick={handleParse}
          disabled={!query.trim() || createMutation.isPending}
          className="shrink-0"
        >
          Začať sledovať
        </Button>
      </div>

      {preview && (
        <Card className="mt-4 border-primary/30">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">Budem sledovať</p>
              <p className="text-sm text-muted-foreground">
                {formatWatchIntentSummary(preview)}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setPreview(null)}>
                Zrušiť
              </Button>
              <Button
                size="sm"
                onClick={handleConfirmPreview}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? "Vytváram…" : "Potvrdiť"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {successMessage && (
        <p className="mt-3 rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary">
          {successMessage}
        </p>
      )}

      {errorMessage && (
        <p className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorMessage}
        </p>
      )}

      <div
        className={cn(
          "mt-4 gap-3",
          compact
            ? "flex overflow-x-auto pb-1 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden"
            : "grid sm:grid-cols-2 lg:grid-cols-3"
        )}
      >
        {WATCH_TEMPLATES.map((template) => {
          const Icon = TEMPLATE_ICONS[template.icon] ?? Settings;

          if (template.href) {
            return (
              <Link
                key={template.id}
                href={template.href}
                className={cn(
                  "group rounded-lg border border-border bg-card/80 p-4 transition-colors hover:border-primary/40 hover:bg-card",
                  compact && "min-w-42 shrink-0"
                )}
              >
                <TemplateCardContent
                  Icon={Icon}
                  title={template.title}
                  description={template.description}
                />
              </Link>
            );
          }

          return (
            <button
              key={template.id}
              type="button"
              disabled={createMutation.isPending}
              onClick={() => template.watch && createFromInput(template.watch)}
              className={cn(
                "group rounded-lg border border-border bg-card/80 p-4 text-left transition-colors hover:border-primary/40 hover:bg-card disabled:opacity-60",
                compact && "min-w-42 shrink-0"
              )}
            >
              <TemplateCardContent
                Icon={Icon}
                title={template.title}
                description={template.description}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}

function TemplateCardContent({
  Icon,
  title,
  description,
}: {
  Icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <>
      <Icon className="mb-2 h-5 w-5 text-primary" aria-hidden />
      <p className="font-medium leading-tight">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </>
  );
}
