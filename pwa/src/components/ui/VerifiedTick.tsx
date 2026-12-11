import { hasVerifiedTick } from '@/lib/verifiedAccounts';

/** The scalloped blue badge with a white tick, as people know it from other social apps. */
export function VerifiedTickIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="Verified" className={`inline-block shrink-0 ${className}`.trim()}>
      <title>Verified</title>
      <path d="M12.00 0.35 L12.75 0.54 L13.44 1.07 L14.03 1.80 L14.53 2.56 L15.00 3.18 L15.50 3.55 L16.12 3.64 L16.89 3.53 L17.78 3.35 L18.71 3.25 L19.57 3.37 L20.24 3.76 L20.63 4.43 L20.75 5.29 L20.65 6.22 L20.47 7.11 L20.36 7.88 L20.45 8.50 L20.82 9.00 L21.44 9.47 L22.20 9.97 L22.93 10.56 L23.46 11.25 L23.65 12.00 L23.46 12.75 L22.93 13.44 L22.20 14.03 L21.44 14.53 L20.82 15.00 L20.45 15.50 L20.36 16.12 L20.47 16.89 L20.65 17.78 L20.75 18.71 L20.63 19.57 L20.24 20.24 L19.57 20.63 L18.71 20.75 L17.78 20.65 L16.89 20.47 L16.12 20.36 L15.50 20.45 L15.00 20.82 L14.53 21.44 L14.03 22.20 L13.44 22.93 L12.75 23.46 L12.00 23.65 L11.25 23.46 L10.56 22.93 L9.97 22.20 L9.47 21.44 L9.00 20.82 L8.50 20.45 L7.88 20.36 L7.11 20.47 L6.22 20.65 L5.29 20.75 L4.43 20.63 L3.76 20.24 L3.37 19.57 L3.25 18.71 L3.35 17.78 L3.53 16.89 L3.64 16.12 L3.55 15.50 L3.18 15.00 L2.56 14.53 L1.80 14.03 L1.07 13.44 L0.54 12.75 L0.35 12.00 L0.54 11.25 L1.07 10.56 L1.80 9.97 L2.56 9.47 L3.18 9.00 L3.55 8.50 L3.64 7.88 L3.53 7.11 L3.35 6.22 L3.25 5.29 L3.37 4.43 L3.76 3.76 L4.43 3.37 L5.29 3.25 L6.22 3.35 L7.11 3.53 L7.88 3.64 L8.50 3.55 L9.00 3.18 L9.47 2.56 L9.97 1.80 L10.56 1.07 L11.25 0.54 Z" fill="#1D9BF0" />
      <path d="M7.4 12.3l3.1 3.1 6.1-6.4" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The tick beside a name, shown only for the verified accounts in lib/verifiedAccounts. */
export function VerifiedTick({ username, size = 16, className = '' }: { username?: string | null; size?: number; className?: string }) {
  if (!hasVerifiedTick(username)) return null;
  return <VerifiedTickIcon size={size} className={className} />;
}
