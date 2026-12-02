'use client';

/**
 * Chats tab badge (owner report 2026-12-02): how many chats have unread messages, from the chat
 * itself. It used to count "New message" notifications, which reading a chat never cleared, so it
 * stuck on 9+. Muted chats are not counted. Refreshes when a message arrives, when one is read, when
 * you move between screens, and every 30 seconds.
 */

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import socketService from '@/lib/socket';

export const CHAT_UNREAD_KEY = ['chatUnread'] as const;

export function useChatUnreadCount(wanted = true) {
  // Signed-out visitors have no chats (and must not trigger a sign-in error).
  const enabled = wanted && typeof window !== 'undefined' && apiClient.isAuthenticated();
  const qc = useQueryClient();
  const pathname = usePathname();
  const q = useQuery({
    queryKey: CHAT_UNREAD_KEY,
    queryFn: async () => {
      const res = await apiClient.get<{ chats: number; messages: number }>('/chat/unread-count');
      return (res as { data?: { chats?: number } })?.data?.chats ?? 0;
    },
    enabled,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    retry: false,
  });

  // Moving between screens (e.g. leaving a chat you just read) refreshes the badge.
  useEffect(() => {
    if (enabled) void qc.invalidateQueries({ queryKey: CHAT_UNREAD_KEY });
  }, [pathname, enabled, qc]);

  useEffect(() => {
    if (!enabled) return;
    const refresh = () => void qc.invalidateQueries({ queryKey: CHAT_UNREAD_KEY });
    socketService.on('message:new', refresh);
    socketService.on('message:read', refresh);
    return () => {
      socketService.off('message:new', refresh);
      socketService.off('message:read', refresh);
    };
  }, [enabled, qc]);

  return q;
}
