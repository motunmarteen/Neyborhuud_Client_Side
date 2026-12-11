/**
 * ProductComments Component
 * Displays and manages comments for marketplace products
 */

import { useProductComments, useProductCommentMutations } from "@/hooks/useMarketplace";
import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { formatTimeAgo } from "@/utils/timeAgo";
import { Comment } from "@/types/api";
import { contentService } from "@/services/content.service";
import { CommentLikeButton } from "@/components/feed/CommentLikeButton";
import { personName } from '@/lib/personName';

interface ProductCommentsProps {
  productId: string;
  currentUserId?: string;
  /** Tighter layout for bottom sheets */
  embedded?: boolean;
}

export function ProductComments({ productId, currentUserId, embedded }: ProductCommentsProps) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useProductComments(productId);
  const { addComment } = useProductCommentMutations(productId);

  const [commentBody, setCommentBody] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const comments = data?.pages.flatMap((page) => ((page as any).data?.comments || (page as any).comments) || []) ?? [];
  const totalComments = ((data?.pages[0] as any)?.data?.pagination?.total || (data?.pages[0] as any)?.pagination?.total) ?? 0;

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim() || !currentUserId) return;

    await addComment.mutateAsync({
      body: commentBody.trim(),
      parentId: replyingTo ?? undefined,
    });

    setCommentBody("");
    setReplyingTo(null);
  };

  const handleReplyClick = (commentId: string, username: string) => {
    setReplyingTo(commentId);
    setCommentBody(`@${username} `);
    textareaRef.current?.focus();
  };

  const handleCancelReply = () => {
    setReplyingTo(null);
    setCommentBody("");
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [commentBody]);

  if (isLoading) {
    const skelBg = "bg-background";
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="flex gap-3">
              <div className={`h-10 w-10 rounded-full ${skelBg}`} />
              <div className="flex-1 space-y-2">
                <div className={`h-4 w-24 rounded ${skelBg}`} />
                <div className={`h-16 rounded ${skelBg}`} />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={embedded ? "space-y-4" : "space-y-6"}>
      {!embedded && (
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-[17px] font-extrabold text-navy">
            Comments{totalComments > 0 && <span className="ml-1 text-[15px] font-bold text-muted">({totalComments})</span>}
          </h3>
        </div>
      )}

      {/* Comment Form — unified pill design (marketplace framing) */}
      {currentUserId ? (
        <form onSubmit={handleSubmitComment} className="space-y-2">
          {replyingTo && (
            <div className="flex items-center justify-between rounded-xl bg-background px-3 py-2 text-[12px]">
              <span className="font-semibold text-muted ">Replying to comment</span>
              <button
                type="button"
                onClick={handleCancelReply}
                className="font-bold text-brand-red transition-colors hover:opacity-80"
              >
                Cancel
              </button>
            </div>
          )}
          <div className="flex items-end gap-2 rounded-[24px] border border-line bg-background px-2 py-1 transition-all focus-within:border-primary/40">
            <textarea
              ref={textareaRef}
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder="Ask about this item…"
              aria-label="Ask about this item"
              className="max-h-[120px] min-h-[36px] flex-1 resize-none border-none bg-transparent py-2 pl-2 text-[15px] text-navy placeholder:text-muted focus:outline-none focus:ring-0"
              rows={1}
              maxLength={1000}
            />
            <button
              type="submit"
              disabled={!commentBody.trim() || addComment.isPending}
              className="mb-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-primary transition-all hover:bg-primary/10 active:scale-90 disabled:opacity-45"
              aria-label={replyingTo ? "Send reply" : "Post comment"}
            >
              {addComment.isPending ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              ) : (
                <span className="material-symbols-outlined text-[20px] fill-1">send</span>
              )}
            </button>
          </div>
          <div className="flex items-center justify-between px-1 text-[11px] text-muted">
            <span>Be kind. Sellers and neybors read this.</span>
            <span className="tabular-nums">{commentBody.length}/1000</span>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl bg-background p-4 text-center text-[13px] text-muted">
          Sign in to ask about this item.
        </div>
      )}

      {/* Comments List */}
      {comments.length > 0 ? (
        <div className="divide-y divide-line ">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id || comment._id}
              comment={comment}
              onReply={handleReplyClick}
              currentUserId={currentUserId}
              embedded={!!embedded}
            />
          ))}
        </div>
      ) : (
        <div className="py-12 text-center text-muted">
          <span className="material-symbols-outlined text-3xl text-brand-green-dark opacity-60" aria-hidden>sell</span>
          <p className="mt-2 text-[15px] font-bold text-navy">No questions yet</p>
          <p className="text-sm text-muted">Be the first to ask about this item.</p>
        </div>
      )}

      {/* Load More */}
      {hasNextPage && (
        <button
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          className="w-full rounded-full bg-background py-3 text-sm font-bold text-navy transition-colors hover:bg-line disabled:opacity-50"
        >
          {isFetchingNextPage ? "Loading…" : "More comments"}
        </button>
      )}
    </div>
  );
}

interface CommentItemProps {
  comment: Comment;
  onReply: (commentId: string, username: string) => void;
  currentUserId?: string;
  embedded?: boolean;
}

function CommentItem({ comment, onReply, currentUserId }: CommentItemProps) {
  const user = comment.user || (comment as any).author || (typeof comment.userId === 'object' ? comment.userId : null);
  const username = user?.username || "Anonymous";
  const displayName = personName(user) || username;
  const avatar = user?.avatar || user?.avatarUrl;
  const commentId = comment.id || comment._id || "";
  const likesCount = comment.likesCount || comment.likes || 0;
  const isSeller = (comment as any).isSeller || (user as any)?.isSeller;

  return (
    <div className="flex gap-2.5 py-2">
      <div className="relative grid h-10 w-10 flex-shrink-0 place-items-center overflow-hidden rounded-full bg-green-soft font-heading text-[15px] font-extrabold text-brand-green-dark">
        <span aria-hidden>{displayName.charAt(0).toUpperCase()}</span>
        {avatar ? <Image src={avatar} alt="" fill sizes="40px" className="object-cover" /> : null}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="inline-block max-w-full rounded-[18px] bg-background px-3.5 py-2">
              <p className="flex min-w-0 items-center gap-1 text-[14px] leading-5">
                <span className="min-w-0 truncate font-extrabold text-navy">{displayName}</span>
                {isSeller && (
                  <span className="shrink-0 rounded-full bg-green-soft px-2 py-px text-[11px] font-bold text-brand-green-dark">Seller</span>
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
              {currentUserId && (
                <button type="button" onClick={() => onReply(commentId, username)} className="font-bold transition-colors hover:text-navy">
                  Reply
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
