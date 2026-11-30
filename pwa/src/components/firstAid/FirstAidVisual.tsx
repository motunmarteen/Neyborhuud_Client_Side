'use client';

/**
 * Original drawings for the first-aid lessons (owner 2026-11-30: free visuals that show how it is
 * done). Small inline SVG, so no data cost and they work offline. CPR drawings move at the real
 * pace (110 a minute); motion stops for people who ask for reduced motion.
 */

import type { Visual } from '@/lib/firstAid';

const SKIN = '#8D5524';
const SKIN_DARK = '#6B3F1A';
const CLOTH = '#1F7A4D';
const CLOTH_2 = '#2B4C8C';
const LINE = '#1D2433';
const RED = '#C62828';
const WATER = '#3B82C4';

/** One CPR push every 60/110 s. */
const PUSH = `${(60 / 110).toFixed(3)}s`;

function Frame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 240 150" role="img" aria-label={label} className="h-auto w-full">
      <style>{`
        @keyframes nh-push { 0%,100% { transform: translateY(0) } 45% { transform: translateY(7px) } }
        @keyframes nh-chest { 0%,100% { transform: scaleY(1) } 45% { transform: scaleY(0.9) } }
        @keyframes nh-drip { 0% { transform: translateY(-6px); opacity: 0 } 30% { opacity: 1 } 100% { transform: translateY(14px); opacity: 0 } }
        @keyframes nh-pulse { 0%,100% { opacity: .35 } 50% { opacity: 1 } }
        .nh-push { animation: nh-push ${PUSH} ease-in-out infinite; transform-box: fill-box }
        .nh-chest { animation: nh-chest ${PUSH} ease-in-out infinite; transform-origin: 50% 100%; transform-box: fill-box }
        .nh-drip { animation: nh-drip 1.2s linear infinite }
        .nh-pulse { animation: nh-pulse 1.4s ease-in-out infinite }
        @media (prefers-reduced-motion: reduce) { .nh-push, .nh-chest, .nh-drip, .nh-pulse { animation: none } }
      `}</style>
      <rect x="0" y="0" width="240" height="150" rx="16" fill="#EEF4F0" />
      {children}
    </svg>
  );
}

/** Person lying on their back, head to the left. */
function LyingPerson({ scale = 1, x = 0 }: { scale?: number; x?: number }) {
  return (
    <g transform={`translate(${x} 0) scale(${scale})`}>
      <ellipse cx="44" cy="104" rx="15" ry="13" fill={SKIN} />
      <rect className="nh-chest" x="58" y="92" width="92" height="26" rx="12" fill={CLOTH} />
      <rect x="148" y="96" width="68" height="18" rx="9" fill={CLOTH_2} />
      <line x1="20" y1="122" x2="226" y2="122" stroke={LINE} strokeOpacity=".25" strokeWidth="2" />
    </g>
  );
}

