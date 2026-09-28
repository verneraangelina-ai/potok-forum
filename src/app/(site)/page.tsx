import { LayoutGrid } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeading } from "@/components/page-heading";
import { FeedControls } from "@/components/posts/feed-controls";
import { PostFeed } from "@/components/posts/post-feed";
import { FeedListSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import type { FeedSort, TopPeriod } from "@/lib/constants";
import { feedParamsSchema } from "@/lib/validation/public";
import { getCurrentStaff } from "@/server/auth/staff";
import { getAnonId } from "@/server/identity";
import { getFeedPage } from "@/server/queries/posts";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { sort, t: period } = feedParamsSchema.parse(await searchParams);

  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        eyebrow="Все ветки"
        title="Общая лента"
        description="Свежие обсуждения со всего форума. Писать можно без регистрации."
      />
      <FeedControls basePath="/" sort={sort} period={period} />
      <Suspense key={`${sort}-${period}`} fallback={<FeedListSkeleton />}>
        <HomeFeed sort={sort} period={period} />
      </Suspense>
    </div>
  );
}

async function HomeFeed({ sort, period }: { sort: FeedSort; period: TopPeriod }) {
  const [page, staff] = await Promise.all([
    getFeedPage({ sort, period, offset: 0, anonId: await getAnonId() }),
    getCurrentStaff(),
  ]);

  return (
    <PostFeed
      initial={page}
      query={{ boardSlug: null, sort, period }}
      canModerate={!!staff}
      emptyTitle={sort === "top" ? "За этот период постов нет" : "Постов пока нет"}
      emptyDescription="Выберите ветку и начните обсуждение первым."
      emptyAction={
        <Button variant="outline" asChild>
          <Link href="/boards">
            <LayoutGrid />
            Все ветки
          </Link>
        </Button>
      }
    />
  );
}
