import apiClient from '@/lib/api-client';

/** Fans-Out (2026-12-11): what is trending in your area, worked out by the server every 5 minutes. */

export type FansCategory = 'safety' | 'talk' | 'market' | 'events' | 'work' | 'help' | 'notices';
export type FansStatus = 'new' | 'rising' | 'hot' | 'steady' | 'cooling';

export type FansPreview = {
  id: string;
  text: string;
  contentType: string;
  image: string | null;
  author: { name: string; username: string | null; avatarUrl: string | null };
  createdAt: string;
  likes: number;
  comments: number;
};

export type FansTrend = {
  id: string;
  rank: number;
  title: string;
  emoji: string;
  category: FansCategory;
  why: string;
  people: number;
  posts: number;
  growth: number;
  /** Activity in each of the last 12 hours, oldest first. */
  spark: number[];
  status: FansStatus;
  cover: string | null;
  area: string;
  firstSeenAt: string;
  updatedAt: string;
  previews: FansPreview[];
};

export type FansArea = { key: string; area: string; state: string | null };

export type FansOutView = {
  areas: FansArea[];
  area: FansArea | null;
  updatedAt: string | null;
  trends: FansTrend[];
};

export type FansTrendView = {
  trend: FansTrend & { live: boolean };
  posts: FansPreview[];
  more: FansTrend[];
};

export const fansOutService = {
  view: async (area?: string) => (await apiClient.get<FansOutView>('/fans-out', { params: area ? { area } : undefined })).data as FansOutView,
  top: async () => (await apiClient.get<{ area: FansArea | null; trends: FansTrend[] }>('/fans-out/top')).data as { area: FansArea | null; trends: FansTrend[] },
  trend: async (id: string) => (await apiClient.get<FansTrendView>(`/fans-out/${encodeURIComponent(id)}`)).data as FansTrendView,
};