function CprHands({ x, small = false }: { x: number; small?: boolean }) {
  return (
    <g className="nh-push">
      {small ? (
        <>
          <rect x={x} y="56" width="8" height="34" rx="4" fill={SKIN_DARK} />
          <rect x={x + 10} y="56" width="8" height="34" rx="4" fill={SKIN_DARK} />
        </>
      ) : (
        <>
          <rect x={x - 6} y="34" width="14" height="52" rx="7" fill={SKIN_DARK} />
          <rect x={x + 10} y="34" width="14" height="52" rx="7" fill={SKIN_DARK} />
          <ellipse cx={x + 9} cy="88" rx="16" ry="7" fill={SKIN_DARK} />
        </>
      )}
      <path d={`M${x + 9} 20 v10`} stroke={RED} strokeWidth="3" strokeLinecap="round" />
      <path d={`M${x + 3} 26 l6 6 l6 -6`} stroke={RED} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** `thumb`: small list picture, no caption text and no motion. */
export function FirstAidVisual({ visual, className = '', thumb = false }: { visual: Visual; className?: string; thumb?: boolean }) {
  const box = `overflow-hidden rounded-2xl ${thumb ? '[&_text]:hidden [&_*]:![animation:none]' : ''} ${className}`;
  switch (visual) {
    case 'cpr-adult':
      return (
        <div className={box}>
          <Frame label="Two hands pushing hard in the middle of the chest, about two pushes a second">
            <LyingPerson />
            <CprHands x={94} />
            <text x="120" y="142" textAnchor="middle" fontSize="10" fill={LINE}>Push 5–6 cm · 110 a minute</text>
          </Frame>
        </div>
      );
    case 'cpr-child':
      return (
        <div className={box}>
          <Frame label="One hand pushing in the middle of a child's chest">
            <LyingPerson scale={0.8} x={22} />
            <g className="nh-push">
              <rect x="96" y="44" width="14" height="44" rx="7" fill={SKIN_DARK} />
              <ellipse cx="103" cy="90" rx="12" ry="6" fill={SKIN_DARK} />
              <path d="M103 26 v10 M97 32 l6 6 l6 -6" stroke={RED} strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
            <text x="120" y="142" textAnchor="middle" fontSize="10" fill={LINE}>One hand · about 5 cm · 110 a minute</text>
          </Frame>
        </div>
      );
    case 'cpr-infant':
      return (
        <div className={box}>
          <Frame label="Two fingers pushing in the middle of a baby's chest">
            <LyingPerson scale={0.55} x={58} />
            <CprHands x={104} small />
            <text x="120" y="142" textAnchor="middle" fontSize="10" fill={LINE}>Two fingers · about 4 cm · 110 a minute</text>
          </Frame>
        </div>
      );
    case 'recovery':
      return (
        <div className={box}>
          <Frame label="Person on their side, top knee bent, hand under the cheek, head tilted back">
            <ellipse cx="58" cy="96" rx="15" ry="13" fill={SKIN} />
            <rect x="66" y="108" width="26" height="9" rx="4.5" fill={SKIN_DARK} transform="rotate(-25 66 108)" />
            <rect x="72" y="84" width="84" height="28" rx="13" fill={CLOTH} />
            <path d="M154 96 L190 82 L214 106" stroke={CLOTH_2} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M154 106 L222 114" stroke={CLOTH_2} strokeWidth="14" strokeLinecap="round" />
            <path d="M40 80 q-10 10 -2 22" stroke={RED} strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <line x1="20" y1="124" x2="226" y2="124" stroke={LINE} strokeOpacity=".25" strokeWidth="2" />
            <text x="120" y="142" textAnchor="middle" fontSize="10" fill={LINE}>On the side · top knee bent · head back</text>
          </Frame>
        </div>
      );
    case 'choking-adult':
      return (
        <div className={box}>
          <Frame label="Helper behind the person: back blows between the shoulder blades, then tummy thrusts">
            <circle cx="96" cy="40" r="13" fill={SKIN} />
            <rect x="82" y="54" width="28" height="56" rx="12" fill={CLOTH} />
            <circle cx="136" cy="34" r="13" fill={SKIN_DARK} />
            <rect x="122" y="48" width="28" height="62" rx="12" fill={CLOTH_2} />
            <g className="nh-push">
              <rect x="104" y="60" width="26" height="10" rx="5" fill={SKIN_DARK} />
            </g>
            <text x="120" y="132" textAnchor="middle" fontSize="10" fill={LINE}>5 back blows, then 5 tummy thrusts</text>
          </Frame>
        </div>
      );
    case 'choking-infant':
      return (
        <div className={box}>
          <Frame label="Baby face down along the helper's forearm, head lower, back blows">
            <rect x="40" y="88" width="160" height="16" rx="8" fill={SKIN_DARK} transform="rotate(8 120 96)" />
            <ellipse cx="68" cy="74" rx="12" ry="10" fill={SKIN} />
            <rect x="78" y="66" width="56" height="20" rx="9" fill={CLOTH} transform="rotate(8 106 76)" />
            <g className="nh-push">
              <rect x="104" y="34" width="20" height="24" rx="8" fill={SKIN_DARK} />
            </g>
            <text x="120" y="132" textAnchor="middle" fontSize="10" fill={LINE}>Head lower · 5 back blows · 5 chest thrusts</text>
          </Frame>
        </div>
      );
    case 'bleeding':
      return (
        <div className={box}>
          <Frame label="Hand pressing a cloth firmly on a wound on the arm">
            <rect x="30" y="70" width="180" height="26" rx="13" fill={SKIN} />
            <circle className="nh-drip" cx="132" cy="102" r="3" fill={RED} />
            <g className="nh-push">
              <rect x="104" y="58" width="44" height="18" rx="5" fill="#F5F1E8" stroke={LINE} strokeOpacity=".3" />
              <rect x="108" y="34" width="36" height="26" rx="10" fill={SKIN_DARK} />
            </g>
            <text x="120" y="132" textAnchor="middle" fontSize="10" fill={LINE}>Press hard · keep pressing · add cloth on top</text>
          </Frame>
        </div>
      );
    case 'burn':
      return (
        <div className={box}>
          <Frame label="Burned hand under cool running water">
            <rect x="96" y="14" width="48" height="16" rx="6" fill="#9AA5B1" />
            {[104, 116, 128].map((x, i) => (
              <circle key={x} className="nh-drip" style={{ animationDelay: `${i * 0.3}s` }} cx={x} cy="42" r="3.5" fill={WATER} />
            ))}
            <rect x="80" y="62" width="80" height="34" rx="16" fill={SKIN} />
            <circle cx="120" cy="78" r="8" fill={RED} opacity=".5" />
            <text x="120" y="132" textAnchor="middle" fontSize="10" fill={LINE}>Cool running water · 20 minutes</text>
          </Frame>
        </div>
      );
    case 'snake':
      return (
        <div className={box}>
          <Frame label="Bitten leg kept still with a loose splint">
            <rect x="40" y="76" width="150" height="22" rx="11" fill={SKIN} />
            <rect x="60" y="70" width="110" height="6" rx="3" fill="#A97C50" />
            <rect x="60" y="98" width="110" height="6" rx="3" fill="#A97C50" />
            {[80, 115, 150].map((x) => <rect key={x} x={x} y="66" width="6" height="42" rx="3" fill="#F5F1E8" />)}
            <circle cx="132" cy="86" r="3" fill={RED} />
            <circle cx="138" cy="86" r="3" fill={RED} />
            <text x="120" y="132" textAnchor="middle" fontSize="10" fill={LINE}>Keep still · splint loosely · go to hospital</text>
          </Frame>
        </div>
      );
    case 'seizure':
      return (
        <div className={box}>
          <Frame label="Person on the floor with something soft under the head, space cleared around them">
            <rect x="24" y="104" width="44" height="12" rx="6" fill="#F5F1E8" />
            <LyingPerson />
            <circle className="nh-pulse" cx="120" cy="60" r="40" fill="none" stroke={CLOTH} strokeDasharray="6 6" strokeWidth="2" />
            <text x="120" y="142" textAnchor="middle" fontSize="10" fill={LINE}>Cushion the head · clear the space · time it</text>
          </Frame>
        </div>
      );
    case 'shock':
      return (
        <div className={box}>
          <Frame label="Switch off the power, then push the wire away with a dry wooden stick">
            <rect x="24" y="30" width="34" height="46" rx="6" fill="#9AA5B1" />
            <rect x="34" y="40" width="14" height="10" rx="2" fill={LINE} />
            <path d="M38 62 l6 -8 l-2 6 l6 -2 l-6 8 l2 -6 z" fill="#F2B400" />
            <path d="M58 54 C 100 54, 120 100, 170 100" stroke={LINE} strokeWidth="4" fill="none" />
            <rect x="150" y="40" width="8" height="70" rx="4" fill="#A97C50" transform="rotate(30 154 75)" />
            <text x="120" y="132" textAnchor="middle" fontSize="10" fill={LINE}>Power off first · dry wood, never metal</text>
          </Frame>
        </div>
      );
    case 'poison':
      return (
        <div className={box}>
          <Frame label="Bottle kept to show the hospital; do not make the person vomit">
            <rect x="96" y="40" width="48" height="66" rx="10" fill="#D9E2EC" stroke={LINE} strokeOpacity=".3" />
            <rect x="110" y="28" width="20" height="14" rx="3" fill={RED} />
            <text x="120" y="80" textAnchor="middle" fontSize="11" fill={LINE}>KEEP</text>
            <text x="120" y="132" textAnchor="middle" fontSize="10" fill={LINE}>Keep the container · don&apos;t make them vomit</text>
          </Frame>
        </div>
      );
    case 'heat':
      return (
        <div className={box}>
          <Frame label="Person lying flat in the shade with legs raised">
            <circle cx="196" cy="30" r="14" fill="#F2B400" opacity=".5" />
            <ellipse cx="44" cy="106" rx="14" ry="12" fill={SKIN} />
            <rect x="58" y="96" width="80" height="22" rx="10" fill={CLOTH} />
            <path d="M136 106 L200 84" stroke={CLOTH_2} strokeWidth="16" strokeLinecap="round" />
            <rect x="186" y="88" width="30" height="34" rx="4" fill="#A97C50" />
            <text x="120" y="142" textAnchor="middle" fontSize="10" fill={LINE}>Lie flat · legs up · shade and cool</text>
          </Frame>
        </div>
      );
    case 'road':
      return (
        <div className={box}>
          <Frame label="Warning triangle placed well behind a crashed car, hazard lights on">
            <rect x="0" y="94" width="240" height="40" fill="#5C6670" />
            <rect x="20" y="112" width="30" height="4" fill="#F5F1E8" />
            <rect x="90" y="112" width="30" height="4" fill="#F5F1E8" />
            <rect x="150" y="70" width="70" height="30" rx="8" fill={CLOTH_2} />
            <circle className="nh-pulse" cx="154" cy="86" r="4" fill="#F2B400" />
            <path d="M40 98 l12 -22 l12 22 z" fill="none" stroke={RED} strokeWidth="4" strokeLinejoin="round" />
            <text x="120" y="146" textAnchor="middle" fontSize="10" fill="#F5F1E8">Triangle far behind · hazards on · engines off</text>
          </Frame>
        </div>
      );
    case 'fire':
      return (
        <div className={box}>
          <Frame label="Crawling low under smoke towards the exit">
            <rect x="0" y="0" width="240" height="56" fill="#9AA5B1" opacity=".55" />
            <rect x="196" y="56" width="30" height="70" rx="3" fill="#A97C50" />
            <text x="211" y="96" textAnchor="middle" fontSize="9" fill="#F5F1E8">EXIT</text>
            <circle cx="80" cy="98" r="10" fill={SKIN} />
            <rect x="88" y="94" width="52" height="16" rx="8" fill={CLOTH} />
            <path d="M24 100 q8 -26 18 -8 q6 -22 16 2" fill="#F2B400" />
            <text x="120" y="142" textAnchor="middle" fontSize="10" fill={LINE}>Stay low · get out · close doors behind you</text>
          </Frame>
        </div>
      );
    case 'flood':
      return (
        <div className={box}>
          <Frame label="Family on high ground away from moving flood water">
            <path d="M0 110 q30 -10 60 0 t60 0 t60 0 t60 0 v40 h-240 z" fill={WATER} opacity=".7" />
            <path d="M150 110 L180 60 L240 60 L240 110 z" fill="#7C8B6E" />
            <circle cx="200" cy="44" r="8" fill={SKIN} />
            <rect x="194" y="52" width="12" height="16" rx="5" fill={CLOTH} />
            <text x="96" y="40" textAnchor="middle" fontSize="10" fill={LINE}>Get to high ground</text>
          </Frame>
        </div>
      );
    case 'robbery':
      return (
        <div className={box}>
          <Frame label="Stay calm, hands visible, phone used only for silent SOS">
            <circle cx="120" cy="44" r="14" fill={SKIN} />
            <rect x="104" y="60" width="32" height="50" rx="12" fill={CLOTH} />
            <rect x="80" y="60" width="22" height="10" rx="5" fill={SKIN_DARK} transform="rotate(-50 91 65)" />
            <rect x="138" y="60" width="22" height="10" rx="5" fill={SKIN_DARK} transform="rotate(50 149 65)" />
            <text x="120" y="134" textAnchor="middle" fontSize="10" fill={LINE}>Stay calm · don&apos;t resist · silent SOS if safe</text>
          </Frame>
        </div>
      );
    default:
      return null;
  }
}
