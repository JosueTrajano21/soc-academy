import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Map } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { RoadmapWorkspace } from "@/features/roadmaps/components/roadmap-workspace";
import { getRoadmapViewModel } from "@/features/roadmaps/repositories/roadmap-repository";
import {
  getActiveContentSummaryByTopicId,
  getLessonProgressSummaryByTopicId,
} from "@/features/study/repositories/study-repository";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Roadmap",
};

export const dynamic = "force-dynamic";

interface RoadmapPageProps {
  searchParams: Promise<{
    slug?: string;
    topic?: string;
    view?: string;
  }>;
}

export default async function RoadmapPage({ searchParams }: RoadmapPageProps) {
  const { userId } = await requireAuthenticatedUser();
  const params = await searchParams;

  const [viewModel, contentSummaryByTopicId, lessonProgressByTopicId] =
    await Promise.all([
      getRoadmapViewModel(userId, {
        slug: typeof params.slug === "string" ? params.slug : undefined,
      }),
      getActiveContentSummaryByTopicId(userId),
      getLessonProgressSummaryByTopicId(userId),
    ]);

  if (!viewModel) {
    return (
      <Card>
        <CardContent className="py-12">
          <EmptyState
            icon={<Map aria-hidden="true" className="h-5 w-5" />}
            title="Nenhum roadmap encontrado"
            description="Crie ou restaure uma trilha de formação na página de Trilhas para começar a organizar módulos e tópicos."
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

  const initialView =
    params.view === "graph" || params.view === "manage" ? params.view : "guided";

  const publishedTopicIds = Object.values(contentSummaryByTopicId)
    .filter((item) => item.isPublished)
    .map((item) => item.topic_id);

  return (
    <RoadmapWorkspace
      viewModel={viewModel}
      initialTopicSlug={typeof params.topic === "string" ? params.topic : undefined}
      initialView={initialView}
      publishedTopicIds={publishedTopicIds}
      lessonProgressByTopicId={lessonProgressByTopicId}
    />
  );
}
