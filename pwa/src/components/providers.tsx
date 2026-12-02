/**
 * App Providers
 * Wraps the app with necessary providers
 */

'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { RideCheckListener } from '@/components/ride/RideCheckListener';
import { CelebrationLayer } from '@/components/celebrate/CelebrationLayer';
// import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { toast } from 'sonner';
import { queryClient } from '@/lib/query-client';
import { useEffect, useRef } from 'react';
import socketService from '@/lib/socket';
import { isInMyArea, savedUser } from '@/lib/emergencyArea';
import apiClient, { isLocalApiHost, shouldConnectSocket } from '@/lib/api-client';
import { AxiosError } from 'axios';
import { authService } from '@/services/auth.service';
import { e2eeService } from '@/services/e2ee.service';
import { I18nProvider } from '@/lib/i18n';
import { useAuth } from '@/hooks/useAuth';
import { SmartLocationSync } from '@/hooks/useSmartLocationSync';
import { LocationSyncOrchestrator } from '@/components/location/LocationSyncOrchestrator';
import { PwaInstallTracker } from '@/components/PwaInstallTracker';
import { PageTransition } from '@/components/ui/PageTransition';
import { SwipeBackProvider } from '@/contexts/SwipeBackContext';
import { GuardianAlertsProvider } from '@/contexts/GuardianAlertsContext';
import { SosIncomingCall } from '@/components/safety/SosIncomingCall';
import EmergencyContactOverlay from '@/components/safety/EmergencyContactOverlay';
import { RedZoneAlertsProvider } from '@/contexts/RedZoneAlertsContext';
import { SosProvider } from '@/contexts/SosContext';
import { IncognitoInviteListener } from '@/components/chat/IncognitoInviteListener';
import { SentinelBottomSheetProvider } from '@/contexts/SentinelBottomSheetContext';
import { ClientRouteGuard } from '@/components/auth/ClientRouteGuard';
import { CallProvider } from '@/contexts/CallContext';
import { IncomingCallModal } from '@/components/chat/IncomingCallModal';
import { ActiveCallView } from '@/components/chat/ActiveCallView';
import { HuudCreditListener } from '@/components/gamification/HuudCreditListener';

const METAMASK_EXTENSION_SUBSTRING = 'nkbihfbeogaeaoehlefnkodbefgpgknn';

/** Pipes sr:announce (polite) and sr:alert (assertive) events into the aria-live regions in layout.tsx */
export function SrToastAnnouncer() {
  useEffect(() => {
    const writeToRegion = (id: string, msg: string) => {
      const el = document.getElementById(id);
      if (!el || !msg) return;
      el.textContent = '';
      requestAnimationFrame(() => { el.textContent = msg; });
    };

    const politeHandler = (e: Event) => {
      writeToRegion('sr-announcer', (e as CustomEvent<string>).detail);
    };
    const assertiveHandler = (e: Event) => {
      writeToRegion('sr-alert-announcer', (e as CustomEvent<string>).detail);
    };

    window.addEventListener('sr:announce', politeHandler);
    window.addEventListener('sr:alert', assertiveHandler);
    return () => {
      window.removeEventListener('sr:announce', politeHandler);
      window.removeEventListener('sr:alert', assertiveHandler);
    };
  }, []);
  return null;
}

/**
 * Emits the socket `authenticate` event whenever the current user changes
 * (login, page load, reconnect). This is required so the backend's
 * `emitToUser(userId, ...)` can deliver real-time events (message:new, etc.)
 * to the right socket room. Must be rendered inside QueryClientProvider.
 */
function SocketAuthenticator() {
  const { user } = useAuth();
  useEffect(() => {
    if (!user?.id) return;
    // Register with backend so emitToUser reaches this socket. The server
    // verifies our session token itself (never trusts a client-claimed id),
    // so socketService.authenticate() sends the token, not the raw user id.
    socketService.authenticate(user.id);
    // Re-authenticate after any reconnect (e.g. server restart)
    const onConnect = () => socketService.authenticate(user.id);
    socketService.on('connect', onConnect);
    return () => socketService.off('connect', onConnect);
  }, [user?.id]);
  return null;
}

function isExpectedOfflineDevNoise(reason: unknown): boolean {
  if (process.env.NODE_ENV !== 'development' || !isLocalApiHost()) return false;
  if (reason instanceof AxiosError && !reason.response) return true;
  const msg = reason instanceof Error ? reason.message : String(reason);
  const lower = msg.toLowerCase();
  return lower.includes('network error') || lower.includes('failed to fetch');
}

