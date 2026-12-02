'use client';

/** Chats (bottom bar): people and group conversations in one list, newest first. */

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { UserPlus, Users } from 'lucide-react';
import { AppBrowseLayout } from '@/components/layout/AppBrowseLayout';
import { BrowseSearchField } from '@/components/layout/BrowseSearchField';
import { ChatsStream } from '@/components/friendship/ChatsStream';
import { useTranslation } from '@/lib/i18n';

const SHORTCUT =
  'grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white shadow-[0_2px_8px_rgba(29,36,51,0.08)] transition-colors hover:bg-[#F6F8FB]';

function Inbox() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  return (
    <AppBrowseLayout
      header={
        // One line: search, then two small buttons (owner rule: no stacked rows of pill buttons, 2026-12-02).
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <BrowseSearchField value={search} onChange={setSearch} placeholder={t('chats.search')} />
          </div>
          <Link href="/friendship" className={SHORTCUT} aria-label={t('chats.findNeighbours')} title={t('chats.findNeighbours')}>
            <UserPlus size={19} className="text-brand-green-dark" aria-hidden />
          </Link>
          <Link href="/communities" className={SHORTCUT} aria-label={t('chats.communities')} title={t('chats.communities')}>
            <Users size={19} className="text-brand-green-dark" aria-hidden />
          </Link>
        </div>
      }
    >
      <ChatsStream search={search} />
    </AppBrowseLayout>
  );
}

export default function ChatInboxPage() {
  return (
    <Suspense>
      <Inbox />
    </Suspense>
  );
}
