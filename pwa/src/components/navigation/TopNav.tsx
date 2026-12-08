'use client';
import { onJoinClick, rememberRef, signupHref } from '@/lib/visitor';
import { registerPageTopNav } from '@/lib/pageTopNav';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  ChevronLeft,
  Bell,
} from 'lucide-react';

import { AnimatedNeyborHuudLogo } from '@/components/brand/NeyborHuudLogo';
import { MomentMark } from '@/components/brand/MomentMark';
import { useUnreadCount } from '@/hooks/useNotifications';
import { useScrollHideBottomNav } from '@/hooks/useScrollHideBottomNav';
import { useAuth } from '@/hooks/useAuth';
import { useHuudDisplayName, HUUD_NAME_FALLBACK } from '@/hooks/useHuudDisplayName';
import { useMyGamificationStats } from '@/hooks/useGamification';

type TopNavOrigin = 'page' | 'global';

/*
 * Design foundation F-06: floating top bar (matches the home mockup).
 *
 *   [ NeyborHuud      ]          [🪙 120] [🔍] [🔔•] [T]
 *   [ ● Somolu        ]
 *
 * Home: logo + your area. Other pages: back arrow + page title.
 * Right: HuudCredit balance (only once it has loaded — never a made-up number),
 * notifications, create, and your avatar, which opens the "Me" menu.
 * Visitors (not signed in) see "Join free" instead.
 *
 * Create (➕) lives in the bottom bar (F-07). 🔍 opens Ask Huud (search and questions).
 */

