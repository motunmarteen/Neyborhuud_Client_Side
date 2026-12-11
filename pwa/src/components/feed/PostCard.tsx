'use client';

/**
 * PostCard — the one card every post type uses (feed, profile, marketplace, events, ...).
 *
 * Same frame for all types (author, text, photo slider, actions). What a post is, is shown
 * by a small icon badge on the corner of the author's avatar (no extra space); only a
 * safety alert's badge pulses. A detail block and one main button change with the type:
 *
 *   post         text + photos
 *   fyi          📢 notice, "Helpful" instead of repost
 *   lost_found   🔎 lost / found item, last seen → I found it / It's mine
 *   poll         📊 options with live results → tap to vote
 *   emergency    🚨 severity, It's true / Not true / I'm safe / I'm nearby
 *   marketplace  🛒 big price, condition, delivery → Message seller
 *   job          💼 title, salary, type → Message to apply
 *   event        🎉 date tile, time, venue, going → I'm going
 *   services     🛠️ rate, areas → Book
 *   help_request 🙏 category, progress → I can help
 *
 * Presentational: data in, callbacks out. The screen that renders it wires follow,
 * the menu sheet, sharing, reposting and voting.
 */

import { useWhereabouts } from '@/hooks/useWhereabouts';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import {
  Bookmark,
  Check,
  Heart,
  Loader2,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pin,
  Repeat2,
  Share2,
  Sticker,
  ThumbsUp,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type { MediaItem, Post, PostAuthor } from '@/types/api';
import { Chip, type ChipTone } from '@/components/ui/Chip';
import { Button } from '@/components/ui/Button';
import { PhotoCarousel } from '@/components/feed/PhotoCarousel';
import { PostCardVerificationBadge } from '@/components/feed/PostCardVerificationBadge';
import { formatNaira } from '@/lib/currency';
import { renderFormattedText } from '@/lib/renderFormattedText';
import { resolveUserAvatarUrl } from '@/lib/userAvatar';

export type PostKind =
  | 'post'
  | 'fyi'
  | 'lost_found'
  | 'poll'
  | 'emergency'
  | 'marketplace'
  | 'job'
  | 'event'
  | 'services'
  | 'help_request'
  | 'gossip';

export type PostPrimaryAction = 'message_seller' | 'apply' | 'going' | 'book' | 'help' | 'found_it' | 'its_mine';
export type EmergencyAction = 'confirm' | 'dispute' | 'safe' | 'nearby';

/** Poll data on a post (metadata.poll). Feed polls still need server support — see REBUILD-TRACKER. */
export type PostPoll = {
  options: { text: string; votes: number }[];
  /** Index the viewer voted for, if any. */
  myVote?: number | null;
  endsAt?: string;
};

export type PostCardProps = {
  post: Post;
  /** May return a promise: if it rejects, the card goes back and says so. */
  /** `next` is what the tap asked for: true = like, false = unlike. */
  onLike: (next: boolean) => void | Promise<unknown>;
  onComment: () => void;
  onShare: () => void;
  /** `next` is true to save, false to unsave (the card's own state, never stale). */
  onSave: (next: boolean) => void | Promise<unknown>;
  /** `next` is true to repost, false to undo. */
  onRepost?: (next: boolean) => void | Promise<unknown>;
  /** Reply with one of your avatar stickers. */
  onSticker?: () => void;
  onHelpful?: () => void | Promise<unknown>;
  onMenu?: () => void;
  onCardClick?: () => void;
  onPrimaryAction?: (action: PostPrimaryAction) => void;
  onEmergencyAction?: (action: EmergencyAction) => unknown;
  onVote?: (optionIndex: number) => void;
  /** Open the original post inside a repost-with-comment. */
  onOpenQuoted?: () => void;
  /** Tap "… reposted" to see who shared it along the way. */
  onOpenRepostChain?: () => void;
  /** Shows the follow icon next to the name when provided (hidden on your own posts). */
  onFollow?: () => void;
  isFollowing?: boolean;
  followPending?: boolean;
  /** For events: whether the viewer is going (changes the button). */
  isGoing?: boolean;
};

// ── Helpers ──────────────────────────────────────────────────────────────────

const compact = (n?: number) => {
  if (!n) return '';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}K`;
  return String(n);
};

export function shortTimeAgo(iso?: string | null): string {
  if (!iso) return '';
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
}

/** Feed job salaries are typed in naira (free text), unlike prices which are kobo. */
function salaryText(raw: unknown): string | null {
  if (raw == null || raw === '') return null;
  const s = String(raw).trim();
  const digits = s.replace(/,/g, '');
  if (/^\d+(\.\d+)?$/.test(digits)) return `₦${Math.round(Number(digits)).toLocaleString('en-NG')}`;
  return s;
}

const cap = (s?: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/[_-]+/g, ' ') : '');

export function getPostKind(post: Post): PostKind {
  const m = post.metadata ?? {};
  if (post.type === 'poll' || m.poll) return 'poll';
  if (post.contentType === 'fyi' && m.fyiType === 'lost_found') return 'lost_found';
  if (post.cardStyle === 'emergency_red') return 'emergency';
  return (post.contentType as PostKind) ?? 'post';
}

const CONDITION: Record<string, string> = { new: 'Brand new', used: 'Tokunbo (used)', refurbished: 'Refurbished', free: 'Free' };
const DELIVERY: Record<string, string> = { pickup: 'Pickup', delivery: 'Delivery', both: 'Pickup or delivery' };

/** Icon badge per type: what the post is, shown on the avatar corner. */
export const KIND_BADGE: Partial<Record<PostKind, { icon: string; label: string; bg: string }>> = {
  fyi: { icon: '📢', label: 'FYI', bg: 'bg-amber-soft' },
  lost_found: { icon: '🔎', label: 'Lost and found', bg: 'bg-blue-soft' },
  poll: { icon: '📊', label: 'Poll', bg: 'bg-green-soft' },
  emergency: { icon: '🚨', label: 'Safety alert', bg: 'bg-red-soft' },
  marketplace: { icon: '🛒', label: 'For sale', bg: 'bg-green-soft' },
  job: { icon: '💼', label: 'Job', bg: 'bg-blue-soft' },
  event: { icon: '🎉', label: 'Event', bg: 'bg-purple-soft' },
  services: { icon: '🛠️', label: 'Service', bg: 'bg-blue-soft' },
  help_request: { icon: '🙏', label: 'Needs help', bg: 'bg-red-soft' },
  gossip: { icon: '💬', label: 'Talk', bg: 'bg-background' },
};

function InfoRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-sm text-navy">
      <span className="mt-0.5 shrink-0 text-muted" aria-hidden>{icon}</span>
      <span className="min-w-0">{children}</span>
    </p>
  );
}

type MediaEntry = { url: string; type?: MediaItem['type']; thumbnailUrl?: string };

// ── Type detail blocks ───────────────────────────────────────────────────────

function MarketplaceBlock({ post }: { post: Post }) {
  const m = post.metadata ?? {};
  const price = post.price ?? m.price;
  const condition = post.itemCondition ?? m.itemCondition;
  const delivery = post.deliveryOption ?? m.deliveryOption;
  const negotiable = post.isNegotiable ?? m.isNegotiable;
  const availability = post.availability ?? m.availability;
  const category = post.itemCategory ?? m.itemCategory;
  const isFree = condition === 'free' || price === 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-heading text-2xl font-black text-navy">{isFree ? 'Free' : price != null ? formatNaira(price) : 'Price on request'}</span>
        {negotiable && !isFree ? <span className="text-sm font-bold text-brand-green-dark">Negotiable</span> : null}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {availability === 'sold' ? <Chip tone="red">Sold</Chip> : availability === 'reserved' ? <Chip tone="amber">Reserved</Chip> : null}
        {condition && condition !== 'free' ? <Chip>{CONDITION[condition] ?? cap(condition)}</Chip> : null}
        {delivery ? <Chip>{DELIVERY[delivery] ?? cap(delivery)}</Chip> : null}
        {category ? <Chip>{cap(category)}</Chip> : null}
      </div>
    </div>
  );
}

function JobBlock({ post }: { post: Post }) {
  const m = post.metadata ?? {};
  const salary = salaryText(m.salary);
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-background p-3">
      {m.jobTitle ? <p className="font-heading text-lg font-extrabold leading-tight text-navy">{m.jobTitle}</p> : null}
      {salary ? (
        <p className="text-[15px] font-extrabold text-brand-green-dark">
          {salary}
          {/^₦/.test(salary) ? <span className="font-semibold text-muted"> / month</span> : null}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-1.5">
        {m.jobType ? <Chip tone="blue">{cap(m.jobType)}</Chip> : null}
        {m.workMode ? <Chip>{cap(m.workMode)}</Chip> : null}
      </div>
      {m.requirements ? <p className="text-sm text-muted">Needs: {m.requirements}</p> : null}
    </div>
  );
}

function EventBlock({ post }: { post: Post }) {
  const m = post.metadata ?? {};
  const dateIso = post.eventDate ?? m.eventDate;
  const time = post.eventTime ?? m.eventTime;
  const venue = post.venue ?? m.venue;
  const venueText = venue ? (typeof venue === 'object' ? [venue.name, venue.address].filter(Boolean).join(', ') : String(venue)) : '';
  const date = dateIso ? new Date(dateIso) : null;
  const ticket = post.ticketInfo ?? m.ticketInfo;
  const ticketPrice = post.ticketPrice ?? m.ticketPrice;
  const going = (post as { attendeesCount?: number }).attendeesCount ?? m.attendeesCount;

  return (
    <div className="flex items-stretch gap-3">
      {date ? (
        <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-purple-soft py-2 text-[#5E3BB8]" aria-hidden>
          <span className="text-[13px] font-bold">{date.toLocaleDateString('en-NG', { month: 'short' })}</span>
          <span className="font-heading text-2xl font-black leading-none">{date.getDate()}</span>
        </div>
      ) : null}
      <div className="flex min-w-0 flex-col justify-center gap-1">
        {date ? (
          <p className="text-sm font-extrabold text-navy">
            {date.toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })}
            {time ? ` · ${time}` : ''}
          </p>
        ) : null}
        {venueText ? <InfoRow icon={<MapPin size={15} />}>{venueText}</InfoRow> : null}
        <div className="flex flex-wrap items-center gap-1.5">
          {ticket === 'paid' && ticketPrice ? <Chip tone="purple">{formatNaira(ticketPrice)}</Chip> : ticket ? <Chip tone="green">Free entry</Chip> : null}
          {typeof going === 'number' && going > 0 ? (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-muted">
              <Users size={13} aria-hidden /> {going} going
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ServiceBlock({ post }: { post: Post }) {
  const m = post.metadata ?? {};
  const rateSuffix = m.rateType === 'hourly' ? ' / hour' : m.rateType === 'flat' ? ' flat' : m.rateType ? ' per job' : '';
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-background p-3">
      {m.serviceName ? <p className="font-heading text-lg font-extrabold leading-tight text-navy">{m.serviceName}</p> : null}
      {m.rate != null ? (
        <p className="text-[15px] font-extrabold text-brand-green-dark">
          {formatNaira(m.rate)}
          <span className="font-semibold text-muted">{rateSuffix}</span>
        </p>
      ) : null}
      {m.serviceArea ? <InfoRow icon={<MapPin size={15} />}>Covers {m.serviceArea}</InfoRow> : null}
      <div className="flex flex-wrap gap-1.5">
        {m.availability ? <Chip tone={m.availability === 'available' ? 'green' : 'neutral'}>{cap(m.availability)}</Chip> : null}
        {m.serviceCategory ? <Chip>{cap(m.serviceCategory)}</Chip> : null}
      </div>
    </div>
  );
}

function HelpBlock({ post }: { post: Post }) {
  const m = post.metadata ?? {};
  const cat = post.helpCategory ?? m.helpCategory;
  const target = post.targetAmount ?? m.targetAmount;
  const received = post.amountReceived ?? m.amountReceived ?? 0;
  const pct = target ? Math.min(100, Math.round((received / target) * 100)) : null;
  return (
    <div className="flex flex-col gap-2">
      {cat ? <div><Chip tone="red">{cap(cat)}</Chip></div> : null}
      {target ? (
        <div>
          <div className="h-2 overflow-hidden rounded-full bg-red-soft" role="progressbar" aria-valuenow={pct ?? 0} aria-valuemin={0} aria-valuemax={100} aria-label="Raised so far">
            <div className="h-full rounded-full bg-brand-red" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-xs font-bold text-muted">
            {formatNaira(received)} raised of {formatNaira(target)}
          </p>
        </div>
      ) : null}
    </div>
  );
}

/** Server shape: metadata.lostFound (see /api/v1/lost-found). HuudCredit pledges only, never cash. */
export type LostFoundMeta = {
  kind: 'lost' | 'found';
  itemName: string;
  category?: string;
  place?: string;
  seenAt?: string;
  pledge?: number;
  pledgeStatus?: 'none' | 'held' | 'assigned' | 'released' | 'refunded';
  status?: 'open' | 'matched' | 'returned' | 'closed';
};

const lostFoundOf = (post: Post) => (post.metadata?.lostFound ?? null) as LostFoundMeta | null;

function seenWhen(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const yesterday = new Date(today.getTime() - 864e5).toDateString() === d.toDateString();
  const time = d.toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit', hour12: true });
  if (sameDay) return `Today, ${time}`;
  if (yesterday) return `Yesterday, ${time}`;
  return d.toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' });
}

function LostFoundBlock({ post }: { post: Post }) {
  const lf = lostFoundOf(post);
  if (!lf) return null;
  const isFound = lf.kind === 'found';
  const done = lf.status === 'returned';
  // Closed by the person who posted it: say so, and don't invite claims (2026-12-02).
  const closed = lf.status === 'closed';
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-background p-3">
      <div className="flex items-center gap-2">
        {done ? <Chip tone="green" icon="✓">Returned</Chip> : closed ? <Chip>Closed</Chip> : <Chip tone={isFound ? 'green' : 'amber'}>{isFound ? 'Found' : 'Lost'}</Chip>}
        <p className="min-w-0 truncate font-heading text-lg font-extrabold text-navy">{lf.itemName}</p>
      </div>
      {lf.place ? (
        <InfoRow icon={<MapPin size={15} />}>
          {isFound ? 'Found at' : 'Last seen'} {lf.place}
          {lf.seenAt ? <span className="text-muted"> · {seenWhen(lf.seenAt)}</span> : null}
        </InfoRow>
      ) : null}
      {!done && !closed && lf.pledge && lf.pledgeStatus === 'held' ? (
        <p className="text-sm font-extrabold text-amber-ink">🪙 {lf.pledge} HuudCredit thank-you for whoever returns it</p>
      ) : null}
      {closed ? <p className="text-xs text-muted">The person who posted this has closed it.</p> : !done ? <p className="text-xs text-muted">{isFound ? 'To claim it, describe something only the owner would know.' : 'Returned items earn the finder 50 HuudCredit.'}</p> : null}
    </div>
  );
}

function PollBlock({ poll, onVote }: { poll: PostPoll; onVote?: (i: number) => void }) {
  const total = poll.options.reduce((s, o) => s + o.votes, 0);
  const ended = poll.endsAt ? new Date(poll.endsAt).getTime() < Date.now() : false;
  const showResults = ended || poll.myVote != null;
  const left = poll.endsAt && !ended ? Math.ceil((new Date(poll.endsAt).getTime() - Date.now()) / 864e5) : null;
  return (
    <div className="flex flex-col gap-2" role="group" aria-label="Poll">
      {poll.options.map((o, i) => {
        const pct = total ? Math.round((o.votes / total) * 100) : 0;
        const mine = poll.myVote === i;
        return showResults ? (
          <div key={i} className="relative min-h-11 overflow-hidden rounded-2xl border border-line">
            <div className={`absolute inset-y-0 left-0 ${mine ? 'bg-green-soft' : 'bg-background'}`} style={{ width: `${pct}%` }} aria-hidden />
            <div className="relative flex min-h-11 items-center justify-between gap-2 px-3.5 text-sm">
              <span className={`flex items-center gap-1.5 ${mine ? 'font-extrabold text-brand-green-dark' : 'font-semibold text-navy'}`}>
                {mine ? <Check size={15} aria-label="Your vote" /> : null}
                {o.text}
              </span>
              <span className="font-extrabold tabular-nums text-navy">{pct}%</span>
            </div>
          </div>
        ) : (
          <button
            key={i}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onVote?.(i);
            }}
            className="min-h-11 rounded-2xl border border-line bg-white px-3.5 text-left text-sm font-bold text-navy transition-colors hover:border-primary hover:bg-green-soft"
          >
            {o.text}
          </button>
        );
      })}
      <p className="text-xs font-bold text-muted">
        {total.toLocaleString('en-NG')} {total === 1 ? 'vote' : 'votes'}
        {ended ? ' · Poll closed' : left != null ? ` · ${left} ${left === 1 ? 'day' : 'days'} left` : ''}
      </p>
    </div>
  );
}

const SEVERITY: Record<string, { label: string; tone: ChipTone }> = {
  critical: { label: 'Critical', tone: 'red' },
  medium: { label: 'Serious', tone: 'amber' },
  low: { label: 'Low', tone: 'neutral' },
};

function EmergencyBlock({ post, onAction }: { post: Post; onAction?: (a: EmergencyAction) => unknown }) {
  const sev = SEVERITY[post.severity ?? ''] ?? null;
  // People abroad can't say "I'm nearby" or vouch for what is happening (diaspora mode, 2026-12-03).
  const away = useWhereabouts().data?.abroad === true;
  // Instant on the card (owner review 2026-12-02), kept in step with fresh data, undone on failure.
  const [cd, setCd] = useState<'confirm' | 'dispute' | null>(post.confirmDisputeAction ?? null);
  const [safe, setSafe] = useState(!!post.isSafe);
  const [nearby, setNearby] = useState(!!post.isNearby);
  const touched = useRef(0);
  const fresh = () => Date.now() - touched.current > 60_000;
  useEffect(() => { if (fresh()) setCd(post.confirmDisputeAction ?? null); }, [post.confirmDisputeAction]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (fresh()) setSafe(!!post.isSafe); }, [post.isSafe]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (fresh()) setNearby(!!post.isNearby); }, [post.isNearby]); // eslint-disable-line react-hooks/exhaustive-deps
  const btn = (on: boolean) =>
    `inline-flex min-h-10 items-center justify-center gap-1 rounded-full border px-3 text-[13px] font-bold transition-colors ${
      on ? 'border-transparent bg-navy text-white' : 'border-line bg-white text-navy hover:bg-background'
    }`;
  const fire = (a: EmergencyAction) => async (e: React.MouseEvent) => {
    e.stopPropagation();
    const before = { cd, safe, nearby };
    touched.current = Date.now();
    if (a === 'confirm' || a === 'dispute') setCd(cd === a ? null : a);
    if (a === 'safe') setSafe(!safe);
    if (a === 'nearby') setNearby(!nearby);
    try {
      await onAction?.(a);
    } catch {
      touched.current = 0;
      setCd(before.cd);
      setSafe(before.safe);
      setNearby(before.nearby);
      toast.error('That did not save. Try again.');
    }
  };
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {sev ? <Chip tone={sev.tone}>{sev.label}</Chip> : null}
        {post.emergencyType ? <Chip>{cap(post.emergencyType)}</Chip> : null}
        {post.verificationStatus === 'community_confirmed' ? <Chip tone="green" icon="✓">Neybors confirmed</Chip> : null}
      </div>
      {away ? (
        <p className="rounded-2xl bg-background px-3 py-2 text-xs font-bold text-muted">
          You&apos;re away from Nigeria, so &quot;It&apos;s true&quot; and &quot;I&apos;m nearby&quot; are for neybors on the ground. You can still share it or comment.
        </p>
      ) : (
      <>
      <p className="text-xs font-bold text-muted">Are you around there? Help your neybors know what is happening.</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={fire('confirm')} aria-pressed={cd === 'confirm'} className={btn(cd === 'confirm')}>✓ It&apos;s true</button>
        <button type="button" onClick={fire('dispute')} aria-pressed={cd === 'dispute'} className={btn(cd === 'dispute')}>✗ Not true</button>
        <button type="button" onClick={fire('safe')} aria-pressed={safe} className={btn(safe)}>🙋🏾 I&apos;m safe</button>
        <button type="button" onClick={fire('nearby')} aria-pressed={nearby} className={btn(nearby)}>📍 I&apos;m nearby</button>
      </div>
      </>
      )}
    </div>
  );
}

/** One-line summary of what a post is, for the framed original inside a repost. */
function quotedSummary(post: Post, kind: PostKind): string | null {
  const m = post.metadata ?? {};
  switch (kind) {
    case 'marketplace': {
      const price = post.price ?? m.price;
      return price != null ? `For sale · ${formatNaira(price)}` : 'For sale';
    }
    case 'job': return [m.jobTitle, salaryText(m.salary)].filter(Boolean).join(' · ') || 'Job';
    case 'event': {
      const d = post.eventDate ?? m.eventDate;
      return d ? `Event · ${new Date(d).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })}` : 'Event';
    }
    case 'services': return m.serviceName ? `Service · ${m.serviceName}` : 'Service';
    case 'lost_found': {
      const lf = lostFoundOf(post);
      return lf ? `${lf.kind === 'found' ? 'Found' : 'Lost'} · ${lf.itemName}` : 'Lost & Found';
    }
    case 'emergency': return 'Safety alert';
    case 'poll': return 'Poll';
    default: return null;
  }
}

function QuotedPost({ post, onOpen }: { post: Post; onOpen?: () => void }) {
  const a = post.author as PostAuthor;
  const name = [a?.firstName, a?.lastName].filter(Boolean).join(' ') || a?.name || a?.username || 'Neybor';
  const kind = getPostKind(post);
  const badge = KIND_BADGE[kind];
  const summary = quotedSummary(post, kind);
  const text = (post.content || post.body || '').trim();
  const first = Array.isArray(post.media) && post.media.length ? (typeof post.media[0] === 'string' ? post.media[0] : post.media[0].thumbnailUrl || post.media[0].url) : null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen?.();
      }}
      className="block w-full overflow-hidden rounded-2xl border border-line text-left transition-colors hover:bg-[#F6F8FB]"
      aria-label={`Original post by ${name}`}
    >
      <div className="flex items-center gap-2 px-3 pt-2.5 text-[13px]">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-green-soft text-[11px] font-extrabold text-brand-green-dark" aria-hidden>{name.charAt(0).toUpperCase()}</span>
        <span className="truncate font-extrabold text-navy">{name}</span>
        {badge ? <span aria-label={badge.label} role="img" className="shrink-0">{badge.icon}</span> : null}
        <span className="shrink-0 text-muted">· {shortTimeAgo(post.createdAt)}</span>
      </div>
      {summary ? (
        <p className={`px-3 pt-1 text-[13px] font-extrabold ${kind === 'emergency' ? 'text-[#C2353A]' : 'text-brand-green-dark'}`}>{summary}</p>
      ) : null}
      {text ? <p className="line-clamp-3 px-3 pt-1 text-sm leading-snug text-navy">{text}</p> : null}
      {first ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={first} alt="" loading="lazy" className="mt-2.5 aspect-[16/9] w-full object-cover" />
      ) : (
        <span className="block h-2.5" aria-hidden />
      )}
    </button>
  );
}

function primaryFor(kind: PostKind, post: Post): { action: PostPrimaryAction; label: string } | null {
  switch (kind) {
    case 'marketplace': return { action: 'message_seller', label: 'Message seller' };
    case 'job': return { action: 'apply', label: 'Message to apply' };
    case 'event': return { action: 'going', label: "I'm going" };
    case 'services': return { action: 'book', label: 'Book' };
    case 'help_request': return { action: 'help', label: 'I can help' };
    case 'lost_found': {
      const lf = lostFoundOf(post);
      if (!lf || lf.status === 'returned' || lf.status === 'closed') return null;
      return lf.kind === 'found'
        ? { action: 'its_mine', label: "It's mine" }
        : { action: 'found_it', label: 'I have it / I saw it' };
    }
    default: return null;
  }
}

// ── Card ─────────────────────────────────────────────────────────────────────
//
// Rebuilt 2026-12-02 (owner: "a complete rebuild like Twitter"; taps did not show, repost never
// changed colour). Layout: avatar column | name, @handle · time, ⋯ / kind label / text / details /
// photos / main button / action bar. Every action answers at once on the card (colour, filled icon,
// count) and goes back with a message if the server says no.

/** What each kind of post is called on the card, with its colour. */
const KIND_LINE: Partial<Record<PostKind, { icon: string; label: string; cls: string }>> = {
  fyi: { icon: '📢', label: 'FYI', cls: 'text-[#2A6FB0]' },
  lost_found: { icon: '🔎', label: 'Lost & Found', cls: 'text-[#2A6FB0]' },
  poll: { icon: '📊', label: 'Poll', cls: 'text-[#B7791F]' },
  emergency: { icon: '🚨', label: 'Safety alert', cls: 'text-[#C2353A]' },
  marketplace: { icon: '🛒', label: 'For sale', cls: 'text-brand-green-dark' },
  job: { icon: '💼', label: 'Job', cls: 'text-[#4A5A80]' },
  event: { icon: '🎉', label: 'Event', cls: 'text-[#7A4FD8]' },
  services: { icon: '🛠️', label: 'Service', cls: 'text-[#4A5A80]' },
  help_request: { icon: '🙏', label: 'Needs help', cls: 'text-[#6D4BD8]' },
};

type Tone = 'red' | 'green' | 'blue';
const TONE: Record<Tone, { on: string; hover: string }> = {
  red: { on: 'text-[#E0245E]', hover: 'hover:text-[#E0245E] hover:bg-[#E0245E]/10' },
  green: { on: 'text-brand-green-dark', hover: 'hover:text-brand-green-dark hover:bg-green-soft' },
  blue: { on: 'text-[#1D9BF0]', hover: 'hover:text-[#1D9BF0] hover:bg-[#1D9BF0]/10' },
};

/** One action in the bar: icon and count, coloured when on, a small pop when turned on. */
function BarButton({
  label,
  count,
  on,
  tone,
  onClick,
  icon,
  busy,
}: {
  label: string;
  count?: number;
  on?: boolean;
  tone: Tone;
  onClick: () => void;
  icon: (on: boolean) => ReactNode;
  busy?: boolean;
}) {
  const [pop, setPop] = useState(false);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (!on) {
          setPop(true);
          window.setTimeout(() => setPop(false), 260);
        }
        onClick();
      }}
      disabled={busy}
      aria-label={count ? `${label}, ${count}` : label}
      aria-pressed={on}
      className={`group -my-1 inline-flex min-h-10 items-center gap-1 rounded-full pr-2 text-[13px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 ${
        on ? `${TONE[tone].on} font-bold` : 'text-muted'
      } ${TONE[tone].hover.split(' ')[0]}`}
    >
      <span
        className={`grid h-9 w-9 place-items-center rounded-full transition-transform ${TONE[tone].hover.split(' ').slice(1).join(' ')} ${
          pop ? 'motion-safe:scale-125' : ''
        }`}
      >
        {icon(!!on)}
      </span>
      {count ? <span className="-ml-1">{compact(count)}</span> : null}
    </button>
  );
}

/** Local, instant state for a toggle + its count, kept in step with fresh data from the server. */
function useToggle(serverOn: boolean, serverCount: number) {
  const [on, setOn] = useState(serverOn);
  const [count, setCount] = useState(serverCount);
  const [busy, setBusy] = useState(false);
  // What you just asked for wins over older data for a minute: the Feed reloads right after a tap and
  // can briefly bring back the old state (the card flipped back on its own; owner review 2026-12-02).
  const wanted = useRef<{ on: boolean; at: number } | null>(null);
  useEffect(() => {
    const w = wanted.current;
    if (w && Date.now() - w.at < 60_000 && serverOn !== w.on) return;
    wanted.current = null;
    setOn(serverOn);
    setCount(serverCount);
  }, [serverOn, serverCount]);
  const flip = async (action: ((next: boolean) => unknown) | undefined, failText: string) => {
    if (!action || busy) return;
    const was = on;
    wanted.current = { on: !was, at: Date.now() };
    setOn(!was);
    setCount((n) => Math.max(0, n + (was ? -1 : 1)));
    setBusy(true);
    try {
      await action(!was);
    } catch (e) {
      wanted.current = null;
      setOn(was);
      setCount((n) => Math.max(0, n + (was ? 1 : -1)));
      toast.error(e instanceof Error && e.message ? e.message : failText);
    } finally {
      setBusy(false);
    }
  };
  return { on, count, busy, flip };
}

export function PostCard({
  post,
  onLike,
  onComment,
  onShare,
  onSave,
  onRepost,
  onSticker,
  onHelpful,
  onMenu,
  onCardClick,
  onPrimaryAction,
  onEmergencyAction,
  onVote,
  onOpenQuoted,
  onOpenRepostChain,
  onFollow,
  isFollowing,
  followPending,
  isGoing,
}: PostCardProps) {
  const [expanded, setExpanded] = useState(false);

  const author = post.author as PostAuthor & { location?: { lga?: string } };
  const name = [author?.firstName, author?.lastName].filter(Boolean).join(' ') || author?.name || author?.username || 'Neybor';
  const username = author?.username;
  const isAnonymous = !author?.id || author.id === 'anonymous';
  const avatar = resolveUserAvatarUrl(author);
  const area = (post.location as { lga?: string } | undefined)?.lga || author?.location?.lga || '';
  const loc = post.location as { latitude?: number; longitude?: number; lat?: number; lng?: number } | undefined;
  const plat = loc?.latitude ?? loc?.lat;
  const plng = loc?.longitude ?? loc?.lng;
  const mapLink =
    typeof plat === 'number' && typeof plng === 'number' && (plat !== 0 || plng !== 0)
      ? `/huud?lat=${plat.toFixed(3)}&lng=${plng.toFixed(3)}`
      : null;

  const kind = getPostKind(post);
  const kindLine = KIND_LINE[kind];
  const primary = primaryFor(kind, post);
  const isEmergency = kind === 'emergency';
  const helpfulKind = (kind === 'fyi' || kind === 'lost_found') && !!onHelpful;
  const poll = (post.metadata?.poll as PostPoll | undefined) ?? null;

  // Instant on-card state (owner 2026-12-02: likes and reposts did not visibly change).
  const like = useToggle(!!post.isLiked, Number(post.likes) || 0);
  const helpful = useToggle(!!post.isHelpful, Number(post.helpfulCount) || 0);
  const repost = useToggle(!!post.isShared, Number(post.shares) || 0);
  const save = useToggle(!!post.isSaved, 0);

  const text = (post.content || post.body || '').trim();
  const isLong = text.length > 280;

  const media: MediaEntry[] = Array.isArray(post.media)
    ? post.media
        .map((m) => (typeof m === 'string' ? { url: m } : { url: m.url, type: m.type, thumbnailUrl: m.thumbnailUrl }))
        .filter((m) => Boolean(m.url))
    : [];

  const detail =
    kind === 'marketplace' ? <MarketplaceBlock post={post} />
    : kind === 'job' ? <JobBlock post={post} />
    : kind === 'event' ? <EventBlock post={post} />
    : kind === 'services' ? <ServiceBlock post={post} />
    : kind === 'help_request' ? <HelpBlock post={post} />
    : kind === 'lost_found' ? <LostFoundBlock post={post} />
    : kind === 'poll' && poll ? <PollBlock poll={poll} onVote={onVote} />
    : isEmergency ? <EmergencyBlock post={post} onAction={onEmergencyAction} />
    : null;

  // Tapping anywhere on the post (not a button, link, field or video) opens it.
  const handleCardClick = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest('button, a, video, input, textarea, select, [role="button"], [role="dialog"]')) return;
    if (window.getSelection?.()?.toString()) return; // selecting text is not a tap
    onCardClick?.();
  };

  const avatarEl = isAnonymous || !username ? (
    <span className="grid h-11 w-11 place-items-center rounded-full bg-background text-lg" aria-hidden>👤</span>
  ) : avatar ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={avatar} alt="" className="h-11 w-11 rounded-full object-cover" />
  ) : (
    <span className="grid h-11 w-11 place-items-center rounded-full bg-green-soft font-heading text-base font-extrabold text-brand-green-dark" aria-hidden>
      {name.charAt(0).toUpperCase()}
    </span>
  );

  return (
    <article
      aria-label={`${kindLine ? kindLine.label + ' from' : 'Post from'} ${isAnonymous ? 'a neybor' : name}`}
      onClick={handleCardClick}
      className={`w-full cursor-pointer rounded-2xl bg-white px-3 pb-1.5 pt-3 shadow-[0_1px_3px_rgba(29,36,51,0.08)] ring-1 ring-[rgba(29,36,51,0.06)] transition-colors hover:bg-[#FBFCFD] ${
        isEmergency ? 'ring-[#C2353A]/30' : ''
      }`}
    >
      {/* Reposted / pinned line, lined up with the text column */}
      {post.isPinned || post.repostedBy ? (
        <div className="mb-1 flex min-w-0 items-center gap-1.5 pl-[34px] text-[13px] font-bold text-muted">
          {post.isPinned ? (
            <>
              <Pin size={14} aria-hidden /> Pinned
            </>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenRepostChain?.();
              }}
              disabled={!onOpenRepostChain}
              className="inline-flex min-w-0 items-center gap-1 truncate hover:underline disabled:no-underline"
            >
              <Repeat2 size={15} className="shrink-0" aria-hidden /> {post.repostedBy?.name || `@${post.repostedBy?.username}`} reposted
            </button>
          )}
        </div>
      ) : null}

      {/* Avatar, name and what the post is on one row; the post itself starts under the avatar and
          uses the full width (owner 2026-12-11: no long empty strip down the side). */}
      <div className="flex items-center gap-3">
        {/* Avatar */}
        <div className="shrink-0">
          {isAnonymous || !username ? (
            avatarEl
          ) : (
            <Link href={`/profile/${username}`} className="block" aria-label={`${name}'s profile`} onClick={(e) => e.stopPropagation()}>
              {avatarEl}
            </Link>
          )}
        </div>

        {/* Name line */}
        <div className="min-w-0 flex-1">
          <header className="flex min-w-0 items-start gap-1">
            <p className="flex min-w-0 flex-1 items-center gap-x-1 whitespace-nowrap text-[15px] leading-5">
              {isAnonymous || !username ? (
                <span className="min-w-0 truncate font-extrabold text-navy">{isAnonymous ? 'A neybor' : name}</span>
              ) : (
                <Link href={`/profile/${username}`} onClick={(e) => e.stopPropagation()} className="min-w-0 max-w-[70%] shrink-0 truncate font-extrabold text-navy hover:underline">
                  {name}
                </Link>
              )}
              <span className="shrink-0"><PostCardVerificationBadge author={author} hidden={isAnonymous} isVerified={author?.isVerified} /></span>
              {username && !isAnonymous ? <span className="min-w-0 truncate text-[14px] text-muted">@{username}</span> : null}
              <span className="text-muted" aria-hidden>·</span>
              <time dateTime={post.createdAt} className="shrink-0 text-[14px] text-muted">{shortTimeAgo(post.createdAt)}</time>
            </p>
            {onFollow && !isAnonymous ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onFollow();
                }}
                disabled={followPending}
                aria-label={isFollowing ? `Following ${name}. Tap to unfollow` : `Follow ${name}`}
                aria-pressed={!!isFollowing}
                className={`-mt-1.5 grid h-8 w-8 shrink-0 place-items-center rounded-full transition-colors disabled:opacity-50 ${
                  isFollowing ? 'text-brand-green-dark hover:bg-green-soft' : 'text-muted hover:bg-background hover:text-navy'
                }`}
              >
                {followPending ? (
                  <Loader2 className="h-[17px] w-[17px] motion-safe:animate-spin" aria-hidden />
                ) : isFollowing ? (
                  <UserCheck className="h-[17px] w-[17px]" aria-hidden />
                ) : (
                  <UserPlus className="h-[17px] w-[17px]" aria-hidden />
                )}
              </button>
            ) : null}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onMenu?.();
              }}
              aria-label="More options"
              aria-haspopup="menu"
              className="-mr-1 -mt-1.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted hover:bg-[#1D9BF0]/10 hover:text-[#1D9BF0]"
            >
              <MoreHorizontal size={18} aria-hidden />
            </button>
          </header>

          {/* What this post is, and where */}
          {kindLine || area ? (
            <p className="mt-0.5 flex min-w-0 items-center gap-1 text-[13px] font-bold">
              {kindLine ? (
                <span className={`inline-flex items-center gap-1 ${kindLine.cls}`}>
                  {isEmergency ? <span className="h-2 w-2 rounded-full bg-[#C2353A] motion-safe:animate-pulse" aria-hidden /> : <span aria-hidden>{kindLine.icon}</span>}
                  {kindLine.label}
                </span>
              ) : null}
              {kindLine && area ? <span className="text-muted" aria-hidden>·</span> : null}
              {area ? (
                <span className="inline-flex min-w-0 items-center gap-0.5 truncate font-semibold text-muted">
                  <MapPin size={12} className="shrink-0" aria-hidden />
                  {area}
                </span>
              ) : null}
            </p>
          ) : null}
        </div>
      </div>

      {/* The post: full width, under the avatar */}
      <div className="mt-2 min-w-0">
        <div>

          {text ? (
            <div className="mt-1">
              <div className={`whitespace-pre-wrap break-words text-[15px] leading-[1.45] text-navy ${!expanded && isLong ? 'line-clamp-6' : ''}`}>
                {renderFormattedText(text, { stopPropagation: true })}
              </div>
              {isLong ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpanded((v) => !v);
                  }}
                  className="mt-0.5 text-[15px] font-bold text-[#1D9BF0] hover:underline"
                >
                  {expanded ? 'Show less' : 'Show more'}
                </button>
              ) : null}
            </div>
          ) : null}

          {detail ? <div className="mt-2.5">{detail}</div> : null}

          {media.length ? (
            <div className="mt-2.5 overflow-hidden rounded-2xl ring-1 ring-line">
              <PhotoCarousel items={media} alt={text ? text.slice(0, 80) : `Post by ${name}`} />
            </div>
          ) : null}

          {post.quotedPost ? (
            <div className="mt-2.5">
              <QuotedPost post={post.quotedPost} onOpen={onOpenQuoted ?? onCardClick} />
            </div>
          ) : null}

          {primary && onPrimaryAction ? (
            <div className="mt-2.5">
              <Button
                variant={primary.action === 'going' && isGoing ? 'secondary' : 'soft'}
                size="sm"
                fullWidth
                onClick={(e) => {
                  e.stopPropagation();
                  onPrimaryAction(primary.action);
                }}
              >
                {primary.action === 'going' && isGoing ? '✓ You’re going' : primary.label}
              </Button>
            </div>
          ) : null}

          {/* Street block only (~110 m), like the map pins; never for anonymous posts. */}
          {mapLink && !isAnonymous ? (
            <a
              href={mapLink}
              onClick={(e) => e.stopPropagation()}
              className="mt-2 inline-flex min-h-8 items-center gap-1 rounded-full bg-green-soft px-3 text-xs font-extrabold text-brand-green-dark"
            >
              📍 See on map
            </a>
          ) : null}

          {/* Action bar: reply, repost, like (or helpful), sticker, save, share */}
          <footer className="mt-1.5 flex max-w-[420px] items-center justify-between -ml-2">
            <BarButton label="Comment" count={Number(post.comments) || 0} tone="blue" onClick={onComment} icon={() => <MessageCircle size={18} aria-hidden />} />
            {onRepost ? (
              <BarButton
                label={repost.on ? 'Undo repost' : 'Repost'}
                count={repost.count}
                on={repost.on}
                tone="green"
                busy={repost.busy}
                onClick={() => void repost.flip((next) => onRepost(next), "Couldn't repost. Try again.")}
                icon={() => <Repeat2 size={19} aria-hidden />}
              />
            ) : null}
            {helpfulKind ? (
              <BarButton
                label={helpful.on ? 'Marked helpful' : 'Helpful'}
                count={helpful.count}
                on={helpful.on}
                tone="green"
                busy={helpful.busy}
                onClick={() => (helpful.on ? toast.info('You marked this helpful.') : void helpful.flip(() => onHelpful?.(), "Couldn't save that. Try again."))}
                icon={(on) => <ThumbsUp size={18} className={on ? 'fill-current' : ''} aria-hidden />}
              />
            ) : (
              <BarButton
                label={like.on ? 'Liked' : 'Like'}
                count={like.count}
                on={like.on}
                tone="red"
                busy={like.busy}
                onClick={() => void like.flip((next) => onLike(next), "Couldn't like that. Try again.")}
                icon={(on) => <Heart size={18} className={on ? 'fill-current' : ''} aria-hidden />}
              />
            )}
            {onSticker ? (
              <BarButton label="Reply with a sticker" tone="blue" onClick={onSticker} icon={() => <Sticker size={18} aria-hidden />} />
            ) : null}
            <BarButton
              label={save.on ? 'Saved' : 'Save'}
              on={save.on}
              tone="green"
              busy={save.busy}
              onClick={() => void save.flip((next) => onSave(next), "Couldn't save that. Try again.")}
              icon={(on) => <Bookmark size={18} className={on ? 'fill-current' : ''} aria-hidden />}
            />
            <BarButton label="Share" tone="blue" onClick={onShare} icon={() => <Share2 size={17} aria-hidden />} />
          </footer>
        </div>
      </div>
    </article>
  );
}
