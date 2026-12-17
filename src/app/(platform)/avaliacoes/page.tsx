import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { AssessmentsHubWorkspace } from "@/features/assessments/components/assessments-hub-workspace";
import { getAssessmentsHubViewModel } from "@/features/assessments/repositories/assessments-repository";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Avaliações e Laboratórios",
};

export const dynamic = "force-dynamic";

export default async function AssessmentsPage() {
  const { userId } = await requireAuthenticatedUser();
  const hub = await getAssessmentsHubViewModel(userId);

  if (!hub) {
    return (
      <Card>
        <CardContent className="py-12">
          <EmptyState
            icon={<ClipboardCheck aria-hidden="true" className="h-5 w-5" />}
            title="Nenhum roadmap principal ativo"
            description="Ative um roadmap na seção Trilhas para visualizar avaliações e laboratórios vinculados ao currículo."
            action={
              <Link
                href="/trilhas"
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                <span>Ir para Trilhas</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            }
          />
        </CardContent>
      </Card>
    );
  }

  return <AssessmentsHubWorkspace hub={hub} />;
}
