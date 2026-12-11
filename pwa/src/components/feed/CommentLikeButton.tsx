'use client';

import { useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { toast } from 'sonner';

/**
 * One heart and its count, changed on tap like the post card (owner review 2026-12-11: comment likes
 * were lost and the row showed both a "Like" word and a heart). The tap says what it wants (like or
 * unlike), goes back and says so if the server fails, and a newer server copy never undoes a fresh tap.
 */
export function useCommentLike(serverOn: boolean, serverCount: number) {
    const [on, setOn] = useState(serverOn);
    const [count, setCount] = useState(serverCount);
    const busy = useRef(false);
    const wanted = useRef<{ on: boolean; at: number } | null>(null);
    useEffect(() => {
        const w = wanted.current;
        if (w && Date.now() - w.at < 60_000 && serverOn !== w.on) return;
        wanted.current = null;
        setOn(serverOn);
        setCount(serverCount);
    }, [serverOn, serverCount]);
    const flip = async (send: (next: boolean) => Promise<unknown>) => {
        if (busy.current) return;
        busy.current = true;
        const next = !on;
        wanted.current = { on: next, at: Date.now() };
        setOn(next);
        setCount((n) => Math.max(0, n + (next ? 1 : -1)));
        try {
            await send(next);
        } catch {
            wanted.current = null;
            setOn(!next);
            setCount((n) => Math.max(0, n + (next ? -1 : 1)));
            toast.error("Couldn't like that. Try again.");
        } finally {
            busy.current = false;
        }
    };
    return { on, count, flip };
}

/** The one like control on a comment: the post card's heart and red, with the count under it. */
export function CommentLikeButton({
    liked,
    count,
    send,
    disabled,
}: {
    liked: boolean;
    count: number;
    /** true = like, false = unlike. Rejects on failure so the heart goes back. */
    send: (next: boolean) => Promise<unknown>;
    disabled?: boolean;
}) {
    const like = useCommentLike(liked, count);
    const label = `${like.on ? 'Liked' : 'Like'}${like.count ? `, ${like.count}` : ''}`;
    return (
        <button
            type="button"
            onClick={() => void like.flip(send)}
            disabled={disabled}
            aria-pressed={like.on}
            aria-label={label}
            className={`-mr-1 flex min-h-10 min-w-10 flex-shrink-0 flex-col items-center justify-center gap-0.5 rounded-full tabular-nums transition-colors hover:bg-[#E0245E]/10 hover:text-[#E0245E] disabled:opacity-50 ${
                like.on ? 'text-[#E0245E]' : 'text-muted'
            }`}
        >
            <Heart size={16} className={like.on ? 'fill-current' : ''} aria-hidden />
            {like.count > 0 ? <span className="text-[11px] font-bold leading-none">{like.count}</span> : null}
        </button>
    );
}
