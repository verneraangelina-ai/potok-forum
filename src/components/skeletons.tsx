import { Skeleton } from "@/components/ui/skeleton";

export function PostCardSkeleton() {
  return (
    <div className="rounded-2xl surface p-4 sm:p-5" aria-hidden>
      <div className="flex items-center gap-2">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="mt-3 h-5 w-4/5" />
      <Skeleton className="mt-3 h-3 w-full" />
      <Skeleton className="mt-2 h-3 w-2/3" />
      <div className="mt-4 flex gap-2">
        <Skeleton className="h-8 w-24 rounded-full" />
        <Skeleton className="h-8 w-32" />
      </div>
    </div>
  );
}

export function FeedSkeleton({ withHeading = true }: { withHeading?: boolean }) {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Загрузка ленты">
      {withHeading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
      ) : null}
      <Skeleton className="h-10 w-72 max-w-full rounded-xl" />
      {Array.from({ length: 4 }, (_, index) => (
        <PostCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function PostPageSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Загрузка поста">
      <Skeleton className="h-4 w-28" />
      <div className="rounded-2xl surface p-5 sm:p-7">
        <Skeleton className="h-3 w-48" />
        <Skeleton className="mt-4 h-8 w-4/5" />
        <Skeleton className="mt-6 h-3 w-full" />
        <Skeleton className="mt-2 h-3 w-full" />
        <Skeleton className="mt-2 h-3 w-3/4" />
        <Skeleton className="mt-6 h-8 w-40 rounded-full" />
      </div>
      <div className="rounded-2xl surface p-4 sm:p-6">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="mt-4 h-28 w-full" />
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="mt-6 flex gap-3">
            <Skeleton className="size-6" />
            <div className="flex-1">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="mt-2 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-3" role="status" aria-label="Загрузка">
      <div className="flex gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-8 w-36" />
      </div>
      <div className="overflow-hidden rounded-xl surface">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex gap-4 border-b border-border px-4 py-3 last:border-0">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function FeedListSkeleton() {
  return (
    <div className="flex flex-col gap-3" role="status" aria-label="Загрузка постов">
      {Array.from({ length: 4 }, (_, index) => (
        <PostCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function CommentsSkeleton() {
  return (
    <div
      className="rounded-2xl surface p-4 sm:p-6"
      role="status"
      aria-label="Загрузка комментариев"
    >
      <Skeleton className="h-5 w-36" />
      <Skeleton className="mt-4 h-28 w-full" />
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="mt-6 flex gap-3">
          <Skeleton className="size-6" />
          <div className="flex-1">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="mt-2 h-3 w-full" />
            <Skeleton className="mt-2 h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
