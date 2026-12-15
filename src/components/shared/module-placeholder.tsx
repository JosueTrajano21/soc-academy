import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

interface ModulePlaceholderProps {
  title: string;
  subtitle: string;
  phaseLabel: string;
  icon: ReactNode;
  plannedCapabilities: readonly string[];
}

export function ModulePlaceholder({
  title,
  subtitle,
  phaseLabel,
  icon,
  plannedCapabilities,
}: ModulePlaceholderProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              {title}
            </h1>
            <Badge variant="accent">{phaseLabel}</Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>
        </div>

        <Link href="/" className={buttonClasses({ variant: "secondary", size: "sm" })}>
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Voltar ao Início</span>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Layers aria-hidden="true" className="h-4 w-4 text-[var(--accent-cyan)]" />
            <span>Módulo em preparação</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <EmptyState
            icon={icon}
            title={`O módulo ${title} será ativado na ${phaseLabel}`}
            description="A rota e a navegação já fazem parte da estrutura oficial da SOC Academy. Nenhum dado fictício é exibido antes da persistência real e das regras de negócio correspondentes."
          />

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Escopo planejado para esta área
            </p>
            <ul className="mt-3 grid gap-2 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
              {plannedCapabilities.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
