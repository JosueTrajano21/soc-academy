import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FlaskConical } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ActivityLabWorkspace } from "@/features/assessments/components/activity-lab-workspace";
import { getActivityLabViewModel } from "@/features/assessments/repositories/assessments-repository";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

interface ActivityLabPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ roadmap?: string }>;
}

export async function generateMetadata({
  params,
}: ActivityLabPageProps): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Laboratório · ${slug}`,
  };
}

export default async function ActivityLabPage({
  params,
  searchParams,
}: ActivityLabPageProps) {
  const { userId } = await requireAuthenticatedUser();
  const { slug } = await params;
  const query = await searchParams;

  if (!slug || slug.length > 160) {
    notFound();
  }

  const vm = await getActivityLabViewModel(
    userId,
    slug,
    typeof query.roadmap === "string" ? query.roadmap : undefined,
  );

  if (!vm) {
    return (
      <Card>
        <CardContent className="py-12">
          <EmptyState
            icon={<FlaskConical aria-hidden="true" className="h-5 w-5" />}
            title="Laboratório prático não encontrado"
            description="Verifique se a atividade prática está publicada ou acesse a central de Avaliações."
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

  return <ActivityLabWorkspace vm={vm} />;
}
