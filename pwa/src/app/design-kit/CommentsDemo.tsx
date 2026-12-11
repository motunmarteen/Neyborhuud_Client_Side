'use client';

import { CommentLikeButton } from '@/components/feed/CommentLikeButton';
import { VerifiedTick } from '@/components/ui/VerifiedTick';

/** A comment row as every comment list draws it: one heart with its count, the blue tick only for verified accounts. */
const SAMPLE = [
  { name: 'Dr Laja', username: 'drlaja', body: 'The water board says supply comes back on Thursday.', time: '12m', likes: 14, liked: true },
  { name: 'Ada Okafor', username: 'ada_o', body: 'Thank you. Our street has been dry since Monday.', time: '8m', likes: 3, liked: false },
  { name: 'Musa Bello', username: 'musab', body: 'Same in Ward 4.', time: '2m', likes: 0, liked: false },
];

export function CommentsDemo() {
  return (
    <div className="max-w-[560px] divide-y divide-line">
      {SAMPLE.map((c) => (
        <div key={c.username} className="flex gap-2.5 py-2">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-green-soft font-heading text-[15px] font-extrabold text-brand-green-dark">
            {c.name.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <div className="inline-block max-w-full rounded-[18px] bg-background px-3.5 py-2">
                  <p className="flex min-w-0 items-center gap-1 text-[14px] leading-5">
                    <span className="truncate font-extrabold text-navy">{c.name}</span>
                    <VerifiedTick username={c.username} />
                    <span className="truncate text-[13px] text-muted">@{c.username}</span>
                  </p>
                  <p className="text-[14px] leading-[1.45] text-navy">{c.body}</p>
                </div>
                <div className="mt-1 flex items-center gap-4 pl-1 text-[12px] text-muted">
                  <span>{c.time}</span>
                  <button type="button" className="font-bold hover:text-navy">Reply</button>
                </div>
              </div>
              <CommentLikeButton liked={c.liked} count={c.likes} send={() => new Promise((r) => setTimeout(r, 300))} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
