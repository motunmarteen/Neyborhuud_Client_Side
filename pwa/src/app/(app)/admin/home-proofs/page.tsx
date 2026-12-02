'use client';

/**
 * Admin: utility bills waiting for a check (2026-12-02). Check the name matches the person, the area
 * matches theirs, and the bill is from the last 3 months. The photo is streamed privately (no link) and
 * deleted from storage as soon as you approve or reject.
 */

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '@/lib/error-handler';
import { nhToast } from '@/lib/toast';
import { formatTimeAgo } from '@/utils/timeAgo';
import { homeProofService, type PendingBill } from '@/services/homeProof.service';

export default function AdminHomeProofsPage() {
  const queue = useQuery({ queryKey: ['home-proof', 'review'], queryFn: async () => (await homeProofService.pending()).data?.bills ?? [] });

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 p-5">
      <div>
        <h1 className="text-xl font-black text-white">Home bills to check</h1>
        <p className="text-sm text-white/50">
          Approve only if the name matches, the area matches and the bill is from the last 3 months. The photo is deleted after you decide.
        </p>
      </div>
      {queue.isLoading ? (
        <div className="flex justify-center py-12">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
        </div>
      ) : queue.isError ? (
        <div className="flex flex-col items-center gap-3 py-12 text-white/60">
          <p>Could not load the bills.</p>
          <button type="button" onClick={() => void queue.refetch()} className="rounded-xl bg-white/10 px-4 py-2 text-sm font-bold text-white hover:bg-white/20">
            Try again
          </button>
        </div>
      ) : (queue.data ?? []).length === 0 ? (
        <p className="py-12 text-center text-white/40">Nothing waiting. All caught up.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {queue.data!.map((b) => (
            <BillCard key={b.userId} bill={b} />
          ))}
        </ul>
      )}
    </div>
  );
}

function BillCard({ bill }: { bill: PendingBill }) {
  const qc = useQueryClient();
  const [img, setImg] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);

  useEffect(() => {
    let url: string | null = null;
    homeProofService
      .image(bill.userId)
      .then((u) => {
        url = u;
        setImg(u);
      })
      .catch(() => setImgError(true));
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [bill.userId]);

  const act = async (approve: boolean) => {
    setBusy(approve ? 'approve' : 'reject');
    try {
      await homeProofService.review(bill.userId, approve, approve ? undefined : reason.trim() || undefined);
      nhToast.success(approve ? 'Approved. Their home is verified' : 'Not approved. They have been told why');
      await qc.invalidateQueries({ queryKey: ['home-proof', 'review'] });
    } catch (e) {
      nhToast.error('That did not work', getErrorMessage(e));
      setBusy(null);
    }
  };

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#13132a] p-4 sm:flex-row">
      <div className="flex min-h-[160px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/5 sm:w-64">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <a href={img} target="_blank" rel="noreferrer"><img src={img} alt={`Bill from ${bill.name}`} className="max-h-80 w-full object-contain" /></a>
        ) : imgError ? (
          <p className="p-3 text-center text-sm text-white/50">Could not open the photo.</p>
        ) : (
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-base font-bold text-white">{bill.name}{bill.username ? <span className="font-normal text-white/50"> @{bill.username}</span> : null}</p>
        <p className="text-sm text-white/70">Area: {bill.area || 'Not set'}</p>
        <p className="text-sm text-white/70">From: {bill.provider || 'Not given'} · sent {formatTimeAgo(bill.submittedAt)}</p>
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={200}
          placeholder="Reason if not approved, e.g. the name doesn't match"
          className="mt-1 h-10 rounded-xl bg-white/10 px-3 text-sm text-white placeholder:text-white/40"
        />
        <div className="mt-1 flex gap-2">
          <button type="button" disabled={!!busy} onClick={() => void act(true)} className="min-h-10 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-white disabled:opacity-50">
            {busy === 'approve' ? 'Approving…' : 'Approve'}
          </button>
          <button type="button" disabled={!!busy} onClick={() => void act(false)} className="min-h-10 rounded-xl bg-white/10 px-4 text-sm font-bold text-white disabled:opacity-50">
            {busy === 'reject' ? 'Saving…' : 'Not approved'}
          </button>
        </div>
      </div>
    </li>
  );
}
