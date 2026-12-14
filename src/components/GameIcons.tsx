import React from 'react';
import { BUBBLE_COLORS, CANNON_SKINS } from '../game/catalog';
import { BoosterType, BubbleColor, BubbleSkinId, CannonSkinId } from '../game/types';

export function GameLogoSvg({ className = 'w-72 h-auto' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 156"
      className={className}
      role="img"
      aria-label="Bubble Shooter"
    >
      <defs>
        <linearGradient id="logoBlue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#93E9FF" />
          <stop offset="50%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id="logoGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="52%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <radialGradient id="orbRed" cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="45%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#9F1239" />
        </radialGradient>
        <radialGradient id="orbAqua" cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="45%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#075985" />
        </radialGradient>
        <radialGradient id="orbGold" cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
        <radialGradient id="orbGreen" cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#BBF7D0" />
          <stop offset="45%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#166534" />
        </radialGradient>
        <radialGradient id="orbPurple" cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#E9D5FF" />
          <stop offset="45%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#6B21A8" />
        </radialGradient>
        <filter id="logoShadow" x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="#050B24" floodOpacity="0.65" />
        </filter>
      </defs>

      {/* Decorative Bubble Cluster Crown */}
      <g filter="url(#logoShadow)">
        <circle cx="52" cy="40" r="18" fill="url(#orbRed)" />
        <ellipse cx="46" cy="33" rx="6" ry="3.5" transform="rotate(-25 46 33)" fill="#FFFFFF" opacity="0.65" />

        <circle cx="308" cy="42" r="20" fill="url(#orbPurple)" />
        <ellipse cx="301" cy="34" rx="6.5" ry="3.8" transform="rotate(-25 301 34)" fill="#FFFFFF" opacity="0.65" />

        <circle cx="86" cy="24" r="12" fill="url(#orbGold)" />
        <ellipse cx="82" cy="20" rx="4" ry="2.2" transform="rotate(-25 82 20)" fill="#FFFFFF" opacity="0.7" />

        <circle cx="272" cy="24" r="13" fill="url(#orbGreen)" />
        <ellipse cx="268" cy="20" rx="4.2" ry="2.4" transform="rotate(-25 268 20)" fill="#FFFFFF" opacity="0.7" />

        <circle cx="32" cy="80" r="11" fill="url(#orbAqua)" />
        <ellipse cx="29" cy="76" rx="3.5" ry="2" transform="rotate(-25 29 76)" fill="#FFFFFF" opacity="0.7" />

        <circle cx="332" cy="84" r="10" fill="url(#orbGold)" />
        <ellipse cx="329" cy="81" rx="3" ry="1.8" transform="rotate(-25 329 81)" fill="#FFFFFF" opacity="0.7" />
      </g>

      {/* BUBBLE wordmark */}
      <g filter="url(#logoShadow)">
        <text
          x="180"
          y="78"
          textAnchor="middle"
          fontFamily="Fredoka, system-ui, sans-serif"
          fontWeight="700"
          fontSize="58"
          letterSpacing="2"
          fill="url(#logoBlue)"
          stroke="#0A1845"
          strokeWidth="10"
          paintOrder="stroke fill"
        >
          BUBBLE
        </text>
        <text
          x="180"
          y="78"
          textAnchor="middle"
          fontFamily="Fredoka, system-ui, sans-serif"
          fontWeight="700"
          fontSize="58"
          letterSpacing="2"
          fill="none"
          stroke="#E0F7FF"
          strokeWidth="1.5"
          opacity="0.55"
        >
          BUBBLE
        </text>
      </g>

      {/* SHOOTER wordmark */}
      <g filter="url(#logoShadow)">
        <text
          x="180"
          y="132"
          textAnchor="middle"
          fontFamily="Fredoka, system-ui, sans-serif"
          fontWeight="700"
          fontSize="48"
          letterSpacing="3.5"
          fill="url(#logoGold)"
          stroke="#0A1845"
          strokeWidth="9"
          paintOrder="stroke fill"
        >
          SHOOTER
        </text>
        <text
          x="180"
          y="132"
          textAnchor="middle"
          fontFamily="Fredoka, system-ui, sans-serif"
          fontWeight="700"
          fontSize="48"
          letterSpacing="3.5"
          fill="none"
          stroke="#FEF9C3"
          strokeWidth="1.2"
          opacity="0.6"
        >
          SHOOTER
        </text>
      </g>
    </svg>
  );
}

export function CoinIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <circle cx="14" cy="14" r="12.5" fill="#B45309" />
      <circle cx="14" cy="13.2" r="11" fill="#FACC15" />
      <circle cx="14" cy="13.2" r="8.2" fill="#F59E0B" />
      <path
        d="M14 7.8l1.6 3.5 3.8.5-2.8 2.6.7 3.8-3.3-1.8-3.3 1.8.7-3.8-2.8-2.6 3.8-.5z"
        fill="#FEF9C3"
      />
      <ellipse cx="10.2" cy="8.2" rx="3" ry="1.4" transform="rotate(-30 10.2 8.2)" fill="#FFFFFF" opacity="0.65" />
    </svg>
  );
}

