'use client';

import { useEffect } from 'react';
import { ErrorState } from '@/components/ui/ErrorState';
import { isChunkError, reloadOnceForChunkError } from '@/lib/chunkRecovery';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorPageProps) {
  const chunk = isChunkError(error);
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') {
      console.error('[GlobalError]', error.digest ?? error.message);
    }
    // A piece of the app failed to download: a fresh load usually fixes it at once.
    if (chunk) reloadOnceForChunkError();
  }, [error, chunk]);

  return (
    <ErrorState
      fullPage
      // reset() would reuse the failed download; a real reload fetches it again.
      onRetry={chunk ? () => window.location.reload() : reset}
      digest={error.digest}
      homeHref="/huud"
      homeLabel="Go to my Huud"
    />
  );
}
