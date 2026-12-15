import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";

interface OverallProgressCardProps {
  progressPercent: number | null;
}

export function OverallProgressCard({ progressPercent }: OverallProgressCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="w-full text-center text-sm">
          Seu Progresso Geral
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center text-center">
        <ProgressRing
          value={progressPercent}
          label="Seu Progresso Geral"
          className="my-2"
        />
        <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-[var(--text-secondary)]">
          {progressPercent === null
            ? "Ainda não há dados persistidos de progresso. Seu percentual real será calculado a partir da Fase 5."
            : "Progresso calculado automaticamente com base nos tópicos ativos concluídos."}
        </p>
      </CardContent>
    </Card>
  );
}
