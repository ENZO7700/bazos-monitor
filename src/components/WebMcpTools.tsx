"use client";

import { useEffect } from "react";
import { runManualPoll } from "@/app/actions/poll";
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
