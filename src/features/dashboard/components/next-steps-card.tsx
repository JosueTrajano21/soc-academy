import Link from "next/link";
import { ArrowRight, Flag } from "lucide-react";
import { Card } from "@/components/ui/card";

export interface NextStepRecommendation {
  id: string;
  label: string;
  href: string;
}

interface NextStepsCardProps {
  recommendations: readonly NextStepRecommendation[];
}

export function NextStepsCard({ recommendations }: NextStepsCardProps) {
  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]"
        >
          <Flag className="h-4 w-4" />
        </span>

        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Próximos Passos
          </h2>

          {recommendations.length === 0 ? (
            <div className="mt-1.5 space-y-2">
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Ainda não há recomendações automáticas do roadmap. Assim que os módulos
                forem iniciados na Fase 5, seus próximos tópicos aparecerão aqui.
              </p>
              <Link
                href="/configuracoes"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-cyan)] hover:text-[var(--accent-primary)]"
              >
                <span>Revisar perfil em Configurações</span>
                <ArrowRight aria-hidden="true" className="h-3 w-3" />
              </Link>
            </div>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {recommendations.map((step) => (
                <li key={step.id}>
                  <Link
                    href={step.href}
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    <ArrowRight
                      aria-hidden="true"
                      className="h-3 w-3 text-[var(--accent-cyan)]"
                    />
                    <span>{step.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
}
