/**
 * Community Emergency Post Page — /community-emergency
 *
 * Distinct from /safety/emergency (SOS dispatch).
 * This page lets residents post community emergency alerts
 * and browse active emergency community posts from the feed.
 *
 * Backend: POST /api/v1/content/emergency
 *          GET  /api/v1/feed?contentType=emergency
 */

'use client';

import { nhToast } from '@/lib/toast';
import { useState, useEffect, useCallback, useRef, Suspense, type Dispatch, type SetStateAction } from 'react';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { BrowseEmptyState } from '@/components/layout/BrowseEmptyState';
import {
  LocalHuudHubHeader,
  LocalHuudHubPrimaryAction,
} from '@/components/local-huud/LocalHuudHubHeader';
import { useAuth } from '@/hooks/useAuth';
import { useStarted } from '@/hooks/useStarted';
import { contentService } from '@/services/content.service';
import { formatTimeAgo } from '@/utils/timeAgo';
import { toast } from 'sonner';
import { ErrorState } from '@/components/ui/ErrorState';
import { SentinelHowItWorks } from '@/components/sentinel/SentinelHowItWorks';

// ── Types (inline — mirrors CreateCommunityEmergencyPayload) ──────────────────

type EmergencyType =
  | 'crime'
  | 'danger'
  | 'missing_person'
  | 'fire'
  | 'accident'
  | 'suspicious_activity';

type Severity = 'low' | 'medium' | 'critical';

interface EmergencyPost {
  _id: string;
  id: string;
  contentType: 'emergency';
  title?: string;
  body: string;
  severity?: Severity;
  emergencyType?: EmergencyType;
  authorId: string | { id: string; username: string; firstName?: string; lastName?: string };
  createdAt: string;
  expiresAt?: string;
  location?: { lat?: number; lng?: number; address?: string; lga?: string; state?: string };
  mediaUrls?: string[];
  reactions?: { aware?: number; nearby?: number; safe?: number };
  myReactions?: string[];
}

// ── Meta helpers ──────────────────────────────────────────────────────────────

const EMERGENCY_TYPE_META: Record<EmergencyType, { label: string; icon: string; color: string }> = {
  crime:               { label: 'Crime',              icon: 'local_police',      color: 'text-status-danger' },
  danger:              { label: 'Danger',             icon: 'dangerous',         color: 'text-brand-red' },
  missing_person:      { label: 'Missing Person',     icon: 'person_search',     color: 'text-brand-blue' },
  fire:                { label: 'Fire',               icon: 'local_fire_department', color: 'text-brand-red' },
  accident:            { label: 'Accident',           icon: 'car_crash',         color: 'text-status-warning' },
  suspicious_activity: { label: 'Suspicious Activity', icon: 'report',          color: 'text-amber-ink' },
};

const SEVERITY_META: Record<Severity, { label: string; bg: string; text: string; border: string }> = {
  low:      { label: 'Low',      bg: 'bg-amber-soft',  text: 'text-amber-ink', border: 'border-transparent' },
  medium:   { label: 'Medium',   bg: 'bg-red-soft',  text: 'text-[#B42318]', border: 'border-transparent' },
  critical: { label: 'CRITICAL', bg: 'bg-status-danger/8',     text: 'text-status-danger',    border: 'border-status-danger/30' },
};

function getExpiryCountdown(expiresAt?: string): string {
  if (!expiresAt) return '';
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'Expired';
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `Expires in ${hrs}h ${mins % 60}m`;
  return `Expires in ${mins}m`;
}

// ── Create Form ───────────────────────────────────────────────────────────────

