/**
 * UserListItem Component
 * Displays a user in followers/following lists with follow/unfollow functionality
 */

'use client';

import Link from 'next/link';
import { useFollow } from '@/hooks/useFollow';
import type { FollowerUser } from '@/types/follow';
import MapPinAvatar from '@/components/ui/MapPinAvatar';
import { VerifiedTick } from '@/components/ui/VerifiedTick';
import { personName } from '@/lib/personName';

interface UserListItemProps {
  user: FollowerUser;
}

export function UserListItem({ user }: UserListItemProps) {
  // Get display name
  const displayName =
    user.firstName && user.lastName
      ? personName(user)
      : user.firstName || user.username;

  const userInitial = displayName[0]?.toUpperCase() || 'U';

  return (
    <div className="flex items-center justify-between px-6 py-3.5 hover:bg-slate-50/50 border-b border-line transition-colors">
      {/* User Info */}
      <Link
        href={`/profile/${user.username}`}
        className="flex items-center gap-3.5 flex-1 min-w-0"
      >
        {/* Profile Picture */}
        <MapPinAvatar
          src={user.profilePicture || user.avatarUrl}
          alt={displayName}
          fallbackInitial={userInitial}
          size="md"
        />

        {/* Name and Username */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="font-semibold text-navy text-[15px] truncate">
              {displayName}
            </p>
            <VerifiedTick username={user.username} size={15} />
          </div>
          <p className="text-muted text-[13px] truncate">
            @{user.username}
          </p>
          {user.bio && (
            <p className="text-muted text-[12px] line-clamp-1 mt-0.5">
              {user.bio}
            </p>
          )}
        </div>
      </Link>
    </div>
  );
}
