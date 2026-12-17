import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, GraduationCap } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getPrimaryRoadmapViewModel } from "@/features/roadmaps/repositories/roadmap-repository";
import { CoursesCatalogWorkspace } from "@/features/study/components/courses-catalog-workspace";
import {
  getActiveContentSummaryByTopicId,
  getLessonProgressSummaryByTopicId,
} from "@/features/study/repositories/study-repository";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Cursos e Conteúdos",
};

export const dynamic = "force-dynamic";

export default async function CoursesPage() {
  const { userId } = await requireAuthenticatedUser();
  const [roadmap, contentByTopicId, lessonProgressByTopicId] = await Promise.all([
    getPrimaryRoadmapViewModel(userId),
    getActiveContentSummaryByTopicId(userId),
    getLessonProgressSummaryByTopicId(userId),
  ]);

  if (!roadmap) {
    return (
      <Card>
        <CardContent className="py-12">
          <EmptyState
            icon={<GraduationCap aria-hidden="true" className="h-5 w-5" />}
            title="Nenhum roadmap principal ativo"
            description="Ative ou crie um roadmap em Trilhas para organizar os conteúdos de estudo."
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

  return (
    <CoursesCatalogWorkspace
      roadmap={roadmap}
      contentByTopicId={contentByTopicId}
      lessonProgressByTopicId={lessonProgressByTopicId}
    />
  );
}
