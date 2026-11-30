/**
 * Ride Shield (owner 2026-11-30): the car on a Safe trip. The plate check mirrors the server's
 * (NeyborHuud-ServerSide/src/modules/safety/ride.ts): case, spaces and dashes ignored, look-alike
 * characters (0/O, 1/I, 5/S, 8/B, 2/Z) count as the same. The server makes the final call.
 */

import apiClient from '@/lib/api-client';

export const RIDE_KINDS = [
  { id: 'ride_app', label: 'Ride app (Uber, Bolt, inDrive…)', short: 'Ride app car' },
  { id: 'taxi', label: 'Taxi', short: 'Taxi' },
  { id: 'keke', label: 'Keke', short: 'Keke' },
  { id: 'okada', label: 'Okada', short: 'Okada' },
  { id: 'bus', label: 'Bus or danfo', short: 'Bus' },
  { id: 'friend', label: "Friend's car", short: "Friend's car" },
  { id: 'other', label: 'Other', short: 'Car' },
] as const;
export type RideKind = (typeof RIDE_KINDS)[number]['id'];

export type Ride = {
  kind: RideKind;
  bookedPlate?: string;
  seenPlate?: string;
  plateMatch?: boolean;
  colour?: string;
  model?: string;
  driverName?: string;
  photoUrl?: string;
};

const SAME: Record<string, string> = { O: '0', I: '1', L: '1', S: '5', B: '8', Z: '2', Q: '0', D: '0' };

export function normalizePlate(p: unknown): string {
  return typeof p === 'string' ? p.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) : '';
}

export function platesMatch(booked: unknown, seen: unknown): boolean | undefined {
  const a = normalizePlate(booked);
  const b = normalizePlate(seen);
  if (a.length < 5 || b.length < 5) return undefined;
  const fold = (x: string) => x.replace(/[OILSBZQD]/g, (c) => SAME[c] ?? c);
  return fold(a) === fold(b);
}

export const rideKindLabel = (k?: string) => RIDE_KINDS.find((r) => r.id === k)?.short ?? 'Car';

/** "red Toyota Corolla" */
export const rideCar = (r?: Ride | null) => [r?.colour, r?.model].filter(Boolean).join(' ');

/** Upload the car photo through the app's media upload; returns its https link. */
export async function uploadCarPhoto(file: File): Promise<string> {
  const res = await apiClient.uploadFiles<{ files: { url: string }[] }>('/media/upload', [file]);
  const d = ((res as { data?: { files?: { url: string }[] } })?.data ?? res) as { files?: { url: string }[] };
  const url = d.files?.[0]?.url;
  if (!url) throw new Error("The photo didn't upload. Try again.");
  return url;
}
