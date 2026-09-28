/**
 * Типы данных, которые сервер передаёт в клиентские компоненты публичной части.
 * В них никогда не попадают anonId и ipHash.
 */

export type VoteValue = -1 | 0 | 1;

export type BoardSummary = {
  id: number;
  slug: string;
  title: string;
  description: string;
  isLocked: boolean;
};

export type BoardWithCount = BoardSummary & { postCount: number };

export type BoardDetail = BoardSummary & { rules: string };

export type PostCardData = {
  id: number;
  url: string;
  title: string;
  excerpt: string;
  imageUrl: string | null;
  linkUrl: string | null;
  linkHost: string | null;
  authorName: string;
  createdAt: string;
  score: number;
  commentCount: number;
  isPinned: boolean;
  isLocked: boolean;
  board: { slug: string; title: string };
  myVote: VoteValue;
};

export type PostDetail = PostCardData & {
  body: string;
  boardIsLocked: boolean;
};

export type CommentNodeData = {
  id: number;
  parentId: number | null;
  depth: number;
  /** Удалён модератором, но оставлен в дереве, потому что у него есть ответы. */
  isDeleted: boolean;
  body: string | null;
  authorName: string | null;
  createdAt: string;
  /** Общее число видимых ответов во всём поддереве. */
  descendantCount: number;
  children: CommentNodeData[];
  /** true, если ответы не показаны из-за ограничения глубины — нужна ссылка «Продолжить ветку». */
  isTruncated: boolean;
};

export type FeedPage = {
  posts: PostCardData[];
  hasMore: boolean;
};
