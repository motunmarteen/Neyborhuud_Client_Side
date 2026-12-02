import apiClient from '@/lib/api-client';

/** Extra home proofs (2026-12-02): night check-ins (level 2) and a utility bill checked by the team (level 3). */

export type HomeProofStatus = {
  level: number;
  homeVerified: boolean;
  hasHome: boolean;
  nights: { done: number; needed: number; windowDays: number; verified: boolean; tonightDone: boolean; isNightNow: boolean };
  bill: { status: 'pending' | 'approved' | 'rejected'; provider: string | null; submittedAt: string; reason: string | null } | null;
};
export type PendingBill = { userId: string; name: string; username: string | null; area: string; provider: string | null; submittedAt: string; level: number };

export const homeProofService = {
  status: () => apiClient.get<HomeProofStatus>('/geo/home-proof'),
  night: (p: { latitude: number; longitude: number; accuracy?: number }) =>
    apiClient.post<{ done: number; needed: number; verified: boolean; justVerified: boolean }>('/geo/home-proof/night', p),
  bill: (file: File, provider?: string) => {
    const fd = new FormData();
    fd.append('bill', file);
    if (provider) fd.append('provider', provider);
    return apiClient.post<{ status: 'pending' }>('/geo/home-proof/bill', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  // Team review
  pending: () => apiClient.get<{ bills: PendingBill[] }>('/geo/home-proof/bills'),
  image: async (userId: string): Promise<string> => {
    const blob = (await apiClient.get(`/geo/home-proof/bills/${userId}/image`, { responseType: 'blob' })) as unknown as Blob;
    return URL.createObjectURL(blob);
  },
  review: (userId: string, approve: boolean, reason?: string) => apiClient.post(`/geo/home-proof/bills/${userId}/review`, { approve, reason }),
};

export const LEVEL_NAMES: Record<number, string> = {
  0: 'Not verified yet',
  1: 'Checked once by location',
  2: 'Confirmed at home on several nights',
  3: 'Utility bill checked',
  4: 'Vouched for by neighbours',
  5: 'Confirmed by your estate',
};