function isMetaMaskExtensionNoise(reason: unknown): boolean {
  const details =
    typeof reason === 'object' && reason !== null
      ? (reason as {
          message?: unknown;
          stack?: unknown;
          cause?: unknown;
          filename?: unknown;
          fileName?: unknown;
          source?: unknown;
        })
      : null;
  const msg = details?.message ? String(details.message) : String(reason);
  const stack = details?.stack ? String(details.stack) : '';
  const cause = details?.cause ? String(details.cause) : '';
  const filename =
    details?.filename || details?.fileName || details?.source
      ? `${String(details.filename ?? '')} ${String(details.fileName ?? '')} ${String(details.source ?? '')}`
      : '';
  return (
    msg.includes('MetaMask') ||
    msg.includes('Failed to connect to MetaMask') ||
    cause.includes('MetaMask') ||
    filename.includes(METAMASK_EXTENSION_SUBSTRING) ||
    filename.includes('MetaMask') ||
    stack.includes(METAMASK_EXTENSION_SUBSTRING)
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (
        isMetaMaskExtensionNoise(event.reason) ||
        isExpectedOfflineDevNoise(event.reason)
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };

    const onError = (event: ErrorEvent) => {
      const fromMetaMask =
        event.filename?.includes(METAMASK_EXTENSION_SUBSTRING) ||
        event.message?.includes('MetaMask') ||
        isMetaMaskExtensionNoise(event.error ?? event.message);
      const fromOfflineDev =
        isExpectedOfflineDevNoise(event.error ?? event.message);
      if (fromMetaMask || fromOfflineDev) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };

    window.addEventListener('unhandledrejection', onUnhandledRejection, true);
    window.addEventListener('error', onError, true);
    return () => {
      window.removeEventListener('unhandledrejection', onUnhandledRejection, true);
      window.removeEventListener('error', onError, true);
    };
  }, []);

  useEffect(() => {
    // Initialize socket connection if user is authenticated
    if (apiClient.isAuthenticated()) {
      void authService.touchSession();
      if (shouldConnectSocket()) {
        socketService.connect();
      }

      // Setup real-time event listeners
      socketService.on('new-notification', (notification) => {
        // Invalidate notifications query to refetch
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
        queryClient.invalidateQueries({ queryKey: ['unreadCount'] });
      });

      socketService.on('new-message', (message) => {
        // Invalidate messages query
        queryClient.invalidateQueries({ queryKey: ['messages'] });
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
      });

      socketService.on('post-update', (post: unknown) => {
        // Invalidate posts query
        queryClient.invalidateQueries({ queryKey: ['posts'] });
        const id = (post as { id?: string })?.id;
        if (id) queryClient.invalidateQueries({ queryKey: ['post', id] });
      });

      // Emergency alert real-time listener
      socketService.on('safety:emergency_post', (data: any) => {
        // Refresh feed to show the new emergency post
        queryClient.invalidateQueries({ queryKey: ['locationFeed'] });

        // Every open app hears about every emergency post in Nigeria; only ring people in that area.
        if (!isInMyArea(data, savedUser())) return;

        // Show urgent toast notification
        const severity = data?.severity || 'critical';
        const emergencyType = data?.emergencyType || 'Safety Alert';
        const message = data?.title || data?.preview || data?.content || 'A new emergency alert in your area.';

        if (severity === 'critical') {
          toast.error(`🚨 ${emergencyType.toUpperCase()}`, {
            description: message,
            duration: 10000,
          });
        } else {
          toast.warning(`⚠️ ${emergencyType}`, {
            description: message,
            duration: 7000,
          });
        }
      });

      // Huud Watch alert from a fellow watcher (owner 2026-11-29: the app never showed these).
      socketService.on('safety:watch_alert', (data: any) => {
        const where = data?.locationText ? ` · ${data.locationText}` : '';
        toast.warning(`🛡️ Huud Watch${where}`, {
          description: `${data?.senderName ?? 'A watcher'}: ${data?.message ?? ''}`,
          duration: data?.severity === 'critical' ? 15000 : 8000,
          action: { label: 'Open', onClick: () => { window.location.href = '/safety/huud-watch'; } },
        });
        queryClient.invalidateQueries({ queryKey: ['huud-watch-alerts'] });
      });

      // Emergency cancellation listener
      socketService.on('safety:emergency_cancelled', (data: any) => {
        queryClient.invalidateQueries({ queryKey: ['locationFeed'] });
        toast.info('Emergency alert cancelled', {
          description: data?.reason || 'An emergency alert in your area has been resolved.',
          duration: 5000,
        });
      });

      // Emergency interaction updates (other users' actions on emergency posts)
      const emergencyInteractionHandler = (data: any) => {
        if (data?.contentId) {
          queryClient.invalidateQueries({ queryKey: ['locationFeed'] });
          queryClient.invalidateQueries({ queryKey: ['post', data.contentId] });
        }
      };
      socketService.on('safety:awareness_update', emergencyInteractionHandler);
      socketService.on('safety:nearby_update', emergencyInteractionHandler);
      socketService.on('safety:safe_update', emergencyInteractionHandler);
      socketService.on('content:verification_update', emergencyInteractionHandler);

      // ── Chat: new message → refresh conversation list ─────────────────────
      socketService.on('message:new', () => {
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
      });

      // ── Chat: priority/emergency message → loud toast + refresh ──────────
      socketService.on('message:priority', (data: any) => {
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
        queryClient.invalidateQueries({ queryKey: ['messages', data?.conversationId] });
        toast.error('🚨 Priority Message', {
          description: data?.content ?? 'An emergency message was sent in a conversation.',
          duration: 10000,
        });
      });

      // ── Chat: delivery / read receipts → refresh message cache ───────────
      socketService.on('message:delivered', (data: any) => {
        queryClient.invalidateQueries({ queryKey: ['messages', data?.conversationId] });
      });

      socketService.on('message:read', (data: any) => {
        queryClient.invalidateQueries({ queryKey: ['messages', data?.conversationId] });
      });

      // ── E2EE: contact rotated key → warn + invalidate verification cache ──
      socketService.on('key:rotated', (data: any) => {
        queryClient.invalidateQueries({ queryKey: ['keyVerification'] });
        toast.warning('🔐 Encryption key changed', {
          description:
            'A contact rotated their encryption key. Re-verify their safety number to ensure the conversation is still secure.',
          duration: 8000,
        });
      });

      // ── E2EE: someone verified your key → acknowledge ─────────────────────
      socketService.on('key:verified', () => {
        toast.success('✅ Key verified', {
          description: 'A contact verified your encryption key.',
          duration: 5000,
        });
      });

      // ── E2EE: register key on startup (once per auth session) ────────────
      e2eeService.registerKey().catch(() => {
        // Silent fail — key registration is best-effort at startup
      });

      return () => {
        socketService.off('new-notification');
        socketService.off('new-message');
        socketService.off('post-update');
        socketService.off('safety:emergency_post');
        socketService.off('safety:watch_alert');
        socketService.off('safety:emergency_cancelled');
        socketService.off('safety:awareness_update');
        socketService.off('safety:nearby_update');
        socketService.off('safety:safe_update');
        socketService.off('content:verification_update');
        socketService.off('message:new');
        socketService.off('message:priority');
        socketService.off('message:delivered');
        socketService.off('message:read');
        socketService.off('key:rotated');
        socketService.off('key:verified');
        socketService.disconnect();
      };
    }
  }, []);

  useEffect(() => {
    const pingIfAuthed = () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'visible' &&
        apiClient.isAuthenticated()
      ) {
        void authService.touchSession();
      }
    };
    const onVisibility = () => pingIfAuthed();
    document.addEventListener('visibilitychange', onVisibility);
    const interval = window.setInterval(pingIfAuthed, 12 * 60 * 1000);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(interval);
    };
  }, []);

  return (
    <I18nProvider>
    <QueryClientProvider client={queryClient}>
      <SwipeBackProvider>
      <SosProvider>
      <GuardianAlertsProvider>
      <RedZoneAlertsProvider>
      <SentinelBottomSheetProvider>
      <CallProvider>
      <SocketAuthenticator />
      <HuudCreditListener />
      <RideCheckListener />
      <CelebrationLayer />
      <IncognitoInviteListener />
      <SmartLocationSync />
      <LocationSyncOrchestrator />
      <PwaInstallTracker />
      <IncomingCallModal />
      {/* SOS: the ringing SOS call for guardians, and the 90 s "call 112" screen for the person
          (it was never mounted before 2026-11-27). */}
      <SosIncomingCall />
      <EmergencyContactOverlay />
      <ActiveCallView />
      <ClientRouteGuard>
        <PageTransition>{children}</PageTransition>
      </ClientRouteGuard>
      </CallProvider>
      </SentinelBottomSheetProvider>
      </RedZoneAlertsProvider>
      </GuardianAlertsProvider>
      </SosProvider>
      </SwipeBackProvider>
      {/* process.env.NODE_ENV === 'development' && (
        <ReactQueryDevtools initialIsOpen={false} />
      ) */}
    </QueryClientProvider>
    </I18nProvider>
  );
}
