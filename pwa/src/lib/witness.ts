/**
 * "Someone else needs help" (Sentinel merge 3, owner 2026-11-30). The witness side of the one emergency
 * door: SOS is for you, this is for someone else. Each kind maps to the server's emergency record, the
 * neighbour alert type, first-aid lessons, and whether neighbours are told by default.
 */

import type { EmergencyType } from '@/services/safety.service';

export type WitnessKind = 'fire' | 'medical' | 'crash' | 'robbery' | 'kidnapping' | 'flood' | 'other';
type PostType = 'crime' | 'danger' | 'missing_person' | 'fire' | 'accident' | 'suspicious_activity';

export const WITNESS_KINDS: {
  id: WitnessKind;
  icon: string;
  label: string;
  type: EmergencyType;
  postType: PostType;
  lessons: string[];
  /** Neighbours nearby are in danger too, so "Tell neighbours" starts on. */
  tellByDefault: boolean;
}[] = [
  { id: 'fire', icon: '🔥', label: 'Fire', type: 'fire', postType: 'fire', lessons: ['fire-escape', 'burns'], tellByDefault: true },
  { id: 'medical', icon: '🚑', label: 'Someone is hurt or unwell', type: 'medical', postType: 'danger', lessons: ['cpr-adult', 'recovery-position', 'bleeding', 'seizure'], tellByDefault: false },
  { id: 'crash', icon: '🚗', label: 'Road crash', type: 'accident', postType: 'accident', lessons: ['road-crash', 'bleeding'], tellByDefault: false },
  { id: 'robbery', icon: '⚠️', label: 'Robbery or attack', type: 'armed_robbery', postType: 'crime', lessons: ['robbery-kidnap', 'bleeding'], tellByDefault: true },
  { id: 'kidnapping', icon: '🚨', label: 'Kidnapping', type: 'kidnapping', postType: 'crime', lessons: ['robbery-kidnap'], tellByDefault: true },
  { id: 'flood', icon: '🌊', label: 'Flood', type: 'natural_disaster', postType: 'danger', lessons: ['flood'], tellByDefault: true },
  { id: 'other', icon: '❓', label: 'Something else', type: 'other', postType: 'danger', lessons: [], tellByDefault: false },
];

export const witnessKind = (id: WitnessKind) => WITNESS_KINDS.find((k) => k.id === id)!;

/** Server report severity → neighbour alert severity (the post has no "high"). */
export const postSeverity = (s: 'high' | 'critical'): 'medium' | 'critical' => (s === 'critical' ? 'critical' : 'medium');

/** Neighbour alert title and body from what the witness chose and typed. */
export function witnessPost(kind: WitnessKind, note: string, place?: string): { title: string; body: string } {
  const k = witnessKind(kind);
  const where = place?.trim() ? ` near ${place.trim()}` : ' nearby';
  const title = `${k.id === 'other' ? 'Emergency' : k.label}${where}`.slice(0, 120);
  const body = note.trim() || `${k.label} happening now${where}. Stay safe and call 112 if you can help.`;
  return { title, body: body.slice(0, 1000) };
}
