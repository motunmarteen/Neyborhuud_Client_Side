/**
 * Huud Watch (neighbourhood watch volunteers) and neighbour vouching for a home address
 * (owner 2026-11-29). Server: NeyborHuud-ServerSide/src/modules/geo/geo.routes.ts.
 */
import apiClient from '@/lib/api-client';
import { geoService } from '@/services/geo.service';

export type WatchMember = {
  _id: string;
  userId: { _id: string; firstName?: string; lastName?: string; username?: string } | string;
  role: string;
  status: string;
  callSign?: string;
  patrolRadiusMeters?: number;
  joinedAt?: string;
};
export type WatchRoster = {
  communityId: string;
  totalEnrolled: number;
  activeOnDuty: number;
  vettedGuards: number;
  members: WatchMember[];
};
export type WatchAlertNote = { _id: string; title: string; body?: string; message?: string; createdAt: string };
export type VouchRequest = {
  id: string;
  status: 'open' | 'verified' | 'cancelled';
  vouches: number;
  needed: number;
  youVouched: boolean;
  createdAt: string;
  verifiedAt: string | null;
  person?: { name: string; username: string | null; memberSince: string | null };
};

export const huudWatchService = {
  roster: () => apiClient.get<WatchRoster>('/geo/huud-watch/roster'),
  join: (body: { callSign?: string; patrolRadiusMeters?: number }) => apiClient.post('/geo/huud-watch/join', body),
  leave: () => apiClient.post('/geo/huud-watch/leave', {}),
  /** Send a watch alert to every active watcher in your community (active members only). */
  sendAlert: (body: { message: string; severity: 'medium' | 'high' | 'critical'; locationText?: string }) =>
    apiClient.post<{ dispatchedCount: number }>('/geo/huud-watch/broadcast', body),
  /** Watch alerts you received (kept in your notifications). */
  recentAlerts: () =>
    apiClient.get<{ data?: WatchAlertNote[]; notifications?: WatchAlertNote[] } | WatchAlertNote[]>('/notifications', {
      params: { page: 1, limit: 10, type: 'huud_watch_alert' },
    }),

  myVouch: () => apiClient.get<{ homeVerified: boolean; request: VouchRequest | null }>('/geo/address-vouch/mine'),
  askVouch: () => apiClient.post<VouchRequest>('/geo/address-vouch/request', {}),
  cancelVouch: () => apiClient.delete('/geo/address-vouch/request'),
  vouchRequests: () => apiClient.get<{ canVouch: boolean; requests: VouchRequest[] }>('/geo/address-vouch/requests'),
  vouch: (requestId: string) => apiClient.post<VouchRequest>(`/geo/address-vouch/${requestId}/vouch`, {}),

  verifyHome: geoService.verifyUserBuilding.bind(geoService),
};
