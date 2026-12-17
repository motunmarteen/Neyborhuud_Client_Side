import React from "react";
import type { Metadata } from "next";
import { Noto_Sans, Nunito, Nunito_Sans } from "next/font/google";
import "./globals.css";
import "./simulator.css";
import { Providers, SrToastAnnouncer } from "@/components/providers";
import { Toaster } from "sonner";
import { AppViewport } from "@/components/AppViewport";
import DesktopPhoneFrame from "@/components/navigation/DesktopPhoneFrame";
import IframeUrlSync from "@/components/navigation/IframeUrlSync";
import DailyCheckInModal from "@/components/gamification/DailyCheckInModalLoader";
import NotificationPermissionPrompt from "@/components/NotificationPermissionPrompt";
import PwaInstallPrompt from "@/components/PwaInstallPrompt";
import { SentinelBottomSheet } from "@/components/safety/SentinelBottomSheet";
import TextSizeApplier from "@/components/TextSizeApplier";
import { ThemeSync } from "@/components/theme/ThemeSync";
import CapacitorInit from "@/components/capacitor/CapacitorInit";
import SpaRouteRescue from "@/components/capacitor/SpaRouteRescue";
import { SYSTEM_THEME_BOOT_SCRIPT, SIMULATOR_BOOT_SCRIPT } from "@/lib/systemTheme";
import { BRAND_NAME } from "@/lib/brand";
import AutoTopNav from "@/components/navigation/AutoTopNav";
import AutoLeftSidebar from "@/components/navigation/AutoLeftSidebar";
import { CALM_BOOT_SCRIPT } from '@/lib/calmMode';
import { CalmMotion } from '@/components/CalmMotion';
import { BootSplashDone, BOOT_SPLASH_HTML, BOOT_SPLASH_SCRIPT } from '@/components/BootSplash';
import { APP_HOST_SCRIPT } from '@/lib/appHostScript';

const BRAND_TITLE = `${BRAND_NAME} — Your Huud Operating System`;

// Design foundation F-02b. Served from our own domain by next/font, so the PWA caches them.
// latin-ext carries ₦ and the Yoruba/Igbo letters (ẹ ọ ṣ ị ụ ń).
// Text: Nunito Sans.
const nunitoSans = Nunito_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-nunito-sans",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

// Headings and the logo: Nunito (rounded, friendly).
const nunito = Nunito({
  subsets: ["latin", "latin-ext"],
  variable: "--font-nunito",
  weight: ["600", "700", "800", "900"],
  display: "swap",
});

// Fallback for Hausa hooked letters (ɓ ɗ ƙ). Not preloaded: the browser only
// downloads it when a page actually shows one of those letters.
const notoSans = Noto_Sans({
  subsets: ["latin-ext"],
  variable: "--font-noto",
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: BRAND_TITLE,
    template: `%s | ${BRAND_NAME}`,
  },
  description: "Digital infrastructure for the modern African Huud. Safety, trust, and local prosperity — hyperlocal feed, SOS alerts, marketplace, and more.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    // "default" = iOS keeps its own status bar strip (clock, battery) and the app starts
    // below it. "black-translucent" drew the app UNDER the clock with nothing leaving
    // room for it, so the top bar and content collided on iPhone (Android never overlays).
    // Revisit when the full-screen map/sky home handles safe-area spacing (Phase 3).
    statusBarStyle: "default",
    title: BRAND_NAME,
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    siteName: BRAND_NAME,
    title: BRAND_TITLE,
    description: "Digital infrastructure for the modern African Huud. Safety, trust, and local prosperity.",
  },
  twitter: {
    card: "summary",
    title: BRAND_NAME,
    description: "Digital infrastructure for the modern African Huud.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // Android: the page shrinks above the keyboard instead of the keyboard covering it.
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${nunitoSans.variable} ${nunito.variable} ${notoSans.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: APP_HOST_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: BOOT_SPLASH_SCRIPT }} />
        <script
          dangerouslySetInnerHTML={{
            __html: SYSTEM_THEME_BOOT_SCRIPT,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: SIMULATOR_BOOT_SCRIPT,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: CALM_BOOT_SCRIPT,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var EXT='nkbihfbeogaeaoehlefnkodbefgpgknn';var isNoise=function(v){var s=String(v||'');return s.indexOf('MetaMask')!==-1||s.indexOf('Failed to connect to MetaMask')!==-1||s.indexOf(EXT)!==-1||s.indexOf('chrome-extension://'+EXT)!==-1;};window.addEventListener('error',function(event){var parts=[event&&event.message,event&&event.filename,event&&event.error&&event.error.message,event&&event.error&&event.error.stack].filter(Boolean).join(' ');if(isNoise(parts)){event.preventDefault();if(event.stopImmediatePropagation){event.stopImmediatePropagation();}}},true);window.addEventListener('unhandledrejection',function(event){var reason=event&&event.reason;var parts=[reason&&reason.message,reason&&reason.stack,reason].filter(Boolean).join(' ');if(isNoise(parts)){event.preventDefault();if(event.stopImmediatePropagation){event.stopImmediatePropagation();}}},true);}());`,
          }}
        />
      </head>
      <body
        className={`app-body font-display text-foreground transition-colors duration-200`}
        suppressHydrationWarning
      >
        {/* Launch screen: shows with the first bytes, only in the home-screen app. */}
        <div id="nh-boot" aria-hidden="true" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: BOOT_SPLASH_HTML }} />
        <BootSplashDone />
        <AppViewport />
        <ThemeSync />
        <CapacitorInit />
        <SpaRouteRescue />
        <Providers>
          <CalmMotion>
          <a href="#main-content" className="skip-to-content">
            Skip to main content
          </a>
          {/* Polite live region for regular toasts */}
          <div
            id="sr-announcer"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="sr-only"
          />
          {/* Assertive live region for SOS / emergency alerts */}
          <div
            id="sr-alert-announcer"
            role="alert"
            aria-live="assertive"
            aria-atomic="true"
            className="sr-only"
          />
          <TextSizeApplier />
          <IframeUrlSync />
          <DesktopPhoneFrame>
            <div id="main-content" className="app-shell">
              <AutoTopNav />
              <AutoLeftSidebar />
              {/*
                Global overlays MUST live inside DesktopPhoneFrame. In simulator
                mode the frame renders the app in an iframe, so anything mounted
                as a sibling paints over the whole desktop page instead of being
                confined to the simulated phone — and the iframe renders its own
                copy too, so the modal appears twice.
              */}
              <DailyCheckInModal />
              <Toaster
                position="top-center"
                duration={3500}
                theme="light"
                toastOptions={{
                  unstyled: true,
                  classNames: {
                    toast: 'nh-toast',
                    content: 'nh-toast__text',
                    title: 'nh-toast__title',
                    description: 'nh-toast__description',
                    icon: 'nh-toast__icon',
                    actionButton: 'nh-toast__action',
                  },
                }}
                visibleToasts={3}
                expand={false}
                offset={72}
                gap={8}
              />
              <SrToastAnnouncer />
              <NotificationPermissionPrompt />
              <PwaInstallPrompt />
              <SentinelBottomSheet />
              {children}
            </div>
          </DesktopPhoneFrame>
          </CalmMotion>
        </Providers>
      </body>
    </html>
  );
}
