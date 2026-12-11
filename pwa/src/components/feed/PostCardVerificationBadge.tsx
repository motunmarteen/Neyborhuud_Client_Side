import type { PostAuthor } from '@/types/api';
import { VerifiedTickIcon } from '@/components/ui/VerifiedTick';
import { hasVerifiedTick } from '@/lib/verifiedAccounts';

/**
 * The blue verified tick beside an author's name (owner 2026-12-11): the familiar scalloped badge,
 * shown only for the accounts in lib/verifiedAccounts, matched by username. The older tier-based
 * green tick is gone. Props are kept so every caller works unchanged.
 */
type PostCardVerificationBadgeProps = {
  isVerified?: boolean;
  author?: { username?: string | null } | PostAuthor | Record<string, unknown> | null;
  verificationBadge?: PostAuthor['verificationBadge'];
  hidden?: boolean;
  withAvatarBackground?: boolean;
  avatarBadgeSize?: 'sm' | 'md';
};

export function PostCardVerificationBadge({
  author,
  hidden = false,
  withAvatarBackground = false,
  avatarBadgeSize = 'md',
}: PostCardVerificationBadgeProps) {
  if (hidden) return null;
  const username = (author as { username?: string | null } | null | undefined)?.username ?? null;
  if (!hasVerifiedTick(username)) return null;
  const tick = <VerifiedTickIcon size={withAvatarBackground && avatarBadgeSize === 'sm' ? 14 : 16} />;

  if (withAvatarBackground) {
    const sizeClass = avatarBadgeSize === 'sm' ? 'h-[17px] w-[17px]' : 'h-[20px] w-[20px]';
    return (
      <div className={`pointer-events-none absolute -bottom-1 -right-1 z-10 flex ${sizeClass} select-none items-center justify-center rounded-full bg-white`}>
        {tick}
      </div>
    );
  }
  return tick;
}
