/**
 * CPR hand placement, seen from above like a first-aid training card (owner 2026-11-30: the first drawing
 * looked like pushing on the stomach). A bare torso with shoulders, collarbones, ribs, breastbone and
 * nipple line, so the chest is unmistakable. A pulsing target sits on the lower half of the breastbone,
 * the hands press it at the real pace (110 a minute), and the belly button is marked "not here".
 */

type Mode = 'adult' | 'child' | 'infant';

const SKIN = '#9A5B2C';
const SKIN_SHADE = '#7E4620';
const BONE = '#5E3214';
const RESCUER = '#4E2C12';
const RESCUER_EDGE = '#3A1F0B';
const SLEEVE = '#2B4C8C';
const TROUSERS = '#1F7A4D';
const RED = '#C62828';
const INK = '#1D2433';
const PUSH = `${(60 / 110).toFixed(3)}s`;

/** Lower half of the breastbone, just below the nipple line. */
const TX = 106;
const TY = 80;

function Body({ baby = false }: { baby?: boolean }) {
  return (
    <g>
      {/* arms resting beside the body */}
      <rect x="58" y="31" width="120" height="15" rx="7.5" fill={SKIN} />
      <rect x="58" y="114" width="120" height="15" rx="7.5" fill={SKIN} />
      <ellipse cx="183" cy="38.5" rx="9" ry="7" fill={SKIN_SHADE} />
      <ellipse cx="183" cy="121.5" rx="9" ry="7" fill={SKIN_SHADE} />
      {/* trousers, legs run off the edge */}
      <path d="M186 54 L240 50 L240 110 L186 106 Z" fill={TROUSERS} />
      <line x1="214" y1="80" x2="240" y2="80" stroke="#145A38" strokeWidth="2" />
      {/* torso: broad shoulders, chest, narrower waist */}
      <path
        d="M58 52 Q58 40 70 40 L118 44 Q150 50 170 54 L190 54 L190 106 L170 106 Q150 110 118 116 L70 120 Q58 120 58 108 Z"
        fill={SKIN}
      />
      {/* chest shading so it reads as a rib cage, belly lighter */}
      <path d="M66 46 L122 50 Q130 80 122 110 L66 114 Q60 80 66 46 Z" fill={SKIN_SHADE} opacity=".28" />
      {/* collarbones meeting at the top of the breastbone */}
      <path d="M70 80 Q72 62 64 46" stroke={BONE} strokeWidth="2" fill="none" strokeLinecap="round" opacity=".7" />
      <path d="M70 80 Q72 98 64 114" stroke={BONE} strokeWidth="2" fill="none" strokeLinecap="round" opacity=".7" />
      {/* ribs */}
      {[80, 92, 104, 116].map((x) => (
        <g key={x} opacity=".35" stroke={BONE} strokeWidth="1.6" fill="none" strokeLinecap="round">
          <path d={`M${x} 77 Q${x + 8} 62 ${x + 14} 52`} />
          <path d={`M${x} 83 Q${x + 8} 98 ${x + 14} 108`} />
        </g>
      ))}
      {/* breastbone (sternum) */}
      <rect x="70" y="77" width="50" height="6" rx="3" fill={BONE} opacity=".75" />
      {/* nipple line */}
      <circle cx="100" cy="60" r="2.6" fill={BONE} />
      <circle cx="100" cy="100" r="2.6" fill={BONE} />
      <line x1="100" y1="63" x2="100" y2="97" stroke={INK} strokeOpacity=".35" strokeDasharray="2 3" />
      {/* belly button, with "not here" */}
      <ellipse cx="160" cy="80" rx="2.4" ry="3" fill={BONE} />
      <g stroke={RED} strokeWidth="2.4" strokeLinecap="round" opacity=".85">
        <path d="M150 70 L170 90" />
        <path d="M170 70 L150 90" />
      </g>
      {/* neck and head, face up (a baby's head is bigger for its body) */}
      <g transform={baby ? 'translate(40 80) scale(1.35) translate(-40 -80)' : undefined}>
      <rect x="44" y="72" width="16" height="16" rx="5" fill={SKIN_SHADE} />
      <ellipse cx="32" cy="80" rx="17" ry="20" fill={SKIN} />
      <path d="M17 70 Q14 80 17 90 Q12 80 17 70 Z M16 66 Q20 58 30 60 L22 80 L30 100 Q20 102 16 94 Q10 80 16 66 Z" fill="#1B1B1B" />
      <ellipse cx="38" cy="73" rx="1.8" ry="2.6" fill={INK} />
      <ellipse cx="38" cy="87" rx="1.8" ry="2.6" fill={INK} />
      <path d="M45 76 Q47 80 45 84" stroke={BONE} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
}

/** One hand seen from above, heel at (0,0), fingers pointing down (away from the rescuer). */
function Hand({ dx = 0, dy = 0, fill = RESCUER }: { dx?: number; dy?: number; fill?: string }) {
  return (
    <g transform={`translate(${dx} ${dy})`}>
      <rect x="-12" y="-12" width="24" height="22" rx="9" fill={fill} stroke={RESCUER_EDGE} strokeWidth="1" />
      {[-9, -3, 3, 9].map((x, i) => (
        <rect key={x} x={x - 2.6} y="6" width="5.2" height={i === 0 || i === 3 ? 12 : 15} rx="2.6" fill={fill} stroke={RESCUER_EDGE} strokeWidth="0.8" />
      ))}
      <rect x="-17" y="-6" width="6" height="12" rx="3" fill={fill} stroke={RESCUER_EDGE} strokeWidth="0.8" transform="rotate(-20 -14 0)" />
    </g>
  );
}

function Arms({ two }: { two: boolean }) {
  // Straight arms coming down from the rescuer kneeling beside the chest (the top of the picture).
  return (
    <g>
      <path d={`M${TX - 15} -70 L${TX - 8} ${TY - 10} L${TX - 1} ${TY - 10} L${TX - 2} -70 Z`} fill={RESCUER} />
      {two ? <path d={`M${TX + 2} -70 L${TX + 1} ${TY - 10} L${TX + 8} ${TY - 10} L${TX + 15} -70 Z`} fill={RESCUER} /> : null}
      <path d={`M${TX - 18} -70 L${TX - 12} ${TY - 34} L${TX + (two ? 12 : 0)} ${TY - 34} L${TX + (two ? 18 : 2)} -70 Z`} fill={SLEEVE} />
    </g>
  );
}

function Hands({ mode }: { mode: Mode }) {
  if (mode === 'infant') {
    // Two fingers just below the nipple line.
    return (
      <g>
        <path d={`M${TX - 14} -70 L${TX - 8} ${TY - 18} L${TX + 8} ${TY - 18} L${TX + 14} -70 Z`} fill={SLEEVE} />
        <rect x={TX - 10} y={TY - 22} width="20" height="14" rx="6" fill={RESCUER} stroke={RESCUER_EDGE} strokeWidth="1" />
        <rect x={TX - 5.5} y={TY - 10} width="5" height="13" rx="2.5" fill={RESCUER} stroke={RESCUER_EDGE} strokeWidth="0.8" />
        <rect x={TX + 0.5} y={TY - 10} width="5" height="13" rx="2.5" fill={RESCUER} stroke={RESCUER_EDGE} strokeWidth="0.8" />
      </g>
    );
  }
  const two = mode === 'adult';
  return (
    <g>
      <Arms two={two} />
      <Hand dx={TX} dy={TY - 2} />
      {two ? <Hand dx={TX + 1} dy={TY - 6} fill="#5A3416" /> : null}
    </g>
  );
}

const CAPTION: Record<Mode, string> = {
  adult: 'Two hands · 5–6 cm deep · 110 a minute',
  child: 'One hand · about 5 cm deep · 110 a minute',
  infant: 'Two fingers · about 4 cm deep · 110 a minute',
};

const LABEL: Record<Mode, string> = {
  adult: 'Heel of the hand on the lower half of the breastbone, between the nipples, other hand on top. Not the belly.',
  child: 'Heel of one hand on the lower half of the breastbone, between the nipples. Not the belly.',
  infant: 'Two fingers on the breastbone just below the nipple line. Not the belly.',
};

export function CprChest({ mode }: { mode: Mode }) {
  const s = mode === 'adult' ? 1 : mode === 'child' ? 0.86 : 0.74;
  const around = `translate(${TX} 80) scale(${s}) translate(${-TX} -80)`;
  return (
    <svg viewBox="0 0 240 168" role="img" aria-label={LABEL[mode]} className="h-auto w-full">
      <style>{`
        @keyframes nh-press { 0%,100% { transform: scale(1) } 45% { transform: scale(.9) } }
        @keyframes nh-ring { 0% { r: 9px; opacity: .9 } 100% { r: 20px; opacity: 0 } }
        @keyframes nh-give { 0%,100% { transform: scale(1) } 45% { transform: scale(.985) } }
        .nh-press { animation: nh-press ${PUSH} ease-in-out infinite; transform-origin: ${TX}px ${TY}px }
        .nh-ring { animation: nh-ring ${PUSH} ease-out infinite }
        .nh-give { animation: nh-give ${PUSH} ease-in-out infinite; transform-origin: ${TX}px 80px }
        @media (prefers-reduced-motion: reduce) { .nh-press, .nh-ring, .nh-give { animation: none } }
      `}</style>
      <rect x="0" y="0" width="240" height="168" rx="16" fill="#EEF4F0" />
      <g transform={around}>
        <g className="nh-give">
          <Body baby={mode === 'infant'} />
        </g>
        <circle className="nh-ring" cx={TX} cy={TY} r="9" fill="none" stroke={RED} strokeWidth="2.5" />
        <g className="nh-press">
          <Hands mode={mode} />
        </g>
      </g>
      {/* labels */}
      <g fontSize="9" fontWeight="700" fill={INK}>
        <text x="236" y="16" textAnchor="end">Middle of the chest</text>
        <path d="M200 19 Q150 30 122 62" stroke={INK} strokeWidth="1.2" fill="none" />
        <text x="236" y="146" textAnchor="end" fill={RED}>Not the belly</text>
        <path d="M200 139 Q176 120 164 94" stroke={RED} strokeWidth="1.2" fill="none" />
      </g>
      <text x="120" y="161" textAnchor="middle" fontSize="9.5" fill={INK}>{CAPTION[mode]}</text>
    </svg>
  );
}
