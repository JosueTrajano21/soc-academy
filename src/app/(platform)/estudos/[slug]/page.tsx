import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TopicStudyWorkspace } from "@/features/study/components/topic-study-workspace";
import { getTopicStudyViewModel } from "@/features/study/repositories/study-repository";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

interface StudyTopicPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ roadmap?: string }>;
}

export async function generateMetadata({
  params,
}: StudyTopicPageProps): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Estudo · ${slug}`,
  };
}

export default async function StudyTopicPage({
  params,
  searchParams,
}: StudyTopicPageProps) {
  const { userId } = await requireAuthenticatedUser();
  const { slug } = await params;
  const query = await searchParams;

  if (!slug || slug.length > 160) {
    notFound();
  }

  const study = await getTopicStudyViewModel(
    userId,
    slug,
    typeof query.roadmap === "string" ? query.roadmap : undefined,
  );

  if (!study) {
    return (
      <Card>
        <CardContent className="py-12">
          <EmptyState
            icon={<BookOpen aria-hidden="true" className="h-5 w-5" />}
            title="Tópico não encontrado no seu roadmap"
            description="Verifique se o tópico foi arquivado ou acesse a trilha ativa pelo Roadmap."
            action={
              <Link
                href="/roadmap"
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Voltar ao Roadmap</span>
              </Link>
            }
          />
        </CardContent>
      </Card>
    );
  }

  return <TopicStudyWorkspace study={study} />;
}
