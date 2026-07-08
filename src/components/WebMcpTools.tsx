"use client";

import { useEffect } from "react";
import { runManualPoll } from "@/app/actions/poll";
import {
  buildWatchPrefillUrl,
  parseWatchIntent,
} from "@/lib/parse-watch-intent";
import {
  injectOriginTrialToken,
  isThirdPartyOriginTrialToken,
} from "@/lib/webmcp-token";

export function WebMcpTools() {
  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_WEBMCP_ORIGIN_TRIAL_TOKEN;
    if (token && isThirdPartyOriginTrialToken(token)) {
      injectOriginTrialToken(token);
    }

    const modelContext = document.modelContext;
    if (!modelContext?.registerTool) return;

    modelContext.registerTool({
      name: "quick_start_watch",
      description:
        "Vytvorí sledovanie z prirodzeného textu (napr. iPhone 15 pod 400€). Pri nejasnom vstupe vráti odkaz na formulár.",
      inputSchema: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Čo používateľ hľadá, napr. iPhone 14 pod 350€",
          },
        },
        required: ["query"],
      },
      execute: async (input: { query?: string }) => {
        const query = input.query?.trim() ?? "";
        if (!query) throw new Error("Chýba parameter query");

        const intent = parseWatchIntent(query);
        if (intent.confidence === "low") {
          return {
            action: "prefill",
            url: buildWatchPrefillUrl(intent),
            intent,
          };
        }

        const response = await fetch("/api/watches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: intent.name,
            category: intent.category,
            keywords: intent.keywords,
            minPrice: intent.minPrice,
            maxPrice: intent.maxPrice,
          }),
        });

        if (!response.ok) {
          const err = await response.json().catch(() => ({ error: response.statusText }));
          throw new Error(err.error ?? "Nepodarilo sa vytvoriť sledovanie");
        }

        const watch = await response.json();
        const poll = await runManualPoll().catch(() => null);

        return { action: "created", watch, poll };
      },
    });

    modelContext.registerTool({
      name: "poll_listings",
      description: "Manuálne spustí obnovenie RSS feedov a načítanie nových inzerátov",
      inputSchema: { type: "object", properties: {} },
      execute: async () => {
        const result = await runManualPoll();
        return result;
      },
    });

    modelContext.registerTool({
      name: "list_watches",
      description: "Vráti zoznam aktívnych sledovaní inzerátov",
      inputSchema: { type: "object", properties: {} },
      execute: async () => {
        const response = await fetch("/api/watches");
        if (!response.ok) throw new Error("Nepodarilo sa načítať sledovania");
        return response.json();
      },
    });

    modelContext.registerTool({
      name: "get_stats",
      description: "Vráti štatistiky: aktívne sledovania, nové dnes, neprečítané",
      inputSchema: { type: "object", properties: {} },
      execute: async () => {
        const response = await fetch("/api/stats");
        if (!response.ok) throw new Error("Nepodarilo sa načítať štatistiky");
        return response.json();
      },
    });

    modelContext.registerTool({
      name: "navigate_listings",
      description: "Presmeruje používateľa na stránku so zoznamom inzerátov",
      inputSchema: { type: "object", properties: {} },
      execute: () => {
        window.location.href = "/listings";
        return { navigated: "/listings" };
      },
    });
  }, []);

  return null;
}
