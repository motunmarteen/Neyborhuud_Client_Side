import type { Metadata } from 'next';

/**
 * The secret unlock screen saves to the home screen as a plain "Notes" app (owner 2026-12-01), so
 * nobody looking at the phone can tell what it is. Name and icon only: the screen itself is a plain
 * PIN gate (see page.tsx).
 */
export const metadata: Metadata = {
  title: { absolute: 'Notes' },
  applicationName: 'Notes',
  appleWebApp: { capable: true, title: 'Notes', statusBarStyle: 'default' },
  manifest: '/notes.webmanifest',
  icons: {
    icon: [{ url: '/notes-icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/notes-icon-180.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function SecretScreenLayout({ children }: { children: React.ReactNode }) {
  return children;
}
