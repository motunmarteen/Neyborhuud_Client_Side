'use client';

/**
 * Design kit: Fans-Out with SAMPLE trends (not real people or posts), to check the screens on a
 * phone. ?view=list (default), detail, empty, ticker, place (the save-a-place sheet).
 */

import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { FansOutScreen, categoriesOf } from '@/components/fansout/FansOutScreen';
import { FansToolbar } from '@/components/fansout/FansOutParts';
import { AddFrequentPlaceSheet } from '@/components/location/AddFrequentPlaceSheet';
import { TrendDetailScreen } from '@/components/fansout/TrendDetailScreen';
import { FansOutTickerView } from '@/components/fansout/FansOutTicker';
import type { FansCategory, FansOutView, FansPreview, FansTrend } from '@/services/fansout.service';

const iso = (minAgo: number) => new Date(Date.now() - minAgo * 60_000).toISOString();
const pv = (id: string, name: string, text: string, min: number, likes = 4, comments = 2, image: string | null = null): FansPreview => ({
  id, text, contentType: 'post', image, author: { name, username: null, avatarUrl: null }, createdAt: iso(min), likes, comments,
});

const TRENDS: FansTrend[] = [
  {
    id: 's1', rank: 1, title: 'Power supply', emoji: '⚡', category: 'talk', status: 'rising', growth: 4.2,
    why: '23 neybors talking across 14 posts, 4 times busier than usual this hour', people: 23, posts: 14,
    spark: [1, 0, 2, 1, 1, 3, 2, 4, 3, 6, 9, 14], cover: '/images/hero-local-motion.png', area: 'Wuse', firstSeenAt: iso(95), updatedAt: iso(2),
    previews: [pv('a', 'Amaka O.', 'Power just came back on Aminu Kano Crescent after two days. Anyone else?', 6, 18, 9), pv('b', 'Tunde B.', 'Still nothing on our side of the estate. The transformer was fixed this morning.', 11, 7, 5)],
  },
  {
    id: 's2', rank: 2, title: 'Road accident', emoji: '🚑', category: 'safety', status: 'new', growth: 2.6,
    why: '9 neybors talking across 3 posts, 2 times busier than usual this hour', people: 9, posts: 3,
    spark: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 3, 8], cover: null, area: 'Wuse', firstSeenAt: iso(25), updatedAt: iso(2), previews: [pv('c', 'Ibrahim S.', 'Two cars collided near the roundabout. Police are there now, use another road.', 20)],
  },
  {
    id: 's3', rank: 3, title: 'Saturday clean-up at the park', emoji: '🎉', category: 'events', status: 'hot', growth: 1.2,
    why: '31 neybors talking, 4 new in the last hour', people: 31, posts: 1,
    spark: [3, 4, 4, 6, 5, 7, 6, 8, 7, 6, 7, 6], cover: null, area: 'Wuse', firstSeenAt: iso(400), updatedAt: iso(2), previews: [pv('d', 'Chioma E.', 'Clean-up starts at 8am. Bring gloves, we will provide bags and water.', 300)],
  },
  {
    id: 's4', rank: 4, title: 'Fuel and petrol', emoji: '⛽', category: 'talk', status: 'steady', growth: 1,
    why: '12 neybors talking across 6 posts, 2 new in the last hour', people: 12, posts: 6,
    spark: [2, 3, 2, 2, 3, 2, 3, 2, 2, 3, 2, 2], cover: null, area: 'Wuse', firstSeenAt: iso(600), updatedAt: iso(2), previews: [pv('e', 'Musa K.', 'Short queue at the filling station on Ademola Adetokunbo now.', 40)],
  },
  {
    id: 's5', rank: 5, title: 'Fairly used fridge, ₦85,000', emoji: '🛒', category: 'market', status: 'rising', growth: 2.1,
    why: '7 neybors talking, 3 new in the last hour', people: 7, posts: 1,
    spark: [0, 0, 0, 0, 1, 0, 1, 1, 0, 1, 2, 3], cover: null, area: 'Wuse', firstSeenAt: iso(200), updatedAt: iso(2), previews: [pv('f', 'Grace A.', 'Moving out, selling my fridge. Works perfectly.', 180)],
  },
  {
    id: 's6', rank: 6, title: 'Estate matters', emoji: '🏘️', category: 'notices', status: 'cooling', growth: 0.6,
    why: '5 neybors talking across 2 posts today', people: 5, posts: 2,
    spark: [1, 2, 3, 2, 1, 1, 0, 1, 0, 0, 0, 0], cover: null, area: 'Wuse', firstSeenAt: iso(700), updatedAt: iso(2), previews: [pv('g', 'Ade P.', 'Estate meeting moved to Sunday 4pm.', 650)],
  },
];

const VIEW: FansOutView = {
  areas: [
    { key: 'wuse', area: 'Wuse', state: 'FCT' },
    { key: 'garki', area: 'Garki', state: 'FCT', place: 'Work' },
    { key: 'maitama', area: 'Maitama', state: 'FCT', place: 'School' },
  ],
  savedPlaces: 2,
  area: { key: 'wuse', area: 'Wuse', state: 'FCT' },
  updatedAt: iso(2),
  trends: TRENDS,
};

function ListPreview() {
  const [cat, setCat] = useState<FansCategory | 'all'>('all');
  const { present, counts } = categoriesOf(VIEW);
  return (
    <div className="flex flex-col gap-3">
      <FansToolbar areas={VIEW.areas} current="wuse" onPick={() => undefined} present={present} counts={counts} value={cat} onChange={setCat} />
      <FansOutScreen data={VIEW} category={cat} showAlertsCard onTurnOnAlerts={() => undefined} />
    </div>
  );
}

function Preview() {
  const view = useSearchParams().get('view') ?? 'list';
  return (
    <main className="min-h-dvh bg-background px-4 py-4">
      <div className="mx-auto max-w-[680px]">
        <p className="mb-3 rounded-full bg-amber-soft px-3 py-1 text-center text-[12px] font-bold text-amber-ink">Design kit · sample trends, not real posts</p>
        {view === 'detail' ? (
          <TrendDetailScreen
            data={{
              trend: { ...TRENDS[0], live: true },
              posts: [
                ...TRENDS[0].previews,
                pv('h', 'Bola F.', 'Our street has had light since 6pm. The new transformer is working.', 30, 12, 3, '/images/hero-your-huud.png'),
                pv('i', 'Emeka N.', 'Does anyone know if the electricity company is fixing the line by the school?', 52, 3, 8),
              ],
              more: TRENDS.slice(1, 4),
            }}
            onShare={() => undefined}
          />
        ) : view === 'place' ? (
          <AddFrequentPlaceSheet onClose={() => undefined} />
        ) : view === 'empty' ? (
          <FansOutScreen data={{ ...VIEW, trends: [], savedPlaces: 0 }} />
        ) : view === 'ticker' ? (
          <div className="flex flex-col gap-3 rounded-[24px] bg-white p-4">
            <p className="text-[18px] font-extrabold text-navy">Good afternoon, Amaka</p>
            <FansOutTickerView trends={TRENDS.slice(0, 3)} area="Wuse" />
          </div>
        ) : (
          <ListPreview />
        )}
      </div>
    </main>
  );
}

export default function FansOutDesignKit() {
  return (
    <Suspense>
      <Preview />
    </Suspense>
  );
}
