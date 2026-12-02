'use client';

/**
 * New posts while you read (owner 2026-12-02: "like Twitter shows new posts"). Every 30 seconds, and
 * when you come back to the app, quietly looks at the newest page of the same Feed (same area and
 * filter) and keeps the posts that are newer than the newest one you already have, and that you have
 * not posted yourself. Ranked feeds reshuffle, so only "newer than what you have" counts as new.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { contentService } from '@/services/content.service';
import type { Post } from '@/types/api';

const EVERY_MS = 30_000;
const idOf = (p: Post) => p.id || (p as { _id?: string })._id || '';
const timeOf = (p: Post) => Date.parse(p.createdAt || '') || 0;

export function useNewPosts(opts: {
  enabled: boolean;
  lat: number | null;
  lng: number | null;
  params: Parameters<typeof contentService.getLocationFeed>[2];
  loaded: Post[];
  myId?: string | null;
}) {
  const { enabled, lat, lng, params, loaded, myId } = opts;
  const [fresh, setFresh] = useState<Post[]>([]);
  // Read the latest values inside the timer without restarting it.
  const latest = useRef({ lat, lng, params, loaded, myId });
  latest.current = { lat, lng, params, loaded, myId };
  const paramsKey = JSON.stringify(params ?? {});

  const check = useCallback(async () => {
    const { lat: la, lng: lo, params: pa, loaded: have, myId: me } = latest.current;
    if (!have.length || document.visibilityState !== 'visible') return;
    const newest = Math.max(...have.map(timeOf));
    const known = new Set(have.map(idOf));
    try {
      const res = await contentService.getLocationFeed(la, lo, { ...(pa ?? {}), page: 1, limit: 20 });
      const list = ((res as { content?: Post[] })?.content ?? []) as Post[];
      if (typeof window !== 'undefined' && (window as unknown as { __nhDebugNew?: boolean }).__nhDebugNew) {
        console.info('[new-posts]', JSON.stringify({ have: have.length, newest: new Date(newest).toISOString(), got: list.slice(0, 5).map((p) => [idOf(p).slice(-6), p.createdAt, known.has(idOf(p)), (p.author as { id?: string } | undefined)?.id?.slice(-6), me?.slice(-6)]) }));
      }
      const found = list.filter((p) => {
        const id = idOf(p);
        const author = (p.author as { id?: string } | undefined)?.id ?? p.authorId;
        return id && !known.has(id) && timeOf(p) > newest && (!me || author !== me);
      });
      setFresh((prev) => {
        const ids = new Set(prev.map(idOf));
        const merged = [...found.filter((p) => !ids.has(idOf(p))), ...prev];
        return merged.filter((p) => !known.has(idOf(p)));
      });
    } catch {
      /* try again next time */
    }
  }, []);

  // A new filter or area starts afresh.
  useEffect(() => setFresh([]), [paramsKey, lat, lng]);

  // Posts now in the Feed are no longer "new".
  useEffect(() => {
    const known = new Set(loaded.map(idOf));
    setFresh((prev) => (prev.some((p) => known.has(idOf(p))) ? prev.filter((p) => !known.has(idOf(p))) : prev));
  }, [loaded]);

  useEffect(() => {
    if (!enabled) return;
    const t = window.setInterval(() => void check(), EVERY_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, check, paramsKey]);

  return { fresh, clear: () => setFresh([]), check };
}
