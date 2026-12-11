'use client';

/**
 * The post card's actions, the same on every screen (owner review 2026-12-02: likes, saves and
 * reposts did not show, and several screens saved when you meant to unsave).
 *
 *  - Like: the card says what you asked for (like or unlike), so a late or doubled tap is never lost.
 *  - Save: the card says what you asked for (save or unsave), never guessed from old data.
 *  - Helpful: one way (it cannot be undone on the server).
 *
 * Each returns a promise that rejects on failure, so the card can go back and say why.
 */

import { useQueryClient } from '@tanstack/react-query';
import { contentService } from '@/services/content.service';
import { fyiService } from '@/services/fyi.service';
import type { Post } from '@/types/api';

const idOf = (post: Post) => post.id ?? (post as { _id?: string })._id ?? '';

export function useCardActions() {
  const qc = useQueryClient();
  const refresh = () => {
    // Fresh counts later; the card already shows the change.
    void qc.invalidateQueries({ queryKey: ['locationFeed'] });
    void qc.invalidateQueries({ queryKey: ['fyi'] });
    void qc.invalidateQueries({ queryKey: ['userPosts'] });
    void qc.invalidateQueries({ queryKey: ['savedPosts'] });
    void qc.invalidateQueries({ queryKey: ['post'] }); // an open post page
  };
  return {
    like: async (post: Post, next?: boolean) => {
      await contentService.setPostLike(idOf(post), next ?? !post.isLiked);
      refresh();
    },
    save: async (post: Post, next: boolean) => {
      if (next) await contentService.savePost(idOf(post));
      else await contentService.unsavePost(idOf(post));
      refresh();
    },
    helpful: async (post: Post) => {
      await fyiService.markHelpful(idOf(post));
      refresh();
    },
    /** Safety alerts: It's true / Not true / I'm safe / I'm nearby. */
    emergency: async (post: Post, action: string) => {
      const id = idOf(post);
      if (action === 'confirm' || action === 'dispute') await contentService.confirmOrDispute(id, action);
      else if (action === 'safe') await contentService.toggleSafeMark(id);
      else if (action === 'nearby') await contentService.toggleImNearby(id);
      refresh();
    },
  };
}