function CreateEmergencyForm({ onSuccess }: { onSuccess: () => void }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [emergencyType, setEmergencyType] = useState<EmergencyType>('danger');
  const [severity, setSeverity] = useState<Severity>('medium');
  const [address, setAddress] = useState('');
  const [lga, setLga] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || body.trim().length < 10) {
      toast.error('Please describe the emergency (at least 10 characters)');
      return;
    }
    setSubmitting(true);
    try {
      await contentService.createEmergencyPost({
        title: title.trim() || undefined as any,
        body: body.trim(),
        severity,
        emergencyType,
        location: {
          address: address.trim() || undefined,
          lga: lga.trim() || undefined,
        },
      });
      nhToast.thanks({ emoji: '🚨', title: 'Alert sent. Your neighbours go see am', sub: 'They can confirm it, mark safe, or say they are nearby.' });
      onSuccess();
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'Failed to post alert';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Warning header */}
      <div className="flex items-start gap-2 p-3 rounded-2xl bg-status-danger/8 border border-status-danger/20">
        <span className="material-symbols-outlined text-brand-red text-xl flex-shrink-0 mt-0.5">warning</span>
        <p className="text-xs" style={{ color: 'var(--neu-text)' }}>
          This will immediately alert your community. Only post real emergencies — up to 3 per hour.
        </p>
      </div>

      {/* Emergency type */}
      <div>
        <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--neu-text)' }}>
          Emergency Type <span className="text-brand-red">*</span>
        </label>
        <div className="grid grid-cols-3 gap-2">
          {(Object.entries(EMERGENCY_TYPE_META) as [EmergencyType, typeof EMERGENCY_TYPE_META[EmergencyType]][]).map(([key, meta]) => (
            <button
              key={key}
              type="button"
              onClick={() => setEmergencyType(key)}
              className={`flex flex-col items-center gap-1 p-3 rounded-2xl text-xs font-semibold transition-all ${
                emergencyType === key ? 'mod-chip mod-chip-active text-primary' : 'neu-socket'
              }`}
              style={emergencyType !== key ? { color: 'var(--neu-text-muted)' } : {}}
            >
              <span className={`material-symbols-outlined text-xl ${emergencyType === key ? '' : meta.color}`}>
                {meta.icon}
              </span>
              {meta.label}
            </button>
          ))}
        </div>
      </div>

      {/* Severity */}
      <div>
        <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--neu-text)' }}>
          Severity <span className="text-brand-red">*</span>
        </label>
        <div className="grid grid-cols-3 gap-2">
          {(Object.entries(SEVERITY_META) as [Severity, typeof SEVERITY_META[Severity]][]).map(([key, meta]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSeverity(key)}
              className={`py-2.5 rounded-2xl text-xs font-bold transition-all border ${
                severity === key
                  ? `${meta.bg} ${meta.text} ${meta.border}`
                  : 'neu-socket border-transparent'
              }`}
              style={severity !== key ? { color: 'var(--neu-text-muted)' } : {}}
            >
              {meta.label}
            </button>
          ))}
        </div>
      </div>

      {/* Title (optional) */}
      <div>
        <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--neu-text)' }}>
          Title <span className="text-xs font-normal" style={{ color: 'var(--neu-text-muted)' }}>(optional)</span>
        </label>
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Brief headline"
          maxLength={200}
          className="w-full px-4 py-3 neu-input rounded-2xl text-sm"
          style={{ color: 'var(--neu-text)', background: 'var(--neu-bg)' }}
        />
      </div>

      {/* Body */}
      <div>
        <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--neu-text)' }}>
          Description <span className="text-brand-red">*</span>
        </label>
        <textarea
          value={body}
          onChange={e => setBody(e.target.value)}
          placeholder="Describe the emergency — what's happening, where, any details that help the community stay safe..."
          rows={4}
          maxLength={2000}
          className="w-full px-4 py-3 neu-input rounded-2xl text-sm resize-none"
          style={{ color: 'var(--neu-text)', background: 'var(--neu-bg)' }}
        />
        <p className="text-xs mt-1" style={{ color: 'var(--neu-text-muted)' }}>{body.length}/2000</p>
      </div>

      {/* Location */}
      <div className="flex gap-2">
        <input
          value={address}
          onChange={e => setAddress(e.target.value)}
          placeholder="Address / area"
          className="flex-1 px-3 py-2.5 neu-input rounded-2xl text-sm"
          style={{ color: 'var(--neu-text)', background: 'var(--neu-bg)' }}
        />
        <input
          value={lga}
          onChange={e => setLga(e.target.value)}
          placeholder="LGA"
          className="w-28 px-3 py-2.5 neu-input rounded-2xl text-sm"
          style={{ color: 'var(--neu-text)', background: 'var(--neu-bg)' }}
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-4 rounded-2xl mod-chip mod-chip-active font-bold text-primary text-sm transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        <span className="material-symbols-outlined text-xl">campaign</span>
        {submitting ? 'Posting Alert...' : 'Post Emergency Alert'}
      </button>
    </form>
  );
}

