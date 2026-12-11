'use client';

/**
 * Fans-Out (owner 2026-10-19, built 2026-12-11): "trends", but for your area. Ranked by how fast
 * neybors are posting and replying about each thing. Your areas (home, work and other saved
 * places) are tabs; kinds are one chip row, like the other list pages. Refreshes every minute
 * while open; phone alerts bring it to people who don't have the app open.
 */

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { FansOutScreen, categoriesOf } from '@/components/fansout/FansOutScreen';
import { FansToolbar } from '@/components/fansout/FansOutParts';
import { fansOutService, type FansCategory } from '@/services/fansout.service';
import { usePushNotifications } from '@/hooks/usePushNotifications';

export default function FansOutPage() {
  const [area, setArea] = useState<string | undefined>(undefined);
  const [cat, setCat] = useState<FansCategory | 'all'>('all');
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['fans-out', area ?? 'home'],
    queryFn: () => fansOutService.view(area),
    staleTime: 30_000,
    refetchInterval: 60_000,
    placeholderData: (prev) => prev,
  });
  const push = usePushNotifications();
  const [busy, setBusy] = useState(false);
  const turnOn = async () => {
    setBusy(true);
    try {
      const ok = await push.requestPermissionAndSubscribe();
      if (ok) toast.success('Fans-Out alerts are on. We will tell you when something takes off near you.');
      else if (push.permission === 'denied') toast.error('Notifications are blocked for NeyborHuud. Allow them in your browser or phone settings.');
      else toast.error("Couldn't turn on alerts on this phone.");
    } finally {
      setBusy(false);
    }
  };
  const { present, counts } = categoriesOf(data);

  return (
    <AppBrowseLayout
      maxWidth="680"
      header={
        <FansToolbar
          areas={data?.areas ?? []}
          current={data?.area?.key}
          onPick={(a) => {
            setArea(a);
            setCat('all');
          }}
          present={present}
          counts={counts}
          value={cat}
          onChange={setCat}
        />
      }
    >
      <FansOutScreen
        data={data ?? null}
        category={cat}
        loading={isLoading}
        error={isError}
        onRetry={() => void refetch()}
        showAlertsCard={push.permission !== 'unsupported' && !push.pushReady}
        onTurnOnAlerts={() => void turnOn()}
        alertsBusy={busy}
      />
    </AppBrowseLayout>
  );
}
