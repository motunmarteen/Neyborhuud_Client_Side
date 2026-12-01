import { NextRequest, NextResponse } from 'next/server';

/**
 * The saved "Notes" shortcut for the Panic PIN's secret screen (owner 2026-12-01). It starts with the
 * person's key in its address, so the screen works even though a home-screen app on iPhone is never
 * signed in. Plain name and notepad icon: nothing says safety.
 */
export const dynamic = 'force-dynamic';

export function GET(request: NextRequest) {
  const k = new URL(request.url).searchParams.get('k') ?? '';
  const start = /^[A-Za-z0-9_-]{30,64}$/.test(k) ? `/safety/panic-pin/enter?k=${k}` : '/safety/panic-pin/enter';
  return NextResponse.json(
    {
      name: 'Notes',
      short_name: 'Notes',
      id: '/safety/panic-pin/enter',
      start_url: start,
      scope: '/safety/panic-pin/enter',
      display: 'standalone',
      background_color: '#ffffff',
      theme_color: '#ffffff',
      icons: [
        { src: '/notes-icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/notes-icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'no-store' } },
  );
}
