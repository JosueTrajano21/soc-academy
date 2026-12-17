import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { AssessmentRunnerWorkspace } from "@/features/assessments/components/assessment-runner-workspace";
import { getAssessmentRunnerViewModel } from "@/features/assessments/repositories/assessments-repository";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

interface AssessmentPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ roadmap?: string }>;
}

export async function generateMetadata({
  params,
}: AssessmentPageProps): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Avaliação · ${slug}`,
  };
}

export default async function AssessmentRunnerPage({
  params,
  searchParams,
}: AssessmentPageProps) {
  const { userId } = await requireAuthenticatedUser();
  const { slug } = await params;
  const query = await searchParams;

  if (!slug || slug.length > 160) {
    notFound();
  }

  const vm = await getAssessmentRunnerViewModel(
    userId,
    slug,
    typeof query.roadmap === "string" ? query.roadmap : undefined,
  );

  if (!vm) {
    return (
      <Card>
        <CardContent className="py-12">
          <EmptyState
            icon={<ClipboardCheck aria-hidden="true" className="h-5 w-5" />}
            title="Avaliação não encontrada"
            description="Verifique se a avaliação foi publicada ou acesse a central de Avaliações."
            action={
              <Link
                href="/avaliacoes"
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Voltar para Avaliações</span>
              </Link>
            }
          />
        </CardContent>
      </Card>
    );
  }

  return <AssessmentRunnerWorkspace vm={vm} />;
}
