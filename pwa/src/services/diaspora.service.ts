import apiClient from '@/lib/api-client';

/**
 * Back home (diaspora mode, owner 2026-12-03). People abroad follow home: their home area and up
 * to 10 places, light and alerts at a glance, and "Are you okay?" checks on family. Being abroad
 * is private: nothing here is ever shown to other people.
 */

export type Where = {
  abroad: boolean;
  countryCode: string | null;
  country: string | null;
  source: 'gps' | 'network' | 'unknown';
  livesAbroad: boolean;
  home: { lga?: string; state?: string } | null;
};

export type HomePlace = {
  id: string;
  kind: 'home' | 'followed';
  label: string;
  lga: string;
  state: string;
  lat: number | null;
  lng: number | null;
  light: 'off' | 'on';
  lightOffSince: string | null;
  alertsToday: number;
  postsToday: number;
  latestAlert: { id: string; title: string; createdAt: string } | null;
};

export type StateLgas = { state: string; lgas: Array<{ name: string; label?: string; lat: number; lng: number }> };

/** An area inside an LGA, for joining from a list: Lagos LCDAs, then wards. */
export type JoinArea = { name: string; kind: 'lcda' | 'ward'; lat: number; lng: number };

export type FamilyPerson = {
  id: string;
  name: string;
  username?: string;
  avatarUrl?: string;
  relationship: string | null;
  askedAt: string | null;
  answeredAt: string | null;
};

const data = <T,>(r: unknown) => ((r as { data?: T })?.data ?? r) as T;

export const diasporaService = {
  where: async (lat?: number, lng?: number) =>
    data<Where>(await apiClient.get('/geo/where', { params: lat != null && lng != null ? { lat, lng } : {} })),
  setLivesAbroad: async (livesAbroad: boolean) => data<{ livesAbroad: boolean }>(await apiClient.put('/geo/diaspora', { livesAbroad })),
  backHome: async () => data<{ places: HomePlace[] }>(await apiClient.get('/geo/back-home')).places ?? [],
  lgas: async () => data<{ states: StateLgas[] }>(await apiClient.get('/geo/lgas')).states ?? [],
  areas: async (state: string, lga: string) =>
    data<{ centre: { lat: number; lng: number } | null; areas: JoinArea[] }>(await apiClient.get('/geo/areas', { params: { state, lga } })),
  follow: async (p: { lga: string; state: string; label: string; lat: number; lng: number }) =>
    apiClient.post('/content/locations/follow', { lga: p.lga, state: p.state, label: p.label, location: { lat: p.lat, lng: p.lng } }),
  unfollow: async (lga: string) => apiClient.delete(`/content/locations/follow/${encodeURIComponent(lga)}`),
  family: async () => data<{ people: FamilyPerson[] }>(await apiClient.get('/safety/ask-ok/people')).people ?? [],
  askOk: async (userId: string) => apiClient.post(`/safety/ask-ok/${encodeURIComponent(userId)}`, {}),
  waiting: async () => data<{ askers: Array<{ id: string; name: string; avatarUrl?: string }> }>(await apiClient.get('/safety/ask-ok/waiting')).askers ?? [],
};
