'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { resolveDynamicParam } from '@/lib/staticExportParams';

/** /post/<id> (shared links made before 2026-12-02) opens that post in the Feed. */
export default function PageClient() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = resolveDynamicParam(params?.id);
  useEffect(() => {
    router.replace(id ? `/feed?post=${encodeURIComponent(id)}` : '/feed');
  }, [id, router]);
  return <div className="min-h-[50vh]" aria-busy="true" />;
}
