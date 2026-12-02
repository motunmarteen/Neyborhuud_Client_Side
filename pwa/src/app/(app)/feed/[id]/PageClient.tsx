'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { resolveDynamicParam } from '@/lib/staticExportParams';

/** /feed/<id> (older links) opens that post in the Feed. */
export default function PageClient() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = resolveDynamicParam(params?.id);
  useEffect(() => {
    router.replace(id ? `/feed?post=${encodeURIComponent(id)}` : '/feed');
  }, [id, router]);
  return <div className="min-h-[50vh]" aria-busy="true" />;
}
