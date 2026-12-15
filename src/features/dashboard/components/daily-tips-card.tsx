"use client";

import { useState } from "react";
import { Lightbulb, RefreshCw } from "lucide-react";
import { EDITORIAL_SECURITY_TIPS } from "@/components/layout/navigation-config";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function DailyTipsCard() {
  const [tipIndex, setTipIndex] = useState(0);
  const currentTip = EDITORIAL_SECURITY_TIPS[tipIndex] ?? EDITORIAL_SECURITY_TIPS[0];

  if (!currentTip) return null;

  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--status-warning)]/30 bg-[var(--status-warning-soft)] text-[var(--status-warning)]"
        >
          <Lightbulb className="h-4 w-4" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Dicas do Dia
              </h2>
              <Badge variant="warning">Editorial</Badge>
            </div>

            <button
              type="button"
              onClick={() =>
                setTipIndex((prev) => (prev + 1) % EDITORIAL_SECURITY_TIPS.length)
              }
              aria-label="Ver próxima dica editorial"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
            >
              <RefreshCw aria-hidden="true" className="h-3 w-3" />
              <span>Outra dica</span>
            </button>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            <span className="font-medium text-[var(--text-primary)]">
              {currentTip.category}:
            </span>{" "}
            {currentTip.text}
          </p>
        </div>
      </div>
    </Card>
  );
}
