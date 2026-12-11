"use client";

/**
 * Marketplace product comments sheet — same doodle + wash + ambient as feed comments.
 */

import { useEffect } from "react";
import { BottomSheetDragHandle } from "@/components/ui/BottomSheetDragHandle";
import { useBottomSheetDrag } from "@/hooks/useBottomSheetDrag";
import { useBottomSheetMount } from "@/hooks/useBottomSheetMount";
import { ProductComments } from "@/components/marketplace/ProductComments";

type MarketplaceCommentsSheetProps = {
  open: boolean;
  onClose: () => void;
  productId: string | null;
  commentsCount?: number;
  currentUserId?: string;
};

export function MarketplaceCommentsSheet({
  open,
  onClose,
  productId,
  commentsCount = 0,
  currentUserId,
}: MarketplaceCommentsSheetProps) {
  const { mounted, visible } = useBottomSheetMount({ open, onClose });
  const { handleProps, getPanelStyle, reset } = useBottomSheetDrag({ onDismiss: onClose });

  useEffect(() => {
    if (open) reset();
  }, [open, reset]);

  if (!mounted || !productId) return null;

  return (
    <div className="fixed inset-0 z-[75] flex items-end justify-center">
      <button
        type="button"
        className={`absolute inset-0 bg-[rgba(29,36,51,0.38)] transition-opacity duration-200 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
        aria-label="Close comments"
      />

      <section
        className="relative flex max-h-[86vh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white text-navy shadow-[0_-12px_40px_rgba(29,36,51,0.18)] md:max-w-[560px]"
        style={getPanelStyle(visible, 520)}
        role="dialog"
        aria-modal="true"
        aria-label="Product comments"
      >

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
              <span className="material-symbols-outlined text-[18px]" aria-hidden>close</span>
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2">
            <ProductComments productId={productId} currentUserId={currentUserId} embedded />
          </div>
        </div>
      </section>
    </div>
  );
}
