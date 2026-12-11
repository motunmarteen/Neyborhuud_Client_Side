import React, { useState } from 'react';
import { Comment } from '@/types/api';
import { formatTimeAgo } from '@/utils/timeAgo';
import { useAuth } from '@/hooks/useAuth';
import { useCommentMutations } from '@/hooks/useComments';
import { CommentForm } from './CommentForm';
import Link from 'next/link';
import Image from 'next/image';
import { Bell, MapPin, ShieldCheck, CheckCircle2, XCircle } from 'lucide-react';
import { PostCardVerificationBadge } from './PostCardVerificationBadge';
import { CommentLikeButton } from './CommentLikeButton';
import { personName } from '@/lib/personName';


interface CommentItemProps {
    comment: Comment;
    postId: string;
    isReply?: boolean;
}

export const CommentItem: React.FC<CommentItemProps> = ({ comment, postId, isReply }) => {
    const { user } = useAuth();
    const { deleteComment, likeComment, unlikeComment } = useCommentMutations(postId);
    const [isReplying, setIsReplying] = useState(false);
    const [showReplies, setShowReplies] = useState(false);

    const author = typeof comment.userId === 'object' ? comment.userId : null;
    const authorId = author?.id || author?._id || (typeof comment.userId === 'string' ? comment.userId : '');
    const username = author?.username || 'user';
    const avatarUrl = author?.avatarUrl || null;
    const displayName = personName(author) || username;

    const isAuthor = user?.id === authorId;
    const replyCount = comment.replies?.length || 0;

    const pending = comment.id.startsWith('temp-');

    const handleDelete = () => {
        if (window.confirm('Are you sure you want to delete this comment?')) {
            deleteComment(comment.id);
        }
    };

    // Detect status-update comments (emergency quick actions)
    let isStatusUpdate = false;
    let statusType = '';
    let cleanBody = comment.body;

    const statusMatch = comment.body.match(/^\[STATUS:(AWARE|NEARBY|SAFE|CONFIRM|DISPUTE)\]/);
    if (statusMatch) {
        isStatusUpdate = true;
        statusType = statusMatch[1];
        cleanBody = comment.body.replace(statusMatch[0], '').trim();
    } else {
        const legacyMap: Record<string, string> = {
            '🔔 I am aware of this situation.': 'AWARE',
            '📍 I am nearby and monitoring.': 'NEARBY',
            '🛡️ I have marked myself as safe.': 'SAFE',
            '✅ I can confirm this alert is accurate.': 'CONFIRM',
            '❌ I am disputing this alert. Please verify.': 'DISPUTE',
        };
        if (legacyMap[comment.body]) {
            isStatusUpdate = true;
            statusType = legacyMap[comment.body];
            cleanBody = '';
        }
    }

    const statusMeta = (() => {
        switch (statusType) {
            case 'AWARE': return { Icon: Bell, label: 'Aware of situation', colors: 'bg-brand-blue/10 text-brand-blue border-brand-blue/20' };
            case 'NEARBY': return { Icon: MapPin, label: 'Nearby and monitoring', colors: 'bg-brand-red/10 text-brand-red border-brand-red/20' };
            case 'SAFE': return { Icon: ShieldCheck, label: 'Marked as safe', colors: 'bg-brand-green/10 text-brand-green border-brand-green/20' };
            case 'CONFIRM': return { Icon: CheckCircle2, label: 'Confirmed alert', colors: 'bg-primary/10 text-primary border-primary/20' };
            case 'DISPUTE': return { Icon: XCircle, label: 'Disputed alert', colors: 'bg-brand-red/10 text-brand-red border-brand-red/20' };
            default: return null;
        }
    })();

    const isSticker = comment.sticker === true && (comment.mediaUrls?.length ?? 0) > 0;
    const hasBubbleContent = !isSticker && (!isStatusUpdate || !!cleanBody);

    return (
        <div className={`flex gap-2.5 ${isReply ? 'mt-2.5' : 'py-2'}`}>
            {/* Avatar (smaller for replies — IG style) */}
            <Link
                href={`/profile/${username}`}
                className="flex-shrink-0"
            >
                <div className={`relative grid ${isReply ? 'h-8 w-8 text-[13px]' : 'h-10 w-10 text-[15px]'} place-items-center overflow-hidden rounded-full bg-green-soft font-heading font-extrabold text-brand-green-dark`}>
                    <span aria-hidden>{displayName.charAt(0).toUpperCase()}</span>
                    {avatarUrl ? (
                        <Image
                            src={avatarUrl}
                            alt=""
                            fill
                            sizes={isReply ? '32px' : '40px'}
                            className="object-cover"
                            onError={(e) => {
                                e.currentTarget.style.display = 'none';
                            }}
                        />
                    ) : null}
                </div>
            </Link>

            {/* Content */}
            <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2">
                    {/* Bubble (Facebook style) */}
                    <div className="min-w-0 flex-1">
                        {isStatusUpdate && statusMeta && (
                            <div className={`mb-1 inline-flex w-fit items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${statusMeta.colors}`}>
                                <statusMeta.Icon size={14} />
                                {statusMeta.label}
                            </div>
                        )}

                        {hasBubbleContent && (
                            <div className="inline-block max-w-full rounded-[18px] bg-background px-3.5 py-2">
                                <p className="flex min-w-0 items-center gap-1 text-[14px] leading-5">
                                    <Link href={`/profile/${username}`} className="min-w-0 truncate font-extrabold text-navy hover:underline">
                                        {displayName}
                                    </Link>
                                    <span className="shrink-0"><PostCardVerificationBadge author={author} /></span>
                                    <span className="min-w-0 truncate text-[13px] text-muted">@{username}</span>
                                </p>
                                <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.45] text-navy">
                                    {isStatusUpdate ? cleanBody : comment.body}
                                </p>
                            </div>
                        )}

                        {/* Media Grid — fills the comment content width (feed-style) */}
                        {isSticker ? (
                            <div className="mt-0.5">
                                <Link href={`/profile/${username}`} className="text-[13px] font-extrabold text-navy hover:underline">
                                    {displayName}
                                </Link>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={comment.mediaUrls![0]} alt={`Sticker: ${comment.body}`} className="mt-1 h-32 w-32 object-contain" loading="lazy" />
                            </div>
                        ) : null}
                        {!isSticker && comment.mediaUrls && comment.mediaUrls.length > 0 && (
                            <div className="mt-2 grid w-full grid-cols-2 gap-0.5 overflow-hidden rounded-xl">
                                {comment.mediaUrls.map((url, idx) => (
                                    <div key={idx} className={`${comment.mediaUrls?.length === 1 ? 'col-span-2' : ''} relative aspect-square`}>
                                        <Image
                                            src={url}
                                            alt="Comment media"
                                            fill
                                            sizes="50vw"
                                            className="cursor-zoom-in object-cover transition-all hover:brightness-90"
                                            onError={(e) => {
                                                e.currentTarget.src = 'https://placehold.co/400x400?text=Image+Unavailable';
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Time · Reply · Delete. The like is the one heart on the right. */}
                        <div className="mt-1 flex items-center gap-4 pl-1 text-[12px] text-muted">
                            <span>
                                {formatTimeAgo(comment.createdAt)}
                            </span>
                            <button
                                type="button"
                                onClick={() => setIsReplying(!isReplying)}
                                className={`font-bold transition-colors ${isReplying ? 'text-brand-green-dark' : 'hover:text-navy'}`}
                            >
                                Reply
                            </button>
                            {isAuthor && (
                                <button
                                    type="button"
                                    onClick={handleDelete}
                                    className="font-bold transition-colors hover:text-brand-red"
                                    title="Delete comment"
                                >
                                    Delete
                                </button>
                            )}
                        </div>
                    </div>

                    {/* The one like control: the same heart and red as the post card. */}
                    <CommentLikeButton
                        liked={!!comment.isLiked}
                        count={Number(comment.likes) || 0}
                        disabled={pending}
                        send={(next) => (next ? likeComment(comment.id) : unlikeComment(comment.id))}
                    />
                </div>

                {/* Inline Reply Form */}
                {isReplying && (
                    <div className="mt-3 animate-in slide-in-from-top-2 duration-200">
                        <CommentForm
                            postId={postId}
                            parentId={comment.id}
                            onSuccess={() => setIsReplying(false)}
                            placeholder={`Replying to @${username}...`}
                            autoFocus
                        />
                    </div>
                )}

                {/* Replies — collapsed behind a toggle (hybrid) */}
                {replyCount > 0 && (
                    <div className="mt-1.5">
                        <button
                            type="button"
                            onClick={() => setShowReplies(!showReplies)}
                            className="flex items-center gap-2 pl-1 text-[12px] font-bold text-muted transition-colors hover:text-navy"
                        >
                            <span className="h-px w-5 bg-line" aria-hidden />
                            {showReplies
                                ? 'Hide replies'
                                : `View ${replyCount} ${replyCount === 1 ? 'reply' : 'replies'}`}
                        </button>

                        {showReplies && (
                            <div className="mt-1 space-y-1 animate-in fade-in slide-in-from-top-1 duration-200">
                                {comment.replies!.map((reply) => (
                                    <CommentItem
                                        key={reply.id}
                                        comment={reply}
                                        postId={postId}
                                        isReply
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
