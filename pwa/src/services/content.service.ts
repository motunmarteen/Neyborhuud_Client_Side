/**
 * Content Service
 * Handles posts, comments, and content-related API calls
 */

import apiClient from "@/lib/api-client";
import {
  extractVerificationIdentityInput,
  getVerificationTier,
  isCommunityVerified,
} from "@/lib/userVerification";
import {
  Post,
  Comment,
  PostDetails,
  PaginatedResponse,
  FeedResponse,
  CreatePostPayload,
  FeedTab,
  ContentType,
} from "@/types/api";
import { personName } from '@/lib/personName';

/**
 * Normalize a single feed item from API shape to Post.
 * API sends: id/_id, content, body, title, mediaUrls, authorId, likesCount, commentsCount, etc.
 */
function normalizeFeedItem(item: any): Post {
  const toCount = (...values: Array<unknown>) => {
    for (const value of values) {
      const num =
        typeof value === "string" ? Number(value) : typeof value === "number" ? value : NaN;
      if (Number.isFinite(num)) return num;
    }
    return 0;
  };
  const authorRaw =
    item?.author && typeof item.author === "object"
      ? item.author
      : item?.authorId && typeof item.authorId === "object"
        ? item.authorId
        : null;
  const authorIdString =
    typeof item?.authorId === "string"
      ? item.authorId
      : authorRaw?._id?.toString?.() ??
        authorRaw?.id?.toString?.() ??
        authorRaw?._id ??
        authorRaw?.id ??
        "";
  // Surname, Middle (other) name, First name (owner 2026-12-11); the stored "name" is only a fallback.
  const fullName = personName(authorRaw);
  const name = fullName || authorRaw?.name || authorRaw?.username || "";
  const verificationInput = extractVerificationIdentityInput(authorRaw as Record<string, unknown>);
  const verificationTier =
    (authorRaw?.verificationTier as Post["author"]["verificationTier"]) ??
    getVerificationTier(verificationInput);
  const postContent = item?.content ?? item?.body ?? "";
  return {
    id: item?.id ?? item?._id ?? "",
    content: postContent,
    body: item?.body ?? postContent,
    authorId: authorIdString,
    author: authorRaw || authorIdString
      ? {
          id: String(authorIdString ?? ""),
          name: name ?? "",
          username: authorRaw?.username ?? "",
          avatarUrl: authorRaw?.avatarUrl ?? authorRaw?.profilePicture ?? null,
          emailVerified: authorRaw?.emailVerified,
          identityVerified: authorRaw?.identityVerified,
          trustScore: authorRaw?.trustScore,
          firstName: authorRaw?.firstName,
          middleName: authorRaw?.middleName,
          lastName: authorRaw?.lastName,
          phoneNumber: authorRaw?.phoneNumber,
          bio: authorRaw?.bio,
          assignedCommunityId: authorRaw?.assignedCommunityId,
          createdAt: authorRaw?.createdAt,
          points: authorRaw?.points,
          vouchCount: authorRaw?.vouchCount,
          verificationTier,
          isVerified: isCommunityVerified(verificationInput),
        }
      : ({} as Post["author"]),
    media: item?.mediaUrls ?? item?.media,
    likes: toCount(item?.likesCount, item?.likeCount, item?.likes, item?.engagement?.likesCount),
    comments: toCount(
      item?.commentsCount,
      item?.commentCount,
      item?.comments,
      item?.engagement?.commentsCount,
      item?.metadata?.commentsCount,
    ),
    shares: toCount(item?.sharesCount, item?.shareCount, item?.shares, item?.repostsCount, item?.repostCount),
    views: toCount(item?.viewsCount, item?.viewCount, item?.views),
    isLiked: item?.isLiked,
    isSaved: item?.isSaved,
    isShared: !!(item?.isShared || item?.isReposted),
    isAcknowledged: item?.isAcknowledged,
    isAware: item?.isAware,
    isNearby: item?.isNearby,
    isSafe: item?.isSafe,
    confirmDisputeAction: item?.confirmDisputeAction ?? null,
    contentType: item?.contentType,
    severity: item?.severity,
    emergencyType: item?.emergencyType,
    verificationStatus: item?.verificationStatus,
    cardStyle: item?.cardStyle,
    _feedLayer: item?._feedLayer,
    availableActions: item?.availableActions,
    savedCollection: item?.savedCollection ?? null,
    createdAt: item?.createdAt ?? "",
    updatedAt: item?.updatedAt,
    location: item?.location,
    tags: item?.tags,
    type: item?.type,
    visibility: item?.visibility,
    isPinned: item?.isPinned,
    priority: item?.priority,
    culturalContext: item?.culturalContext,
    targetAudience: item?.targetAudience,
    helpfulCount: item?.helpfulCount ?? 0,
    isHelpful: !!item?.isHelpful,
    fyiSubtype: item?.metadata?.fyiType ?? item?.fyiSubtype,
    fyiStatus: item?.metadata?.status ?? item?.fyiStatus,
    expiresAt: item?.expiresAt ?? item?.metadata?.expiryDate,
    endorsements: item?.endorsements,
    metadata: item?.metadata,
    // Card details (2026-12-22): these were dropped here, so market posts said
    // "Price on request" and event/help cards lost their dates, venue and amounts.
    price: item?.price,
    currency: item?.currency,
    itemCategory: item?.itemCategory,
    itemCondition: item?.itemCondition,
    deliveryOption: item?.deliveryOption,
    isNegotiable: item?.isNegotiable,
    availability: item?.availability,
    eventDate: item?.eventDate,
    eventTime: item?.eventTime,
    venue: item?.venue,
    ticketInfo: item?.ticketInfo,
    ticketPrice: item?.ticketPrice,
    helpCategory: item?.helpCategory,
    targetAmount: item?.targetAmount,
    amountReceived: item?.amountReceived,
    mood: item?.mood,
    parentId: item?.parentId?.toString?.() ?? item?.parentId,
    quotedPost: item?.quotedPost ? normalizeFeedItem(item.quotedPost) : undefined,
    repostedBy: item?.repostedBy ? {
      id: item.repostedBy._id?.toString() || item.repostedBy.id,
      name: personName(item.repostedBy) || item.repostedBy.name || item.repostedBy.username,
      username: item.repostedBy.username,
      avatarUrl: item.repostedBy.avatarUrl || item.repostedBy.profilePicture
    } : undefined,
    repostId: item?.repostId?.toString?.() ?? item?.repostId,
    _isSimpleRepostUnrolled: item?._isSimpleRepostUnrolled,
  };
}

