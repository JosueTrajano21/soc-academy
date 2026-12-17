import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { LessonReaderWorkspace } from "@/features/study/components/lesson-reader-workspace";
import { getLessonReaderViewModel } from "@/features/study/repositories/study-repository";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

interface StudyLessonPageProps {
  params: Promise<{ slug: string; lessonSlug: string }>;
  searchParams: Promise<{ roadmap?: string }>;
}

export async function generateMetadata({
  params,
}: StudyLessonPageProps): Promise<Metadata> {
  const { lessonSlug } = await params;
  return {
    title: `Lição · ${lessonSlug}`,
  };
}

export default async function StudyLessonPage({
  params,
  searchParams,
}: StudyLessonPageProps) {
  const { userId } = await requireAuthenticatedUser();
  const { slug, lessonSlug } = await params;
  const query = await searchParams;

  if (!slug || slug.length > 160 || !lessonSlug || lessonSlug.length > 160) {
    notFound();
  }

  const reader = await getLessonReaderViewModel(
    userId,
    slug,
    lessonSlug,
    typeof query.roadmap === "string" ? query.roadmap : undefined,
  );

  if (!reader) {
    return (
      <Card>
        <CardContent className="py-12">
          <EmptyState
            icon={<BookOpen aria-hidden="true" className="h-5 w-5" />}
            title="Lição não encontrada neste curso"
            description="Verifique se a lição foi arquivada ou acesse o sumário completo do curso."
            action={
              <Link
                href={`/estudos/${encodeURIComponent(slug)}`}
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Voltar ao curso</span>
              </Link>
            }
          />
        </CardContent>
      </Card>
    );
  }

  return <LessonReaderWorkspace reader={reader} />;
}
