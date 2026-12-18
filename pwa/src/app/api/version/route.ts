/**
 * Which version of the app is live now. A phone that opened an older saved copy (the network
 * took longer than 2 s) compares its own version with this and moves to the new one (2026-12-18:
 * fixes never reached people on weak networks).
 */
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json(
    { v: process.env.VERCEL_GIT_COMMIT_SHA || '' },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
