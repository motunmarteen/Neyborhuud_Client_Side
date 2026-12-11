"use client";

/**
 * EventComments — unified comment design (Facebook bubble + Instagram heart),
 * adapted for community events. No safety-status pills, no anonymity:
 * events are public/social, so comments carry an optional "Organizer" badge instead.
 */

import { useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatTimeAgo } from "@/utils/timeAgo";
import { useEventComments, useEventCommentMutations } from "@/hooks/useEvents";
import type { Comment } from "@/types/api";
import { contentService } from "@/services/content.service";
import { CommentLikeButton } from "@/components/feed/CommentLikeButton";
import { personName } from '@/lib/personName';

interface EventCommentsProps {
  eventId: string;
  organizerId?: string;
  currentUserId?: string;
}

const QUICK_EMOJIS = ["🎉", "🙌", "🔥", "👏", "❤️", "😍", "📍", "🗓️"];

export function EventComments({ eventId, organizerId, currentUserId }: EventCommentsProps) {
  const { data, isLoading } = useEventComments(eventId);
  const { addComment, deleteComment } = useEventCommentMutations(eventId);

  const [body, setBody] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const comments: Comment[] = data?.comments ?? [];
  const total = data?.pagination?.total ?? comments.length;

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    addComment.mutate(
      { body: body.trim() },
      { onSuccess: () => setBody("") },
    );
  };

  const insertEmoji = (emoji: string) => {
    setBody((prev) => prev + emoji);
    textareaRef.current?.focus();
  };

  return (
    <div className="rounded-[22px] bg-white p-5 shadow-[0_2px_10px_rgba(29,36,51,0.06)]">
      <h2 className="font-heading text-[17px] font-extrabold text-navy">
        Comments{total > 0 && <span className="ml-1 text-[15px] font-bold text-muted tabular-nums">({total})</span>}
      </h2>

      {/* Composer — unified pill */}
      {currentUserId ? (
        <form onSubmit={handleSubmit} className="mt-3">
          <div className="mb-2 flex items-center gap-1 overflow-x-auto pb-0.5" style={{ scrollbarWidth: "none" }}>
            {QUICK_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => insertEmoji(emoji)}
                disabled={addComment.isPending}
                className="flex-shrink-0 rounded-full px-1.5 py-0.5 text-[16px] leading-none transition-transform hover:bg-background active:scale-90 disabled:opacity-50"
                aria-label={`Add ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>

          <div className="flex items-end gap-2 rounded-[24px] border border-line bg-background px-2 py-1 transition-all focus-within:border-primary/40">
            <textarea
              ref={textareaRef}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Ask a question or share excitement…"
              aria-label="Add a comment"
              rows={1}
              maxLength={2000}
              className="max-h-[120px] min-h-[36px] flex-1 resize-none border-none bg-transparent py-2 pl-2 text-[15px] text-navy placeholder:text-muted focus:outline-none focus:ring-0"
              onInput={(e) => {
                const t = e.target as HTMLTextAreaElement;
                t.style.height = "auto";
                t.style.height = `${Math.min(t.scrollHeight, 120)}px`;
              }}
              disabled={addComment.isPending}
            />
            <button
              type="submit"
              disabled={!body.trim() || addComment.isPending}
              className="mb-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-primary transition-all hover:bg-primary/10 active:scale-90 disabled:opacity-45"
              aria-label="Post comment"
            >
              {addComment.isPending ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              ) : (
                <span className="material-symbols-outlined text-[20px] fill-1">send</span>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-3 rounded-2xl bg-background p-4 text-center text-[13px] text-muted">
          Sign in to join the conversation.
        </div>
      )}

      {/* List */}
      <div className="mt-4">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : comments.length === 0 ? (
          <div className="py-10 text-center text-muted">
            <span className="material-symbols-outlined text-3xl text-brand-green-dark opacity-60" aria-hidden>celebration</span>
            <p className="mt-2 text-[15px] font-bold text-navy">No comments yet</p>
            <p className="text-sm text-muted">Be the first to say something.</p>
          </div>
        ) : (
          <div className="divide-y divide-line ">
            {comments.map((comment) => (
              <EventCommentItem
                key={comment.id || comment._id}
                comment={comment}
                organizerId={organizerId}
                currentUserId={currentUserId}
                onDelete={(id) => deleteComment.mutate(id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EventCommentItem({
  comment,
  organizerId,
  currentUserId,
  onDelete,
}: {
  comment: Comment;
  organizerId?: string;
  currentUserId?: string;
  onDelete: (id: string) => void;
}) {
  const author =
    (comment as any).author ||
    comment.user ||
    (typeof comment.userId === "object" ? comment.userId : null);
  const authorId = author?.id || author?._id || "";
  const username = author?.username || "user";
  const displayName = personName(author) || username;
  const avatar = author?.avatarUrl || author?.avatar || null;
  const commentId = comment.id || comment._id || "";
  const likesCount = comment.likesCount || comment.likes || 0;

  const isOrganizer = !!organizerId && authorId === organizerId;
  const isOwner = !!currentUserId && authorId === currentUserId;

  return (
    <div className="flex gap-2.5 py-2">
      <Link href={`/profile/${username}`} className="flex-shrink-0">
        <div className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-green-soft font-heading text-[15px] font-extrabold text-brand-green-dark">
          <span aria-hidden>{displayName.charAt(0).toUpperCase()}</span>
          {avatar ? <Image src={avatar} alt="" fill sizes="40px" className="object-cover" /> : null}
        </div>
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="inline-block max-w-full rounded-[18px] bg-background px-3.5 py-2">
              <p className="flex min-w-0 items-center gap-1 text-[14px] leading-5">
                <Link href={`/profile/${username}`} className="min-w-0 truncate font-extrabold text-navy hover:underline">
                  {displayName}
                </Link>
                {isOrganizer && (
                  <span className="shrink-0 rounded-full bg-green-soft px-2 py-px text-[11px] font-bold text-brand-green-dark">Organiser</span>
                )}
                <span className="min-w-0 truncate text-[13px] text-muted">@{username}</span>
              </p>
              <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.45] text-navy">{comment.body}</p>
            </div>

            {comment.mediaUrls && comment.mediaUrls.length > 0 && (
              <div className="mt-2 grid w-full grid-cols-2 gap-0.5 overflow-hidden rounded-xl">
                {comment.mediaUrls.map((url, idx) => (
                  <div key={idx} className={`${comment.mediaUrls?.length === 1 ? "col-span-2" : ""} relative aspect-square`}>
                    <Image src={url} alt={`Attachment ${idx + 1}`} fill sizes="50vw" className="object-cover" />
                  </div>
                ))}
              </div>
            )}

            <div className="mt-1 flex items-center gap-4 pl-1 text-[12px] text-muted">
              <span>{formatTimeAgo(comment.createdAt)}</span>
              {isOwner && (
                <button type="button" onClick={() => onDelete(commentId)} className="font-bold transition-colors hover:text-brand-red">
                  Delete
                </button>
              )}
            </div>
          </div>

          {commentId ? (
            <CommentLikeButton
              liked={!!comment.isLiked}
              count={Number(likesCount) || 0}
              disabled={!currentUserId}
              send={(next) => (next ? contentService.likeComment(commentId) : contentService.unlikeComment(commentId))}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
