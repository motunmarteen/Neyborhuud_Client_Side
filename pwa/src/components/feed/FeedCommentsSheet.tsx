'use client';

import { useEffect, useMemo, useState } from 'react';
import { BottomSheetDragHandle } from '@/components/ui/BottomSheetDragHandle';
import { useBottomSheetDrag } from '@/hooks/useBottomSheetDrag';
import { useBottomSheetMount } from '@/hooks/useBottomSheetMount';
import { usePost } from '@/hooks/usePosts';
import { useCommentMutations } from '@/hooks/useComments';
import { CommentForm } from '@/components/feed/CommentForm';
import { CommentItem } from '@/components/feed/CommentItem';
import { X, ChevronDown, MessageSquare } from 'lucide-react';

type CommentTarget = { kind: 'post'; id: string };

interface FeedCommentsSheetProps {
    isOpen: boolean;
    target: CommentTarget | null;
    onClose: () => void;
    desktopAnchor?: { left: number; width: number } | null;
}

export function FeedCommentsSheet({ isOpen, target, onClose, desktopAnchor = null }: FeedCommentsSheetProps) {
    const { mounted: isMounted, visible: isVisible } = useBottomSheetMount({ open: isOpen, onClose });
    const { handleProps, getPanelStyle, reset } = useBottomSheetDrag({ onDismiss: onClose });
    const [sortBy, setSortBy] = useState<'relevant' | 'newest'>('relevant');

    const activeTarget = isOpen ? target : null;
    const activePostId = activeTarget?.id ?? null;

    const { data: postDetails, isLoading: isPostLoading, isError: isPostError } = usePost(activePostId);
    const { isCreating: isPostingComment } = useCommentMutations(activePostId || '');

    const commentsCount = useMemo(() => {
        if (!activeTarget) return 0;
        return postDetails?.content?.comments || postDetails?.comments?.length || 0;
    }, [activeTarget, postDetails]);

    const sortedComments = useMemo(() => {
        const comments = postDetails?.comments;
        if (!comments?.length) return [];
        const copy = [...comments];
        if (sortBy === 'newest') {
            return copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        }
        // "Most relevant" — most-liked first, ties broken by recency
        return copy.sort((a, b) => {
            if ((b.likes || 0) !== (a.likes || 0)) return (b.likes || 0) - (a.likes || 0);
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
    }, [postDetails?.comments, sortBy]);

    useEffect(() => {
        if (isOpen) reset();
    }, [isOpen, reset]);

    if (!isMounted || !activeTarget) return null;
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;

    return (
        <div className="fixed inset-0 z-[70] flex items-end justify-center">
            <button
                type="button"
                className={`absolute inset-0 bg-[rgba(29,36,51,0.38)] transition-opacity duration-200 ${
                    isVisible ? 'opacity-100' : 'opacity-0'
                }`}
                onClick={onClose}
                aria-label="Close comments"
            />

            <section
                className={`relative flex w-full max-h-[86vh] flex-col overflow-hidden rounded-t-[28px] bg-white text-navy shadow-[0_-12px_40px_rgba(29,36,51,0.18)] md:max-w-[560px]`}
                style={{
                    ...getPanelStyle(isVisible, 520),
                    position: isDesktop && desktopAnchor ? 'fixed' : 'relative',
                    left: isDesktop && desktopAnchor ? `${desktopAnchor.left}px` : undefined,
                    bottom: isDesktop && desktopAnchor ? 0 : undefined,
                    width: isDesktop && desktopAnchor ? `${desktopAnchor.width}px` : undefined,
                    maxWidth: isDesktop && desktopAnchor ? `${desktopAnchor.width}px` : undefined,
                }}
                role="dialog"
                aria-modal="true"
                aria-label="Comments"
            >
                {/* A plain white sheet like every other sheet in the app (owner review 2026-12-02). */}

                <div className="relative z-[1] flex min-h-0 flex-1 flex-col">
                <BottomSheetDragHandle handleProps={handleProps} className="pt-2.5 pb-1" />

                <div className="flex items-center justify-between border-b border-line px-4 pb-2.5 pt-1">
                    <h2 className="font-heading text-[17px] font-extrabold text-navy">
                        Comments{commentsCount ? <span className="ml-1 text-[15px] font-bold text-muted">({commentsCount})</span> : null}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="grid h-9 w-9 place-items-center rounded-full bg-background text-navy transition-colors hover:bg-line"
                        aria-label="Close comments"
                    >
                        <X size={18} aria-hidden />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-3 py-2">
                    {/* Sort header (Facebook style) */}
                    {!isPostLoading && !isPostError && !!postDetails?.comments?.length && (
                        <div className="mb-1 flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() => setSortBy((prev) => (prev === 'relevant' ? 'newest' : 'relevant'))}
                                className="flex items-center gap-1 text-[13px] font-bold text-navy transition-colors hover:text-brand-green-dark"
                            >
                                {sortBy === 'relevant' ? 'Most relevant' : 'Newest'}
                                <ChevronDown size={16} />
                            </button>
                        </div>
                    )}
                    {isPostLoading ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary/40 border-t-primary" />
                        </div>
                    ) : isPostError ? (
                        <div className="rounded-2xl bg-background px-4 py-8 text-center text-sm text-navy">
                            The comments did not load. Close this and try again.
                        </div>
                    ) : sortedComments.length ? (
                        <div className="divide-y divide-black/[0.04] ">
                            {sortedComments.map((comment) => (
                                <CommentItem key={comment.id} comment={comment} postId={activeTarget.id} />
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center py-12 text-center">
                            <MessageSquare className="h-8 w-8 text-brand-green-dark opacity-60" aria-hidden />
                            <p className="mt-2 text-[15px] font-bold text-navy">No comments yet</p>
                            <p className="text-sm text-muted">Be the first to say something.</p>
                        </div>
                    )}
                </div>

                <div className="relative z-[1] border-t border-line bg-white px-3 py-2.5 pb-[calc(0.625rem+var(--viewport-bottom-inset,0px))]">
                    <CommentForm
                        postId={activeTarget.id}
                        post={postDetails?.content}
                        placeholder={isPostingComment ? 'Posting…' : 'Write a comment'}
                    />
                </div>
                </div>
            </section>
        </div>
    );
}
