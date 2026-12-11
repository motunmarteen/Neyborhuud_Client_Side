'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { TrendDetailScreen } from '@/components/fansout/TrendDetailScreen';
import { fansOutService } from '@/services/fansout.service';
import { resolveDynamicParam } from '@/lib/staticExportParams';

export default function FansOutTrendClient() {
  const params = useParams<{ id: string }>();
  const id = resolveDynamicParam(params?.id);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['fans-out', 'trend', id],
    queryFn: () => fansOutService.trend(id),
    enabled: Boolean(id),
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: 1,
  });

  return (
    <AppBrowseLayout maxWidth="680">
      {isLoading ? (
        <div className="flex flex-col gap-4">
          <div className="h-80 animate-pulse rounded-[26px] bg-white" />
          <div className="h-24 animate-pulse rounded-[22px] bg-white" />
        </div>
      ) : isError || !data ? (
        <section className="rounded-[22px] bg-white p-5 text-center shadow-[0_2px_10px_rgba(29,36,51,0.06)]">
          <p className="text-[15px] font-extrabold text-navy">This trend has ended or did not load.</p>
          <div className="mt-3 flex justify-center gap-2">
            <button type="button" onClick={() => void refetch()} className="h-10 rounded-full bg-background px-4 text-[13px] font-bold text-navy">
              Try again
            </button>
            <Link href="/fans-out" className="inline-flex h-10 items-center rounded-full bg-navy px-4 text-[13px] font-bold text-white">
              See what is trending now
            </Link>
          </div>
        </section>
      ) : (
        <TrendDetailScreen data={data} />
      )}
    </AppBrowseLayout>
  );
}