export function StarIcon({
  filled,
  className = 'w-6 h-6',
}: {
  filled: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M16 3.2l3.8 7.8 8.6 1.2-6.2 6 1.5 8.5L16 22.6 8.3 26.7l1.5-8.5-6.2-6 8.6-1.2z"
        fill={filled ? '#FACC15' : '#1B2D63'}
        stroke={filled ? '#B45309' : '#354E96'}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M16 6.2l2.3 4.8 5.2.8-3.8 3.6.5 3.1-4.2-2.2"
          fill="#FEF9C3"
          opacity="0.45"
        />
      )}
    </svg>
  );
}

export function BubblePreviewSvg({
  color,
  skin = 'classic',
  size = 40,
}: {
  color: BubbleColor;
  skin?: BubbleSkinId;
  size?: number;
}) {
  const spec = BUBBLE_COLORS[color];
  const gradId = `bp-${color}-${skin}-${size}`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <radialGradient id={gradId} cx="34%" cy="28%" r="68%">
          <stop offset="0%" stopColor={skin === 'candy' ? '#FFFFFF' : spec.light} />
          <stop offset="48%" stopColor={spec.base} />
          <stop offset="100%" stopColor={spec.dark} />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill={`url(#${gradId})`} stroke={spec.rim} strokeWidth={skin === 'crystal' ? '2.4' : '1.4'} strokeOpacity="0.65" />
      {skin === 'crystal' && (
        <polygon
          points="24,8 37,16 37,32 24,40 11,32 11,16"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.4"
          opacity="0.45"
        />
      )}
      {skin === 'starlight' && (
        <path
          d="M24 14l2.4 6.6L33 23l-6.6 2.4L24 32l-2.4-6.6L15 23l6.6-2.4z"
          fill="#FFFFFF"
          opacity="0.72"
        />
      )}
      <ellipse cx="17" cy="15" rx="6.2" ry="3.4" transform="rotate(-28 17 15)" fill="#FFFFFF" opacity={skin === 'candy' ? '0.82' : '0.68'} />
      <circle cx="13" cy="22" r="2" fill="#FFFFFF" opacity="0.42" />
    </svg>
  );
}

export function CannonPreviewSvg({
  skinId,
  size = 56,
}: {
  skinId: CannonSkinId;
  size?: number;
}) {
  const skin = CANNON_SKINS.find((s) => s.id === skinId) ?? CANNON_SKINS[0];
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {/* Barrel */}
      <rect x="24" y="10" width="16" height="26" rx="7" fill={skin.primary} stroke="#0A1438" strokeWidth="3" />
      <rect x="27" y="12" width="5" height="20" rx="2.5" fill={skin.accent} opacity="0.65" />
      {/* Ring */}
      <rect x="21" y="15" width="22" height="6" rx="3" fill={skin.secondary} stroke="#0A1438" strokeWidth="2" />
      {/* Turret Base */}
      <circle cx="32" cy="42" r="15" fill={skin.secondary} stroke="#0A1438" strokeWidth="3" />
      <circle cx="32" cy="40" r="10.5" fill={skin.primary} />
      <circle cx="29" cy="36" r="3.5" fill={skin.accent} opacity="0.7" />
    </svg>
  );
}

export function BoosterIcon({
  type,
  className = 'w-6 h-6',
}: {
  type: BoosterType;
  className?: string;
}) {
  if (type === 'aimGuide') {
    return (
      <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
        <circle cx="14" cy="14" r="10" fill="none" stroke="#38BDF8" strokeWidth="2.4" strokeDasharray="4 2.5" />
        <circle cx="14" cy="14" r="3.5" fill="#E0F2FE" />
        <path d="M14 2v4M14 22v4M2 14h4M22 14h4" stroke="#7DD3FC" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'rainbow') {
    return (
      <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="rbOrb" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F43F5E" />
            <stop offset="33%" stopColor="#FACC15" />
            <stop offset="66%" stopColor="#22C55E" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>
        <circle cx="14" cy="14" r="11" fill="url(#rbOrb)" stroke="#FFFFFF" strokeWidth="2" />
        <ellipse cx="10.5" cy="9.5" rx="3.5" ry="2" transform="rotate(-30 10.5 9.5)" fill="#FFFFFF" opacity="0.8" />
      </svg>
    );
  }
  if (type === 'fireball') {
    return (
      <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="bombBody" cx="35%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#64748B" />
            <stop offset="45%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
        </defs>
        {/* Fuse */}
        <path d="M17.5 8.5Q20.5 4.5 23.5 5.5" fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        {/* Fuse Spark */}
        <circle cx="24" cy="5.5" r="2.8" fill="#FEF08A" />
        <circle cx="24" cy="5.5" r="1.4" fill="#F97316" />
        {/* Cap */}
        <rect x="12.5" y="7.2" width="5" height="3" rx="1.2" fill="#475569" transform="rotate(18 15 8.5)" />
        {/* Glossy Bomb Sphere */}
        <circle cx="13" cy="16.5" r="8.8" fill="url(#bombBody)" stroke="#334155" strokeWidth="1.2" />
        <ellipse cx="9.8" cy="13" rx="2.8" ry="1.6" transform="rotate(-32 9.8 13)" fill="#FFFFFF" opacity="0.55" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <circle cx="14" cy="14" r="11" fill="#22C55E" stroke="#DCFCE7" strokeWidth="2" />
      <text
        x="14"
        y="18.5"
        textAnchor="middle"
        fontFamily="Fredoka, sans-serif"
        fontWeight="700"
        fontSize="12"
        fill="#FFFFFF"
      >
        +5
      </text>
    </svg>
  );
}
