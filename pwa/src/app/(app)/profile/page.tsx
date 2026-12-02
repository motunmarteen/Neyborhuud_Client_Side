'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

/** /profile (used by some notifications) opens your own profile (2026-12-02). */
export default function MyProfileRedirect() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (isLoading) return;
    router.replace(user?.username ? `/profile/${user.username}` : '/login');
  }, [user?.username, isLoading, router]);
  return <div className="min-h-[50vh]" aria-busy="true" />;
}