function titleCaseFromSegment(segment: string) {
  const normalized = segment.replace(/[-_]+/g, ' ').trim();
  if (!normalized) return '';
  return normalized
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function getRouteTitle(pathname: string) {
  const parts = pathname.split('?')[0].split('#')[0].split('/').filter(Boolean);
  const segment = (parts[0] ?? '').toLowerCase();

  if ((segment === 'gamification' || segment === 'huud-economy') && parts[1] === 'wallet') return 'Huud Wallet';
  if (segment === 'huud-economy' && parts[1] === 'score') return 'Huud Score';
  if (segment === 'huud-economy') return 'Huud Economy';
  if (segment === 'safety' && parts[1]) {
    const safety: Record<string, string> = {
      trips: parts[2] === 'history' ? 'Trip history' : parts[2] === 'watch' ? 'Guardian trip view' : 'Safe trips',
      'kidnapping-tracking': parts[2] === 'watch' ? 'Live tracking' : 'Emergency tracking',
      geofences: 'Safety zones',
      manage: 'Your network',
      'panic-pin': 'Panic PIN',
      'fake-call': 'Fake call',
      emergency: 'Get them help',
      'tell-neighbours': 'Tell neighbours',
      practice: 'Practice',
      'before-you-go': 'Before you go',
      'road-watch': 'Road Watch',
      sentinel: parts[2] === 'settings' ? 'Alert settings' : 'Threat alerts',
      incident: 'Incident recap',
      'how-it-works': 'How Sentinel works',
      help: 'Help them',
      'security-desks': 'Estate security',
      'huud-watch': 'Huud Watch',
      'first-aid': parts[2] === 'cpr' ? 'CPR coach' : 'Save a life',
    };
    if (safety[parts[1]]) return safety[parts[1]];
  }
  if (segment === 'settings' && parts[1]) {
    const settings: Record<string, string> = {
      blocked: 'Blocked people',
      location: 'Your area and distance',
      places: 'My places',
      password: 'Password',
      payout: 'Payment details',
      profile: 'Edit profile',
      notifications: 'Notifications',
      privacy: 'Privacy',
      account: 'Username and invites',
      display: 'Language and display',
      posts: 'Post defaults',
    };
    if (settings[parts[1]]) return settings[parts[1]];
  }
  if (segment === 'incident-reports') return parts[1] ? 'Incident report' : 'Incident reports';
  if (segment === 'ads' && parts[1] === 'wall') return 'Ad Wall';
  if (segment === 'ads' && parts[1] === 'new') return 'Book an ad';
  if (segment === 'ads' && parts[1] === 'mine') return 'My ads';

  const map: Record<string, string> = {
    feed: 'Huud Feed',
    desk: 'Security desk',
    friendship: 'People',
    marketplace: 'Marketplace',
    communities: 'Communities',
    neighborhood: 'My Huud',
    'help-request': 'Help Request',
    events: 'Events',
    'local-news': 'Local News',
    jobs: 'Jobs',
    notifications: 'Notifications',
    fyi: 'FYI',
    settings: 'Settings',
    safety: 'Sentinel',
    sentinel: 'Sentinel',
    ask: 'Ask Huud',
    way: 'Way Finder',
    election: 'Election 2027',
    'lost-found': 'Lost & Found',
    map: 'Discovery',
    explore: 'Explore',
    popular: 'My Huud',
    gossip: 'Feed',
    gist: 'Feed',
    messages: 'Messages',
    chat: 'Chats',
    info: 'Info',
    sos: 'SOS',
    'community-emergency': 'Community alert',
    profile: 'Profile',
    gamification: 'Huud Economy',
    'huud-economy': 'Huud Economy',
    rewards: 'Rewards',
    huud: 'My Huud',
    ads: 'Map ads',
  };

  if (map[segment]) return map[segment];
  return titleCaseFromSegment(segment) || 'NeyborHuud';
}

const ICON_BTN =
  'tap-target relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F3F5F9] text-navy ' +
  'transition-colors hover:bg-[#E6EAF0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

export type TopBarProps = {
  isHome: boolean;
  title: string;
  /** Your area, e.g. "Somolu"; null hides the line. */
  area: string | null;
  /** null until the page has started on the phone (the first draw must match the pre-built page). */
  signedIn: boolean | null;
  /** Where "Join free" goes (keeps a shared link's invite code). */
  joinHref?: string;
  /** HuudCredit balance; null while loading (shows a placeholder, never a guess). */
  credit: number | null;
  unreadCount: number;
  initial: string;
  avatarUrl: string | null;
  scrollHidden?: boolean;
  origin?: TopNavOrigin;
  onBack: () => void;
  onSearch: () => void;
  onMe: () => void;
};

/** The bar itself, driven only by props (also shown on /design-kit with sample data). */
export function TopBar({
  isHome,
  title,
  area,
  signedIn,
  joinHref = '/signup',
  credit,
  unreadCount,
  initial,
  avatarUrl,
  scrollHidden = false,
  origin = 'page',
  onBack,
  onSearch,
  onMe,
}: TopBarProps) {
  return (
    <div
      // Below the notch / Dynamic Island / status bar (--safe-top), never under it.
      className={`pointer-events-none sticky top-[calc(var(--safe-top)+0.5rem)] z-40 w-full px-3 transition-transform duration-200 motion-reduce:transition-none sm:top-[calc(var(--safe-top)+0.75rem)] sm:px-4 ${
        scrollHidden ? '-translate-y-[calc(100%+var(--safe-top)+1rem)]' : 'translate-y-0'
      }`}
      data-topnav-host="1"
    >
      <header
        data-topnav="1"
        data-topnav-origin={origin}
        className="pointer-events-auto mx-auto flex h-[52px] max-w-4xl select-none items-center justify-between gap-2 rounded-full bg-white/[0.97] pl-3.5 pr-2 min-[380px]:pl-4 shadow-[0_6px_18px_rgba(29,36,51,0.16)]"
      >
        {/* Left: logo + area on home, back + title elsewhere */}
        {isHome ? (
          <div className="flex min-w-0 shrink-0 items-center gap-1.5">
          <Link href="/huud" className="flex min-w-0 shrink-0 flex-col justify-center leading-none focus:outline-none" aria-label="NeyborHuud home">
            <AnimatedNeyborHuudLogo tone="primary" />
            {area ? (
              <span suppressHydrationWarning className="mt-0.5 inline-flex min-w-0 items-center gap-1 text-[11.5px] font-extrabold text-brand-green-dark">
                <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-primary" aria-hidden />
                <span className="truncate">{area}</span>
              </span>
            ) : null}
          </Link>
          {/* Huud Moments: special-day mark beside the logo (2026-12-02). */}
          <MomentMark />
          </div>
        ) : (
          <div className="-ml-2 flex min-w-0 items-center gap-1">
            <button type="button" onClick={onBack} className={`${ICON_BTN} bg-transparent`} aria-label="Back">
              <ChevronLeft size={20} />
            </button>
            <h1 className="truncate font-heading text-base font-extrabold text-navy">{title}</h1>
          </div>
        )}

        {/* Right */}
        <div className="flex shrink-0 items-center gap-1 min-[380px]:gap-1.5">
          {signedIn === null ? (
            <span className="h-[38px] w-20" aria-hidden />
          ) : !signedIn ? (
            <Link
              href={joinHref}
              onClick={onJoinClick}
              className="tap-target inline-flex h-[38px] touch-manipulation items-center rounded-full bg-primary px-4 text-[13px] font-extrabold text-white transition-transform active:scale-[0.96] active:brightness-90"
            >
              Join free
            </Link>
          ) : (
            <>
              {credit !== null ? (
                <Link
                  href="/rewards"
                  className="tap-target hidden h-[34px] items-center gap-1 rounded-full bg-[#FFF6E0] min-[350px]:inline-flex px-2.5 text-xs font-extrabold text-amber-ink transition-colors hover:bg-amber-soft"
                  aria-label={`${credit.toLocaleString('en-NG')} HuudCredit. Open rewards`}
                >
                  <span aria-hidden>🪙</span>
                  {credit.toLocaleString('en-NG')}
                </Link>
              ) : (
                <span className="hidden h-[34px] w-14 animate-pulse rounded-full bg-[#F3F5F9] motion-reduce:animate-none min-[350px]:block" aria-hidden />
              )}

              <button type="button" onClick={onSearch} className={ICON_BTN} aria-label="Ask Huud: search or ask anything">
                <Search size={17} />
              </button>

              <Link
                href="/notifications"
                className={ICON_BTN}
                aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} new` : 'Notifications'}
              >
                <Bell size={17} />
                {unreadCount > 0 ? (
                  <span className="absolute right-[7px] top-1.5 h-2 w-2 rounded-full border-2 border-white bg-brand-red" aria-hidden />
                ) : null}
              </Link>

              <button
                type="button"
                onClick={onMe}
                className="tap-target grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-primary font-heading text-base font-extrabold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                aria-label="Me: profile, HuudCredit, settings and more"
              >
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span aria-hidden>{initial}</span>
                )}
              </button>
            </>
          )}
        </div>
      </header>
    </div>
  );
}


export default function TopNav({ origin = 'page' }: { origin?: TopNavOrigin }) {
  const pathname = usePathname();
  // A page's own bar tells the app-wide one to step aside (no double bars).
  useEffect(() => (origin === 'global' ? undefined : registerPageTopNav()), [origin]);
  const router = useRouter();
  const title = useMemo(() => (pathname ? getRouteTitle(pathname) : 'Huud Feed'), [pathname]);
  const { user } = useAuth();
  const { data: unreadCount = 0 } = useUnreadCount(undefined, 'message');
  const { data: stats } = useMyGamificationStats();
  const scrollHidden = useScrollHideBottomNav();
  const huudName = useHuudDisplayName(user);
  // After the page starts (the invite code lives in this visit's storage).
  const [joinHref, setJoinHref] = useState('/signup');
  // Who you are comes from this phone's storage, which the pre-built page can't know:
  // draw a neutral bar first, then the signed-in or visitor version.
  const [started, setStarted] = useState(false);
  useEffect(() => {
    setStarted(true);
    rememberRef(new URLSearchParams(window.location.search).get('ref'));
    setJoinHref(signupHref());
  }, [pathname]);

  const me = user as {
    firstName?: string | null;
    name?: string;
    username?: string;
    avatarUrl?: string | null;
    profilePicture?: string | null;
  } | null;
  const displayName = me?.firstName || me?.name || me?.username || '';

  return (
    <TopBar
      isHome={pathname === '/feed' || pathname === '/huud' || pathname === '/'}
      title={title}
      area={started && huudName && huudName !== HUUD_NAME_FALLBACK ? huudName : null}
      signedIn={started ? Boolean(user) : null}
      joinHref={joinHref}
      credit={typeof stats?.totalHuudCoins === 'number' ? stats.totalHuudCoins : null}
      unreadCount={unreadCount}
      initial={(started && displayName.trim().charAt(0).toUpperCase()) || '🙂'}
      avatarUrl={started ? me?.avatarUrl || me?.profilePicture || null : null}
      scrollHidden={scrollHidden}
      origin={origin}
      onBack={() => {
        // Opened straight from a link or a notification: there is nothing to go back to.
        if (window.history.length > 1) router.back();
        else router.push(pathname.startsWith('/safety') || pathname.startsWith('/sos') ? '/sentinel' : '/huud');
      }}
      onSearch={() => router.push('/ask?focus=1')}
      onMe={() => window.dispatchEvent(new CustomEvent('toggle-mobile-sidebar'))}
    />
  );
}
