/**
 * FYI Bulletin Hooks
 * React Query hooks for FYI bulletin posts
 */

import { useInfiniteQuery } from "@tanstack/react-query";
import { fyiService } from "@/services/fyi.service";
import { Post } from "@/types/api";
import { personName } from '@/lib/personName';

function normalizeFYIItem(item: any): Post {
  const authorId = item.authorId || {};
  const firstName = authorId.firstName || "";
  const lastName = authorId.lastName || "";
  const name =
    personName(authorId) || authorId.username || "Unknown";

  // Keep everything the server sent (metadata, Helpful, repost state...). This used to rebuild the
  // post from a few fields: Lost & Found showed as plain FYI and counts were always 0 (2026-12-02).
  return {
    ...item,
    id: item._id?.toString() || item.id || "",
    content: item.body || item.content || "",
    body: item.body || item.content,
    author: {
      ...(typeof authorId === "object" ? authorId : {}),
      id: authorId._id?.toString() || authorId.id || "",
      name,
      firstName,
      lastName,
      username: authorId.username || "",
      avatarUrl: authorId.profilePicture || authorId.avatarUrl || null,
    },
    likes: item.likes ?? item.likesCount ?? item.likeCount ?? 0,
    comments: item.comments ?? item.commentsCount ?? item.commentCount ?? 0,
    shares: item.shares ?? item.sharesCount ?? item.shareCount ?? 0,
    views: item.views ?? item.viewsCount ?? item.viewCount ?? 0,
    isLiked: !!item.isLiked,
    isSaved: !!item.isSaved,
    isShared: !!item.isShared,
    isHelpful: !!item.isHelpful,
    helpfulCount: item.helpfulCount ?? item.helpfulVotes ?? 0,
    contentType: "fyi",
    metadata: item.metadata ?? {},
    tags: item.tags || [],
    media: Array.isArray(item.media) && item.media.length ? item.media : Array.isArray(item.mediaUrls) ? item.mediaUrls : [],
    location: item.location,
    createdAt: item.createdAt || new Date().toISOString(),
    updatedAt: item.updatedAt,
    fyiSubtype: item.metadata?.fyiType || item.fyiSubtype,
    priority: item.priority,
  };
}

/**
 * Fetch paginated FYI bulletins with optional filters
 */
export function useFYIList(filters?: {
  type?: string;
  priority?: string;
  feedTab?: string;
  lga?: string;
  state?: string;
}) {
  return useInfiniteQuery({
    queryKey: ["fyi", filters],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await fyiService.getBulletins({
        ...filters,
        page: pageParam as number,
        limit: 20,
      });
      const raw = response?.data as any;
      const items: any[] = Array.isArray(raw?.data)
        ? raw.data
        : Array.isArray(raw)
          ? raw
          : [];
      const pagination = raw?.pagination || {
        total: 0,
        page: pageParam,
        limit: 20,
        totalPages: 1,
      };
      return {
        fyi: items.map(normalizeFYIItem),
        pagination,
      };
    },
    getNextPageParam: (lastPage) => {
      const p = lastPage?.pagination;
      if (!p) return undefined;
      return p.page < p.totalPages ? p.page + 1 : undefined;
    },
    initialPageParam: 1,
  });
}
