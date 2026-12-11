'use client';

/**
 * "3 new near you ↑" (owner 2026-12-02). A small white pill that slides down under the top bar while
 * you scroll, with the faces of up to three people who posted. Tap it to glide to the top and see
 * them. Reduced motion: no slide, just appears.
 */

import type { Post, PostAuthor } from '@/types/api';
import { resolveUserAvatarUrl } from '@/lib/userAvatar';
import { personName } from '@/lib/personName';

export function NewPostsPill({ posts, onShow }: { posts: Post[]; onShow: () => void }) {
  if (!posts.length) return null;
  const faces: PostAuthor[] = [];
  const seen = new Set<string>();
  for (const p of posts) {
    const a = p.author as PostAuthor | undefined;
    const key = a?.id || a?.username || '';
    if (!a || !key || seen.has(key)) continue;
    seen.add(key);
    faces.push(a);
    if (faces.length === 3) break;
  }
  const n = posts.length;
  const label = `${n > 9 ? '9+' : n} new ${n === 1 ? 'post' : 'posts'} near you`;
  return (
    <div className="pointer-events-none sticky top-[calc(var(--safe-top)+4.25rem)] z-30 flex justify-center">
      <button
        type="button"
        onClick={onShow}
        aria-label={`${label}. Show them`}
        className="nh-new-pill pointer-events-auto mt-2 inline-flex min-h-10 items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-3.5 text-[14px] font-extrabold text-navy shadow-[0_6px_20px_rgba(29,36,51,0.18)] ring-1 ring-[#CFEBDC]"
      >
        <span className="flex -space-x-2" aria-hidden>
          {faces.length ? (
            faces.map((a, i) => {
              const src = resolveUserAvatarUrl(a);
              const name = personName(a) || a.name || a.username || '?';
              return src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} alt="" className="h-7 w-7 rounded-full object-cover ring-2 ring-white" />
              ) : (
                <span key={i} className="grid h-7 w-7 place-items-center rounded-full bg-green-soft text-[12px] font-extrabold text-brand-green-dark ring-2 ring-white">
                  {name.charAt(0).toUpperCase()}
                </span>
              );
            })
          ) : (
            <span className="grid h-7 w-7 place-items-center rounded-full bg-green-soft text-[14px] ring-2 ring-white">✨</span>
          )}
        </span>
        <span>{label}</span>
        <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-[13px] text-white" aria-hidden>↑</span>
      </button>
    </div>
  );
}