// ── Emergency Card ────────────────────────────────────────────────────────────

function EmergencyCard({ post, onReact }: {
  post: EmergencyPost;
  onReact: (postId: string, type: 'aware' | 'nearby' | 'safe') => void;
}) {
  const typeMeta = post.emergencyType ? EMERGENCY_TYPE_META[post.emergencyType] : null;
  const sevMeta = post.severity ? SEVERITY_META[post.severity] : null;
  const countdown = getExpiryCountdown(post.expiresAt);
  const expired = countdown === 'Expired';

  const isAware  = post.myReactions?.includes('aware');
  const isNearby = post.myReactions?.includes('nearby');
  const isSafe   = post.myReactions?.includes('safe');

  return (
    <div className={`neu-card rounded-2xl p-4 flex flex-col gap-3 ${expired ? 'opacity-60' : ''}`}>
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 ${
          post.severity === 'critical' ? 'bg-status-danger/15' : 'neu-socket'
        }`}>
          <span className={`material-symbols-outlined text-xl ${typeMeta?.color ?? 'text-brand-red'}`}>
            {typeMeta?.icon ?? 'emergency'}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          {post.title && (
            <p className="font-bold text-sm leading-snug" style={{ color: 'var(--neu-text)' }}>
              {post.title}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
            {typeMeta && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full neu-socket" style={{ color: 'var(--neu-text-muted)' }}>
                {typeMeta.label}
              </span>
            )}
            {sevMeta && (
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${sevMeta.bg} ${sevMeta.text} ${sevMeta.border}`}>
                {sevMeta.label}
              </span>
            )}
            <span className="text-[10px]" style={{ color: 'var(--neu-text-muted)' }}>
              {formatTimeAgo(post.createdAt)}
            </span>
          </div>
        </div>
      </div>

      {/* Body */}
      <p className="text-sm leading-relaxed" style={{ color: 'var(--neu-text)' }}>
        {post.body}
      </p>

      {/* Location */}
      {post.location && (post.location.address || post.location.lga) && (
        <div className="flex items-center gap-1 text-xs" style={{ color: 'var(--neu-text-muted)' }}>
          <span className="material-symbols-outlined text-sm">location_on</span>
          {[post.location.address, post.location.lga].filter(Boolean).join(', ')}
        </div>
      )}

      {/* Expiry countdown */}
      {countdown && (
        <div className={`flex items-center gap-1 text-xs font-semibold ${expired ? 'text-[var(--neu-text-muted)]' : 'text-brand-red'}`}>
          <span className="material-symbols-outlined text-sm">schedule</span>
          {countdown}
        </div>
      )}

      {/* Reaction row */}
      {!expired && (
        <div className="flex items-center gap-3 pt-1 border-t" style={{ borderColor: 'var(--neu-shadow-dark)' }}>
          <button
            onClick={() => onReact(post.id ?? post._id, 'aware')}
            className={`flex items-center gap-1.5 text-xs font-semibold transition-all ${isAware ? 'text-brand-blue' : ''}`}
            style={!isAware ? { color: 'var(--neu-text-muted)' } : {}}
          >
            <span className="material-symbols-outlined text-base">notifications_active</span>
            I'm Aware {post.reactions?.aware ? `· ${post.reactions.aware}` : ''}
          </button>
          <button
            onClick={() => onReact(post.id ?? post._id, 'nearby')}
            className={`flex items-center gap-1.5 text-xs font-semibold transition-all ${isNearby ? 'text-brand-red' : ''}`}
            style={!isNearby ? { color: 'var(--neu-text-muted)' } : {}}
          >
            <span className="material-symbols-outlined text-base">my_location</span>
            Nearby {post.reactions?.nearby ? `· ${post.reactions.nearby}` : ''}
          </button>
          <button
            onClick={() => onReact(post.id ?? post._id, 'safe')}
            className={`flex items-center gap-1.5 text-xs font-semibold transition-all ${isSafe ? 'text-primary' : ''}`}
            style={!isSafe ? { color: 'var(--neu-text-muted)' } : {}}
          >
            <span className="material-symbols-outlined text-base">health_and_safety</span>
            I'm Safe {post.reactions?.safe ? `· ${post.reactions.safe}` : ''}
          </button>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

function CommunityEmergencyInner({
  showCreate,
  setShowCreate,
}: {
  showCreate: boolean;
  setShowCreate: Dispatch<SetStateAction<boolean>>;
}) {
  const { user: authUser } = useAuth();
  // Signed-in state is known only on the phone: wait one draw so it matches the pre-built page
  // (fixes React error #418 found in the live Sentinel test, 2026-11-28).
  const user = useStarted() ? authUser : null;
  const [posts, setPosts] = useState<EmergencyPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const loadPosts = useCallback(async (p = 1) => {
    if (p === 1) setLoading(true);
    else setLoadingMore(true);
    setError(null);
    try {
      const res = await contentService.getEmergencyFeed({ page: p, limit: 20 });
      // The feed answers { content: [...] }; reading feed/posts left this list always empty,
      // so it said "All clear" even right after you posted (live Sentinel test 2026-11-28).
      // apiClient.get already returns the body, so the payload is res.data.
      const d = (res.data as { data?: unknown } | undefined)?.data && !Array.isArray((res.data as { content?: unknown })?.content) ? (res.data as any).data : (res.data as any);
      const raw: EmergencyPost[] = d?.content ?? d?.feed ?? d?.posts ?? (Array.isArray(d) ? d : []);
      const items = raw.filter((x, i, all) => all.findIndex((y) => y._id === x._id) === i);
      setPosts(prev => p === 1 ? items : [...prev, ...items.filter((x) => !prev.some((y) => y._id === x._id))]);
      const pagination = d?.pagination;
      setHasNextPage(pagination?.hasNextPage ?? (pagination?.totalPages ? p < pagination.totalPages : items.length === 20));
      setPage(p);
    } catch {
      setError('Failed to load emergency alerts');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => { loadPosts(1); }, [loadPosts]);

  const handleReact = async (postId: string, type: 'aware' | 'nearby' | 'safe') => {
    if (!user) { toast.error('Sign in to react'); return; }
    try {
      if (type === 'aware') await contentService.toggleImAware(postId);
      else if (type === 'nearby') await contentService.toggleImNearby(postId);
      else if (type === 'safe') await contentService.toggleSafeMark(postId);

      // Optimistic update
      setPosts(prev => prev.map(p => {
        if ((p.id ?? p._id) !== postId) return p;
        const already = p.myReactions?.includes(type);
        const reactionField = type === 'aware' ? 'aware' : type === 'nearby' ? 'nearby' : 'safe';
        return {
          ...p,
          reactions: {
            ...p.reactions,
            [reactionField]: already
              ? Math.max(0, (p.reactions?.[reactionField] ?? 0) - 1)
              : (p.reactions?.[reactionField] ?? 0) + 1,
          },
          myReactions: already
            ? (p.myReactions ?? []).filter(r => r !== type)
            : [...(p.myReactions ?? []), type],
        };
      }));
    } catch { toast.error('Action failed'); }
  };

  const lastRef = useCallback((node: HTMLElement | null) => {
    if (loadingMore) return;
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasNextPage) loadPosts(page + 1);
    });
    if (node) observerRef.current.observe(node);
  }, [loadingMore, hasNextPage, loadPosts, page]);

  return (
    <>
      {showCreate ? (
        <div className="mod-card mb-4 rounded-2xl p-4">
          <h2 className="mb-4 text-base font-bold" style={{ color: 'var(--neu-text)' }}>
            Post emergency alert
          </h2>
          <CreateEmergencyForm
            onSuccess={() => {
              setShowCreate(false);
              loadPosts(1);
            }}
          />
        </div>
      ) : null}

      {!user ? (
        <div className="mod-card mb-4 flex items-center gap-3 rounded-2xl p-4">
          <span className="material-symbols-outlined text-xl text-primary">login</span>
          <p className="text-sm" style={{ color: 'var(--neu-text-muted)' }}>
            <a href="/login" className="font-semibold text-primary">
              Sign in
            </a>{' '}
            to post community emergency alerts and react to reports.
          </p>
        </div>
      ) : null}

      {loading && (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="mod-card h-40 animate-pulse rounded-2xl" />
          ))}
        </div>
      )}

      {!loading && error && (
        <ErrorState onRetry={() => loadPosts(1)} homeHref={null} />
      )}

      {!loading && !error && posts.length === 0 && (
        <BrowseEmptyState
          icon="campaign"
          title="No active alerts"
          description="All clear in your neighbourhood. Post an alert if there is an active emergency."
          action={
            user ? (
              <LocalHuudHubPrimaryAction label="Post alert" onClick={() => setShowCreate(true)} />
            ) : undefined
          }
        />
      )}

      <div className="flex flex-col gap-4">
        {posts.map((post, idx) => {
          const postId = post.id ?? post._id;
          const isLast = idx === posts.length - 1;
          return (
            <div key={postId} ref={isLast ? lastRef : undefined}>
              <EmergencyCard post={post} onReact={handleReact} />
            </div>
          );
        })}
      </div>

      {loadingMore ? (
        <div className="flex justify-center py-4">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand-red border-t-transparent" />
        </div>
      ) : null}
    </>
  );
}