/** Normalize feed response: backend returns data.content and data.pagination (GET /feed, GET /content/posts) */
function normalizeFeedResponse<T>(res: any): FeedResponse<T> {
  const raw =
    res?.content ?? res?.data?.content ?? res?.data?.data?.content ?? [];
  const list = Array.isArray(raw) ? raw : [];
  const content = list.map((item: any) =>
    normalizeFeedItem(item),
  ) as unknown as T[];
  const p = res?.pagination ??
    res?.data?.pagination ?? {
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 0,
    };
  const totalPages =
    p.totalPages ?? (p.limit ? Math.ceil((p.total ?? 0) / p.limit) : 0);
  const pagination = {
    total: p.total ?? 0,
    page: p.page ?? 1,
    limit: p.limit ?? 20,
    totalPages,
    hasMore: (p.page ?? 1) < totalPages,
  };

  // Preserve metadata from response
  const meta = res?.meta ?? res?.data?.meta;

  return { content, pagination, meta };
}

export const contentService = {
  // ==================== Posts ====================

  /**
   * Create a new post
   */
  async createPost(
    payload: CreatePostPayload,
    onProgress?: (progress: number) => void,
  ) {
    if (payload.media && payload.media.length > 0) {
      // Build all non-file fields for the FormData upload.
      // Objects must be JSON-stringified so multer sends them as single
      // string values that the backend's normalizeFormData can parse.
      const { media: _files, ...rest } = payload;
      const additionalData: Record<string, unknown> = {
        ...rest,
        contentType: payload.contentType || "post",
        // Serialize objects as JSON strings so multer doesn't split them
        // into bracket-notation keys (location[latitude]) which get lost.
        location: payload.location
          ? JSON.stringify(payload.location)
          : undefined,
        targetAudience: payload.targetAudience
          ? JSON.stringify(payload.targetAudience)
          : undefined,
        venue: (payload as any).venue
          ? JSON.stringify((payload as any).venue)
          : undefined,
        helpRequestPayment: payload.helpRequestPayment
          ? JSON.stringify(payload.helpRequestPayment)
          : undefined,
      };
      return await apiClient.uploadFiles<Post>(
        "/content/posts",
        payload.media,
        additionalData,
        onProgress,
      );
    }

    return await apiClient.post<Post>("/content/posts", {
      ...payload,
      contentType: payload.contentType || "post",
    });
  },

  /**
   * Get location-based feed (primary feed endpoint)
   * Falls back to /content/posts if /feed is 404 or 500 (server error)
   */
  async getLocationFeed(
    latitude: number | null,
    longitude: number | null,
    options?: {
      radius?: number;
      category?: string;
      page?: number;
      limit?: number;
      ranked?: boolean;
      feedTab?: FeedTab;
      contentType?: ContentType;
      departmentId?: string;
      priority?: string;
      fyiSubtype?: string;
    },
  ): Promise<FeedResponse<Post>> {
    try {
      const res = await apiClient.get<any>("/feed", {
        params: {
          lat: latitude ?? undefined,
          lng: longitude ?? undefined,
          radius: options?.radius || 5000,
          category: options?.category,
          page: options?.page || 1,
          limit: options?.limit || 20,
          ranked: options?.ranked || undefined,
          feedTab: options?.feedTab,
          contentType: options?.contentType || undefined,
          departmentId: options?.departmentId || undefined,
          priority: options?.priority || undefined,
          fyiSubtype: options?.fyiSubtype || undefined,
        },
      });
      return normalizeFeedResponse<Post>(res);
    } catch (error: any) {
      const status = error.response?.status;
      const isUnavailable =
        status === 404 || status === 500 || status === 502 || status === 503;
      if (isUnavailable) {
        const res = await apiClient.get<any>("/content/posts", {
          params: {
            page: options?.page || 1,
            limit: options?.limit || 20,
            filter: "neighborhood",
          },
        });
        return normalizeFeedResponse<Post>(res);
      }
      throw error;
    }
  },

  /**
   * Get posts (feed) – returns { content: Post[], pagination }
   */
  async getPosts(
    page = 1,
    limit = 20,
    filter?: "all" | "friends" | "neighborhood",
  ): Promise<FeedResponse<Post>> {
    const res = await apiClient.get<any>("/content/posts", {
      params: { page, limit, filter },
    });
    return normalizeFeedResponse<Post>(res);
  },

  /**
   * Get a single post
   */
  async getPost(postId: string): Promise<PostDetails> {
    const res = await apiClient.get<any>(`/content/posts/${postId}`);
    // The response is { success: true, data: { content, comments } }
    const data = res.data?.data || res.data || res;

    return {
      content: normalizeFeedItem(data.content),
      comments: (data.comments || []).map((c: any) => this.normalizeComment(c)),
    };
  },

  /**
   * Normalize comment structure
   */
  normalizeComment(c: any): Comment {
    return {
      id: c.id ?? c._id ?? "",
      _id: c._id,
      body: c.body || c.content || "",
      mediaUrls: c.mediaUrls || [],
      sticker: c.sticker === true,
      userId: c.userId,
      parentId: c.parentId,
      replies: (c.replies || []).map((r: any) => this.normalizeComment(r)),
      likes: Number(c.likes ?? c.likesCount ?? 0) || 0,
      isLiked: Boolean(c.isLiked),
      createdAt: c.createdAt || "",
      updatedAt: c.updatedAt,
    };
  },

  /**
   * Update a post
   */
  async updatePost(postId: string, data: Partial<CreatePostPayload> & { editReason?: string }) {
    return await apiClient.patch<Post>(`/content/${postId}`, data);
  },

  /**
   * Delete a post (soft delete)
   */
  async deletePost(postId: string) {
    return await apiClient.delete(`/content/${postId}`);
  },

  /**
   * Get edit history for a post
   */
  async getEditHistory(postId: string) {
    return await apiClient.get<{ history: Array<{ _id: string; title: string; body: string; editReason: string; versionNumber: number; createdAt: string }> }>(`/content/${postId}/history`);
  },

  /**
   * Like a post
   */
  async likePost(postId: string) {
    return await apiClient.post<{ isLiked: boolean; likesCount: number }>(`/content/posts/${postId}/like`, { liked: true });
  },

  /**
   * Unlike a post. The body says what you want, so a repeated or late tap never flips it back
   * (likes were being lost when two taps crossed; 2026-12-11).
   */
  async unlikePost(postId: string) {
    return await apiClient.post<{ isLiked: boolean; likesCount: number }>(`/content/posts/${postId}/like`, { liked: false });
  },

  /** Like or unlike, saying which. */
  async setPostLike(postId: string, liked: boolean) {
    return liked ? this.likePost(postId) : this.unlikePost(postId);
  },

  /**
   * Save a post
   */
  async savePost(postId: string) {
    return await apiClient.post(`/content/posts/${postId}/save`, {});
  },

  /**
   * Repost or quote-repost a post
   */
  async repostPost(postId: string, comment?: string, location?: { lat: number; lng: number }) {
    return await apiClient.post(`/content/posts/${postId}/repost`, {
      content: comment?.trim() ?? '',
      location,
    });
  },

  /**
   * Remove a repost of a post
   */
  async unrepostPost(postId: string) {
    return await apiClient.delete(`/content/posts/${postId}/repost`);
  },

  /**
   * Unsave a post.
   * Uses POST with `{ unsave: true }` so it works on APIs that don't expose DELETE /save yet.
   */
  async unsavePost(postId: string) {
    return await apiClient.post(`/content/posts/${postId}/save`, { unsave: true });
  },

  /**
   * Get saved posts
   */
  async getSavedPosts(page = 1, limit = 20) {
    return await apiClient.get<PaginatedResponse<Post>>("/content/saved", {
      params: { page, limit },
    });
  },

  /**
   * Report a post
   */
  async reportPost(postId: string, reason: string, description?: string) {
    return await apiClient.post(`/content/posts/${postId}/report`, {
      reason,
      description,
    });
  },

  /**
   * Get posts by user
   */
  async getUserPosts(
    userId: string,
    page = 1,
    limit = 20,
  ): Promise<FeedResponse<Post>> {
    try {
      const res = await apiClient.get<any>(`/content/users/${userId}/posts`, {
        params: { page, limit },
      });

      // Backend returns: { success, message, data: { posts, pagination, user } }
      const postsData = res.data?.posts || [];
      const paginationData = res.data?.pagination || {};

      return {
        content: postsData.map((item: any) => normalizeFeedItem(item)),
        pagination: {
          total: paginationData.total || 0,
          page: paginationData.page || 1,
          limit: paginationData.limit || 20,
          totalPages: paginationData.pages || 0,
          hasMore: paginationData.hasMore || false,
        },
      };
    } catch (error: any) {
      // If endpoint doesn't exist (404), return empty result
      if (error?.response?.status === 404) {
        return {
          content: [],
          pagination: {
            total: 0,
            page: 1,
            limit: 20,
            totalPages: 0,
            hasMore: false,
          },
        };
      }

      // Re-throw other errors
      throw error;
    }
  },

  // ==================== Comments ====================

  /**
   * Get comments for a post
   */
  async getComments(postId: string, page = 1, limit = 20) {
    return await apiClient.get<PaginatedResponse<Comment>>(
      `/content/posts/${postId}/comments`,
      {
        params: { page, limit },
      },
    );
  },

  /**
   * Create a comment
   */
  async createComment(
    postId: string,
    payload: { body: string; mediaUrls?: string[]; sticker?: boolean; parentId?: string },
  ) {
    return await apiClient.post<Comment>(
      `/content/posts/${postId}/comments`,
      payload,
    );
  },

  /**
   * Delete a comment
   */
  async deleteComment(postId: string, commentId: string) {
    return await apiClient.delete(
      `/content/posts/${postId}/comments/${commentId}`,
    );
  },

  /**
   * Like a comment
   */
  async likeComment(commentId: string) {
    return await apiClient.post<{ isLiked: boolean; likesCount: number }>(`/content/comments/${commentId}/like`, { liked: true });
  },

  /**
   * Unlike a comment
   */
  async unlikeComment(commentId: string) {
    return await apiClient.delete(`/content/comments/${commentId}/like`);
  },

  /**
   * Get replies to a comment
   */
  async getCommentReplies(commentId: string, page = 1, limit = 10) {
    return await apiClient.get<PaginatedResponse<Comment>>(
      `/content/comments/${commentId}/replies`,
      {
        params: { page, limit },
      },
    );
  },

  /**
   * Report a comment
   */
  async reportComment(commentId: string, reason: string, description?: string) {
    return await apiClient.post(`/content/comments/${commentId}/report`, {
      reason,
      description,
    });
  },

  // ==================== Emergency Actions ====================

  /** Toggle "I acknowledge this alert" */
  async acknowledgePost(postId: string) {
    return await apiClient.post(`/content/posts/${postId}/acknowledge`);
  },

  /** Toggle "I'm Aware" of this emergency */
  async toggleImAware(postId: string) {
    return await apiClient.post(`/content/posts/${postId}/aware`);
  },

  /** Toggle "I'm Nearby" — contributes to community verification */
  async toggleImNearby(postId: string) {
    return await apiClient.post(`/content/posts/${postId}/nearby`);
  },

  /** Toggle "I'm Safe" — mark yourself as safe */
  async toggleSafeMark(postId: string) {
    return await apiClient.post(`/content/posts/${postId}/safe`);
  },

  /** Confirm or dispute an emergency post */
  async confirmOrDispute(postId: string, action: "confirm" | "dispute") {
    return await apiClient.post(`/content/posts/${postId}/confirm-dispute`, {
      action,
    });
  },

  /** Update help request received amount */
  async updateHelpRequestAmount(postId: string, amountReceived: number) {
    return await apiClient.patch(`/content/posts/${postId}/amount`, {
      amountReceived,
    });
  },

  // ==================== Community Emergency Post ====================

  /**
   * POST /api/v1/content/emergency
   * Create a community emergency alert (NOT SOS — this is a community post).
   */
  async createEmergencyPost(payload: {
    title: string;
    body: string;
    severity: "low" | "medium" | "critical";
    emergencyType?: "crime" | "danger" | "missing_person" | "fire" | "accident" | "suspicious_activity";
    location?: { lat?: number; lng?: number; lga?: string; state?: string; address?: string };
    mediaUrls?: string[];
  }) {
    return await apiClient.post("/content/emergency", payload);
  },

  /**
   * GET /api/v1/feed?contentType=emergency
   * Fetch community emergency posts from the feed (filtered).
   */
  async getEmergencyFeed(params?: { page?: number; limit?: number; lga?: string }) {
    return await apiClient.get("/feed", {
      params: { contentType: "emergency", ...(params ?? {}) },
    });
  },

  /**
   * Get the chain of reposts for a post
   */
  async getRepostChain(postId: string) {
    const res = await apiClient.get<any>(`/content/posts/${postId}/repost-chain`) as any;
    return res.data?.data?.chain || res.data?.chain || res.chain || [];
  },
};
