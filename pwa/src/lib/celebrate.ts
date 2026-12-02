import type { Celebration } from '@/services/celebrate.service';

/** Plain words and pictures for birthdays and special dates. */

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function dayMonth(month: number, day: number): string {
  return `${day} ${MONTHS[month - 1] ?? ''}`.trim();
}

export function occasionEmoji(c: Pick<Celebration, 'occasion'>): string {
  return c.occasion === 'birthday' ? '🎂' : c.occasion === 'joined' ? '🏡' : '💐';
}

/** The greeting for the person whose day it is. */
export function greeting(name: string, c: Celebration[]): string {
  const who = name ? `, ${name}` : '';
  const first = c[0];
  if (!first) return '';
  if (first.occasion === 'birthday') return `Happy birthday${who}!`;
  if (first.occasion === 'joined') return `Happy ${first.title}${who}!`;
  return `Happy ${first.title.toLowerCase()}${who}!`;
}

/** What a friend sees: what they celebrate, never how many years (except years on NeyborHuud). */
export function friendLine(c: Celebration[]): string {
  return c.map((x) => (x.occasion === 'birthday' ? 'Birthday today' : x.title)).join(' · ');
}

export const WISH_PRESETS: Record<Celebration['occasion'], string[]> = {
  birthday: ['Happy birthday! Many happy returns.', 'Happy birthday! Wishing you a great year ahead.', 'God bless your new age.'],
  special: ['Congratulations! Wishing you many more.', 'Happy anniversary! Enjoy your day.', 'Thinking of you today.'],
  joined: ['Congratulations! Thank you for looking out for the area.', 'Happy NeyborHuud anniversary!'],
};

/** Confetti only once a day, per account, per phone. */
export function firstOpenToday(userId: string, dayKey: string): boolean {
  const k = `nh_celebrated_${userId}`;
  try {
    if (localStorage.getItem(k) === dayKey) return false;
    localStorage.setItem(k, dayKey);
  } catch {
    /* private mode: celebrate anyway */
  }
  return true;
}