function CommunityEmergencyPageContent() {
  const [showCreate, setShowCreate] = useState(false);
  const { user: authUser } = useAuth();
  // Who you are is known only on the phone; wait so the first draw matches the pre-built page.
  const user = useStarted() ? authUser : null;

  return (
    <AppBrowseLayout
      maxWidth="680"
      header={
        <LocalHuudHubHeader
          action={user ? <LocalHuudHubPrimaryAction label={showCreate ? 'Cancel' : 'Post alert'} icon={showCreate ? 'close' : 'add_alert'} onClick={() => setShowCreate((v) => !v)} /> : null}
          hubId="community-emergency"
                  />
      }
    >
      <div className="mb-4">
        <SentinelHowItWorks guide="community-emergency">
          Warn your neighbours fast about a danger in the area. Your alert goes to the Feed and the
          map nearby; neighbours tap &ldquo;I&apos;m nearby&rdquo; or confirm it. It disappears by itself
          after 6, 12 or 24 hours depending on how serious it is. You earn HuudCredit only after
          neighbours confirm it. This does not call the police: use SOS or Report an emergency for that.
        </SentinelHowItWorks>
      </div>
      <CommunityEmergencyInner showCreate={showCreate} setShowCreate={setShowCreate} />
    </AppBrowseLayout>
  );
}

export default function CommunityEmergencyPage() {
  return (
    <Suspense
      fallback={
        <div className="mod-card mx-auto mt-8 h-24 max-w-[680px] animate-pulse rounded-2xl" />
      }
    >
      <CommunityEmergencyPageContent />
    </Suspense>
  );
}
