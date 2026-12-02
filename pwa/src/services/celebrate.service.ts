import apiClient from '@/lib/api-client';

/** Birthdays and special dates (owner 2026-11-28; privacy rule 2026-12-02). */

export type Occasion = 'birthday' | 'special' | 'joined';
export type Celebration = { occasion: Occasion; title: string; years?: number | null; specialId?: string };
export type FriendCelebrating = {
  id: string;
  name: string;
  username?: string;
  avatarUrl?: string;
  celebrating: Celebration[];
  wished: boolean;
};
export type Wish = { id: string; name: string; username?: string; avatarUrl?: string; message: string; occasion: Occasion; at: string };
export type SpecialDate = { id: string; label: string; kind: 'anniversary' | 'birthday' | 'other'; month: number; day: number; year: number | null; share: boolean };
export type CelebrateToday = {
  dayKey: string;
  name: string;
  celebrating: Celebration[];
  wishes: Wish[];
  friends: FriendCelebrating[];
  specialDates: SpecialDate[];
  hasBirthday: boolean;
  showBirthday: boolean;
  showBirthYear: boolean;
};

export const celebrateService = {
  today: () => apiClient.get<CelebrateToday>('/celebrate/today'),
  wish: (to: string, message: string, occasion?: Occasion) => apiClient.post('/celebrate/wish', { to, message, occasion }),
  addSpecial: (d: { label: string; kind: SpecialDate['kind']; month: number; day: number; year?: number | null; share: boolean }) =>
    apiClient.post<{ id: string }>('/celebrate/special-dates', d),
  shareSpecial: (id: string, share: boolean) => apiClient.patch(`/celebrate/special-dates/${id}`, { share }),
  removeSpecial: (id: string) => apiClient.delete(`/celebrate/special-dates/${id}`),
};
