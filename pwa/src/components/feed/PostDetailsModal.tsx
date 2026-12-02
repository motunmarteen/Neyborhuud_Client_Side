'use client';

import { useCardActions } from '@/hooks/useCardActions';
import { ReportModal } from './ReportModal';
import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  AlertCircle,
  Globe,
  Users,
  Info,
  Edit3,
  CheckCircle2,
  HelpCircle,
  XCircle,
  CheckSquare,
  Pin,
  History,
  MessageSquare,
  X,
  ArrowLeftRight,
  ArrowRight,
} from 'lucide-react';
import { usePost } from '@/hooks/usePosts';
import { CommentItem } from './CommentItem';
import { CommentForm } from './CommentForm';
import ShareModal, { alertShareStatus } from './ShareModal';
import { PostAuthor } from '@/types/api';
import MapPinAvatar from '@/components/ui/MapPinAvatar';
import { contentService } from '@/services/content.service';
import { fyiService } from '@/services/fyi.service';
import { formatTimeAgo } from '@/utils/timeAgo';
import { toast } from 'sonner';
import { XPostCard } from '@/components/feed/XPostCard';
import { usePostMutations } from '@/hooks/usePosts';

interface PostDetailsModalProps {
    postId: string | null;
    isOpen: boolean;
    onClose: () => void;
}

