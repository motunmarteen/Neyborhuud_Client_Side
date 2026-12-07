'use client';

/**
 * Last-resort screen when the app's outer frame itself fails (rare). Same rule as error.tsx:
 * a piece that failed to download is fetched again with one reload.
 */
import { useEffect } from 'react';
import { isChunkError, reloadOnceForChunkError } from '@/lib/chunkRecovery';

export default function RootError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    if (isChunkError(error)) reloadOnceForChunkError();
  }, [error]);
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0, background: '#F5F7FA', color: '#1D2433' }}>
        <div style={{ textAlign: 'center', padding: 24, maxWidth: 360 }}>
          <h1 style={{ fontSize: 20, margin: '0 0 8px' }}>The page did not load properly</h1>
          <p style={{ fontSize: 15, margin: '0 0 16px' }}>This is usually a weak network. Please try again.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{ minHeight: 44, padding: '0 24px', borderRadius: 999, border: 0, background: '#11A84E', color: '#fff', fontSize: 15, fontWeight: 700 }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