export const PostDetailsModal: React.FC<PostDetailsModalProps> = ({ postId, isOpen, onClose }) => {
    const { data: details, isLoading, isError, error } = usePost(postId);
    const modalRef = useRef<HTMLDivElement>(null);
    const queryClient = useQueryClient();
    const cardActions = useCardActions();
    const [reportingId, setReportingId] = useState<string | null>(null);
    const [showShare, setShowShare] = useState(false);
    const [showEditHistory, setShowEditHistory] = useState(false);
    const [editHistory, setEditHistory] = useState<Array<{ _id: string; title?: string; body: string; editReason?: string; versionNumber: number; createdAt: string }>>([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [statusUpdating, setStatusUpdating] = useState(false);
    const [rsvpLoading, setRsvpLoading] = useState(false);
    const [receiptLoading, setReceiptLoading] = useState(false);
    const [pinLoading, setPinLoading] = useState(false);
    const [showStatusHistory, setShowStatusHistory] = useState(false);
    const [statusHistory, setStatusHistory] = useState<Array<{ previousStatus: string; newStatus: string; changedBy: any; changedAt: string }>>([]);
    const [statusHistoryLoading, setStatusHistoryLoading] = useState(false);

    const currentUserId = typeof window !== 'undefined' ? localStorage.getItem('neyborhuud_user_id') : null;

    // Close on escape key
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    // Prevent scrolling on body when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    const handleViewEditHistory = async () => {
        if (!postId) return;
        setHistoryLoading(true);
        setShowEditHistory(true);
        try {
            const res = await contentService.getEditHistory(postId);
            const data = res.data as any;
            const history = Array.isArray(data) ? data : (data?.history || []);
            setEditHistory(history);
        } catch {
            setEditHistory([]);
        } finally {
            setHistoryLoading(false);
        }
    };

    if (!isOpen) return null;

    const handleBackdropClick = (e: React.MouseEvent) => {
        if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
            onClose();
        }
    };



    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 transition-all duration-300 animate-in fade-in"
            onClick={handleBackdropClick}
        >
            <div
                ref={modalRef}
                className="bg-background w-full max-w-2xl h-full sm:h-[90vh] sm:rounded-2xl overflow-hidden flex flex-col transition-all duration-300 animate-in slide-in-from-bottom-4 shadow-2xl"
            >
                {/* Header: the same rounded top bar as every screen, below the notch (owner review 2026-12-02). */}
                <div className="sticky top-0 z-10 px-3 pb-2 pt-[calc(var(--safe-top)+0.5rem)]">
                    <div className="flex h-[52px] items-center gap-1 rounded-full bg-white/[0.97] pl-1.5 pr-4 shadow-[0_6px_18px_rgba(29,36,51,0.16)]">
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Back"
                            className="grid h-10 w-10 place-items-center rounded-full text-navy hover:bg-background"
                        >
                            <ArrowLeft size={20} aria-hidden />
                        </button>
                        <h2 className="font-heading text-base font-extrabold text-navy">Post</h2>
                    </div>
                </div>

                {/* Modal Content */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-20 px-4">
                            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
                            <p className="animate-pulse font-medium" style={{ color: 'var(--neu-text-muted)' }}>Loading conversation...</p>
                        </div>
                    ) : isError || !details ? (
                        <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
                            <div className="w-16 h-16 neu-socket rounded-full flex items-center justify-center mb-4">
                                <AlertCircle className="w-8 h-8 text-brand-red" />
                            </div>
                            <h3 className="text-lg font-bold mb-1" style={{ color: 'var(--neu-text)' }}>Failed to load post</h3>
                            <p className="text-sm max-w-xs" style={{ color: 'var(--neu-text-muted)' }}>
                                {error instanceof Error ? error.message : "Something went wrong while fetching the post details."}
                            </p>
                            <button
                                onClick={onClose}
                                className="mt-6 px-6 py-2 mod-chip rounded-2xl font-bold text-primary transition-all active:scale-95"
                            >
                                Back to Feed
                            </button>
                        </div>
                    ) : (
                        <div>
                            {/* Main Post Section */}
                            <div className="px-3 pb-0">
                                <div className="pointer-events-auto">
                                    <XPostCard
                                        post={details.content}
                                        currentUserId={currentUserId || undefined}
                                        onLike={() => cardActions.like(details.content)}
                                        onComment={() => {
                                            const commentInput = document.querySelector('textarea[placeholder="Write a comment"]') as HTMLTextAreaElement;
                                            if (commentInput) commentInput.focus();
                                        }}
                                        onShare={() => setShowShare(true)}
                                        onSave={(next) => cardActions.save(details.content, next)}
                                        onHelpful={() => cardActions.helpful(details.content)}
                                        onDelete={async (id) => {
                                            if (!window.confirm('Delete this post? This cannot be undone.')) return;
                                            try {
                                                await contentService.deletePost(id);
                                                toast.success('Post deleted');
                                                void queryClient.invalidateQueries({ queryKey: ['locationFeed'] });
                                                onClose();
                                            } catch {
                                                toast.error('The post was not deleted. Try again.');
                                            }
                                        }}
                                        onReport={(id) => setReportingId(id)}
                                        onEmergencyAction={(a) => cardActions.emergency(details.content, a)}
                                    />
                                </div>
                                <div className="px-4">

                                {/* Cultural Context */}
                                {details.content.culturalContext && details.content.culturalContext.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 mb-3">
                                        {details.content.culturalContext.map((ctx: string, i: number) => (
                                            <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-brand-blue/10 text-brand-blue">
                                                <Globe size={12} />
                                                {ctx}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                {/* Target Audience */}
                                {details.content.targetAudience && (details.content.targetAudience.ageRange || details.content.targetAudience.gender || (details.content.targetAudience.interests && details.content.targetAudience.interests.length > 0)) && (
                                    <div className="flex flex-wrap items-center gap-1.5 mb-3">
                                        <Users size={14} style={{ color: 'var(--neu-text-muted)' }} />
                                        <span className="text-[11px] font-bold" style={{ color: 'var(--neu-text-muted)' }}>Audience:</span>
                                        {details.content.targetAudience.ageRange && (details.content.targetAudience.ageRange.min || details.content.targetAudience.ageRange.max) && (
                                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-brand-green-dark/10 text-brand-green-dark font-medium">
                                                {details.content.targetAudience.ageRange.min || '?'}-{details.content.targetAudience.ageRange.max || '?'} yrs
                                            </span>
                                        )}
                                        {details.content.targetAudience.gender && details.content.targetAudience.gender !== 'all' && (
                                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-brand-green-dark/10 text-brand-green-dark font-medium capitalize">
                                                {details.content.targetAudience.gender}
                                            </span>
                                        )}
                                        {details.content.targetAudience.interests && details.content.targetAudience.interests.map((interest: string, i: number) => (
                                            <span key={i} className="text-[11px] px-2 py-0.5 rounded-full bg-brand-green-dark/10 text-brand-green-dark font-medium">
                                                {interest}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                {/* FYI Status */}
                                {details.content.fyiStatus && details.content.fyiStatus !== 'active' && (
                                    <div className="mb-3">
                                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                                            details.content.fyiStatus === 'found' || details.content.fyiStatus === 'resolved' ? 'bg-primary/15 text-primary' : 'bg-brand-surface/15 text-[var(--neu-text-muted)]'
                                        }`}>
                                            <Info size={14} />
                                            Status: {details.content.fyiStatus.charAt(0).toUpperCase() + details.content.fyiStatus.slice(1)}
                                        </span>
                                    </div>
                                )}

                                {/* FYI Status Update (owner only) */}
                                {details.content.contentType === 'fyi' && currentUserId && details.content.author?.id === currentUserId && (
                                    <div className="mb-3 p-3 rounded-xl bg-brand-blue/5 border border-brand-blue/10">
                                        <label className="flex items-center gap-1.5 mb-2">
                                            <Edit3 size={16} className="text-brand-blue" />
                                            <span className="text-xs font-bold text-brand-blue">Update Status</span>
                                        </label>
                                        <select
                                            className="w-full text-sm rounded-lg px-3 py-2 border border-white/10 bg-black/20 focus:outline-none focus:ring-2 focus:ring-brand-blue/40"
                                            style={{ color: 'var(--neu-text)' }}
                                            value={details.content.fyiStatus || 'active'}
                                            disabled={statusUpdating}
                                            onChange={async (e) => {
                                                const newStatus = e.target.value;
                                                setStatusUpdating(true);
                                                try {
                                                    await fyiService.updateStatus(details.content.id, newStatus);
                                                    queryClient.invalidateQueries({ queryKey: ['post', postId] });
                                                    queryClient.invalidateQueries({ queryKey: ['posts'] });
                                                } catch (err) {
                                                    toast.error('Failed to update status. Please try again.');
                                                } finally {
                                                    setStatusUpdating(false);
                                                }
                                            }}
                                        >
                                            {(details.content.fyiSubtype === 'lost_found'
                                                ? ['active', 'found', 'returned', 'closed']
                                                : details.content.fyiSubtype === 'safety_notice'
                                                ? ['active', 'resolved', 'expired', 'closed']
                                                : details.content.fyiSubtype === 'community_announcement'
                                                ? ['active', 'expired', 'closed']
                                                : details.content.fyiSubtype === 'local_news'
                                                ? ['active', 'outdated', 'closed']
                                                : details.content.fyiSubtype === 'alert'
                                                ? ['active', 'resolved', 'expired', 'closed']
                                                : ['active', 'closed']
                                            ).map((s) => (
                                                <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                                            ))}
                                        </select>
                                        {statusUpdating && (
                                            <p className="text-xs mt-1.5 text-brand-blue animate-pulse">Updating status…</p>
                                        )}
                                    </div>
                                )}

                                {/* Endorsements */}
                                {details.content.endorsements && details.content.endorsements.length > 0 && (
                                    <div className="mb-3 p-3 rounded-xl bg-primary/5 border border-emerald-500/10">
                                        <div className="flex items-center gap-1.5 mb-2">
                                            <CheckCircle2 size={16} className="text-primary" />
                                            <span className="text-xs font-bold text-primary">Authority Endorsed</span>
                                        </div>
                                        {details.content.endorsements.map((e: any, i: number) => (
                                            <div key={i} className="text-xs mb-1" style={{ color: 'var(--neu-text-muted)' }}>
                                                <span className="font-medium" style={{ color: 'var(--neu-text)' }}>{e.authorityTitle}</span>
                                                {e.note && <span> - {e.note}</span>}
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Request Endorsement (visible on FYI posts) */}
                                {details.content.contentType === 'fyi' && (
                                    <div className="mb-3">
                                        <button
                                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-primary/10 text-primary border border-emerald-500/20 hover:bg-primary/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                            onClick={async () => {
                                                try {
                                                    await fyiService.endorseBulletin(
                                                        details.content.id,
                                                        'Endorsed by community member',
                                                        'Community Member'
                                                    );
                                                    queryClient.invalidateQueries({ queryKey: ['post', postId] });
                                                    queryClient.invalidateQueries({ queryKey: ['posts'] });
                                                    toast.success('Endorsement submitted successfully!');
                                                } catch {
                                                    toast.error('Failed to submit endorsement. Please try again.');
                                                }
                                            }}
                                        >
                                            <CheckCircle2 size={16} />
                                            Request Endorsement
                                        </button>
                                    </div>
                                )}

                                {/* FYI Action Buttons: RSVP, Receipt, Pin/Unpin */}
                                {details.content.contentType === 'fyi' && (
                                    <div className="mb-3 flex flex-wrap gap-2">
                                        {/* RSVP — for community announcements/events */}
                                        {(details.content.fyiSubtype === 'community_announcement' || details.content.fyiSubtype === 'local_news') && (
                                            <div className="flex gap-1.5">
                                                {(['going', 'maybe', 'declined'] as const).map((rsvpStatus) => (
                                                    <button
                                                        key={rsvpStatus}
                                                        disabled={rsvpLoading}
                                                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors disabled:opacity-50 ${
                                                            rsvpStatus === 'going' ? 'bg-primary/10 text-primary border-primary/20 hover:bg-primary/20' :
                                                            rsvpStatus === 'maybe' ? 'bg-primary/10 text-brand-green-dark border-yellow-500/20 hover:bg-primary/20' :
                                                            'bg-brand-red/10 text-brand-red border-brand-red/20 hover:bg-brand-red/20'
                                                        }`}
                                                        onClick={async () => {
                                                            setRsvpLoading(true);
                                                            try {
                                                                await fyiService.rsvpToBulletin(details.content.id, rsvpStatus);
                                                                queryClient.invalidateQueries({ queryKey: ['post', postId] });
                                                            } catch {
                                                                toast.error('Failed to RSVP. Please try again.');
                                                            } finally {
                                                                setRsvpLoading(false);
                                                            }
                                                        }}
                                                    >
                                                        {rsvpStatus === 'going' ? <CheckCircle2 size={14} /> : rsvpStatus === 'maybe' ? <HelpCircle size={14} /> : <XCircle size={14} />}
                                                        {rsvpStatus.charAt(0).toUpperCase() + rsvpStatus.slice(1)}
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        {/* Receipt Confirmation — for safety notices */}
                                        {details.content.fyiSubtype === 'safety_notice' && (
                                            <button
                                                disabled={receiptLoading}
                                                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-brand-blue/10 text-brand-blue border border-brand-blue/20 hover:bg-brand-blue/20 transition-colors disabled:opacity-50"
                                                onClick={async () => {
                                                    setReceiptLoading(true);
                                                    try {
                                                        await fyiService.confirmReceipt(details.content.id);
                                                        queryClient.invalidateQueries({ queryKey: ['post', postId] });
                                                        toast.success('Receipt confirmed. Stay safe!');
                                                    } catch {
                                                        toast.error('Failed to confirm receipt.');
                                                    } finally {
                                                        setReceiptLoading(false);
                                                    }
                                                }}
                                            >
                                                <CheckSquare size={14} />
                                                {receiptLoading ? 'Confirming…' : 'I Acknowledge This'}
                                            </button>
                                        )}

                                        {/* Pin/Unpin — for author or admin */}
                                        {currentUserId && details.content.author?.id === currentUserId && (
                                            <button
                                                disabled={pinLoading}
                                                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold border transition-colors disabled:opacity-50 ${
                                                    details.content.isPinned
                                                        ? 'bg-primary/10 text-primary border-amber-500/20 hover:bg-primary/20'
                                                        : 'bg-brand-surface/10 text-[var(--neu-text-muted)] border-black/[0.08]/20 hover:bg-brand-surface/20'
                                                }`}
                                                onClick={async () => {
                                                    setPinLoading(true);
                                                    try {
                                                        if (details.content.isPinned || details.content.metadata?.isPinned) {
                                                            await fyiService.unpinBulletin(details.content.id);
                                                        } else {
                                                            await fyiService.pinBulletin(details.content.id);
                                                        }
                                                        queryClient.invalidateQueries({ queryKey: ['post', postId] });
                                                        queryClient.invalidateQueries({ queryKey: ['posts'] });
                                                    } catch {
                                                        toast.error('Failed to update pin status.');
                                                    } finally {
                                                        setPinLoading(false);
                                                    }
                                                }}
                                            >
                                                <Pin size={14} />
                                                {pinLoading ? 'Updating…' : (details.content.isPinned || details.content.metadata?.isPinned ? 'Unpin' : 'Pin to Feed')}
                                            </button>
                                        )}

                                        {/* View Status History */}
                                        {details.content.contentType === 'fyi' && (
                                            <button
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-brand-surface/10 text-[var(--neu-text-muted)] border border-black/[0.08]/20 hover:bg-brand-surface/20 transition-colors"
                                                onClick={async () => {
                                                    setShowStatusHistory(true);
                                                    setStatusHistoryLoading(true);
                                                    try {
                                                        const res = await fyiService.getStatusHistory(details.content.id);
                                                        const data = (res as any)?.data ?? res;
                                                        setStatusHistory(data?.history || data?.data?.history || []);
                                                    } catch {
                                                        setStatusHistory([]);
                                                    } finally {
                                                        setStatusHistoryLoading(false);
                                                    }
                                                }}
                                            >
                                                <History size={14} />
                                                Status History
                                            </button>
                                        )}
                                    </div>
                                )}



                                </div>
                            </div>

                            {/* Comments: one white card with a title, the replies, then your reply box (owner review 2026-12-02). */}
                            <section className="mx-3 mb-24 mt-3 rounded-[22px] bg-white p-4 shadow-[0_2px_10px_rgba(29,36,51,0.06)]" aria-labelledby="post-comments-h">
                                <h3 id="post-comments-h" className="font-heading text-[15px] font-extrabold text-navy">
                                    Comments{details.comments?.length ? <span className="ml-1 font-bold text-muted">({details.comments.length})</span> : null}
                                </h3>
                                {details.comments && details.comments.length > 0 ? (
                                    <div className="mt-2 space-y-1">
                                        {postId && details.comments.map((comment) => (
                                            <CommentItem
                                                key={comment.id}
                                                comment={comment}
                                                postId={postId}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="py-6 text-center">
                                        <MessageSquare className="mx-auto mb-2 block h-7 w-7 text-brand-green-dark opacity-60" aria-hidden />
                                        <p className="text-sm text-muted">No comments yet. Be the first to reply.</p>
                                    </div>
                                )}
                                <div className="mt-3 border-t border-line pt-3">
                                    {postId && <CommentForm postId={postId} post={details?.content} placeholder="Write a comment" />}
                                </div>
                            </section>
                        </div>
                    )}
                </div>
            </div>

            {/* Edit History Modal */}
            {showEditHistory && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setShowEditHistory(false)}>
                    <div className="neu-modal rounded-2xl w-full max-w-md max-h-[80vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between px-4 py-3 neu-base" style={{ boxShadow: '0 2px 8px var(--neu-shadow-dark)' }}>
                            <h3 className="font-bold text-base" style={{ color: 'var(--neu-text)' }}>Edit History</h3>
                            <button onClick={() => setShowEditHistory(false)} className="btn-ghost w-8 h-8 flex items-center justify-center rounded-xl">
                                <X size={18} style={{ color: 'var(--neu-text-muted)' }} />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
                            {historyLoading ? (
                                <div className="flex items-center justify-center py-8">
                                    <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
                                </div>
                            ) : editHistory.length === 0 ? (
                                <p className="text-center py-8 text-sm" style={{ color: 'var(--neu-text-muted)' }}>No edit history found</p>
                            ) : (
                                editHistory.map((version, idx) => (
                                    <div key={version._id || idx} className="neu-card-sm rounded-xl p-3 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                                                v{version.versionNumber}
                                            </span>
                                            <span className="text-[11px]" style={{ color: 'var(--neu-text-muted)' }}>
                                                {new Date(version.createdAt).toLocaleString()}
                                            </span>
                                        </div>
                                        {version.title && (
                                            <p className="text-sm font-bold" style={{ color: 'var(--neu-text)' }}>{version.title}</p>
                                        )}
                                        <p className="text-sm whitespace-pre-wrap" style={{ color: 'var(--neu-text-secondary, var(--neu-text))' }}>
                                            {version.body}
                                        </p>
                                        {version.editReason && (
                                            <p className="text-xs italic" style={{ color: 'var(--neu-text-muted)' }}>
                                                Reason: {version.editReason}
                                            </p>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Status History Modal */}
            {showStatusHistory && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setShowStatusHistory(false)}>
                    <div className="neu-modal rounded-2xl w-full max-w-md max-h-[80vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between px-4 py-3 neu-base" style={{ boxShadow: '0 2px 8px var(--neu-shadow-dark)' }}>
                            <h3 className="font-bold text-base" style={{ color: 'var(--neu-text)' }}>Status History</h3>
                            <button onClick={() => setShowStatusHistory(false)} className="btn-ghost w-8 h-8 flex items-center justify-center rounded-xl">
                                <X size={18} style={{ color: 'var(--neu-text-muted)' }} />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
                            {statusHistoryLoading ? (
                                <div className="flex items-center justify-center py-8">
                                    <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
                                </div>
                            ) : statusHistory.length === 0 ? (
                                <p className="text-center py-8 text-sm" style={{ color: 'var(--neu-text-muted)' }}>No status changes recorded</p>
                            ) : (
                                statusHistory.map((entry, idx) => (
                                    <div key={idx} className="neu-card-sm rounded-xl p-3 flex items-center gap-3">
                                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-brand-blue/10 flex items-center justify-center">
                                            <ArrowLeftRight size={16} className="text-brand-blue" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-1.5 text-xs">
                                                <span className="px-1.5 py-0.5 rounded bg-brand-surface/15 font-medium" style={{ color: 'var(--neu-text-muted)' }}>
                                                    {entry.previousStatus}
                                                </span>
                                                <ArrowRight size={12} style={{ color: 'var(--neu-text-muted)' }} />
                                                <span className="px-1.5 py-0.5 rounded bg-primary/15 text-primary font-medium">
                                                    {entry.newStatus}
                                                </span>
                                            </div>
                                            <div className="text-[11px] mt-1" style={{ color: 'var(--neu-text-muted)' }}>
                                                by {entry.changedBy?.name || entry.changedBy?.firstName || 'Unknown'} &middot; {new Date(entry.changedAt).toLocaleString()}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Share Modal */}
            {showShare && postId && (
                <ShareModal
                    postId={postId}
                    postContent={details?.content?.content ?? details?.content?.body ?? ''}
                    onClose={() => setShowShare(false)}
                    alert={details?.content ? alertShareStatus(details.content) : undefined}
                />
            )}
        </div>
    );
};
