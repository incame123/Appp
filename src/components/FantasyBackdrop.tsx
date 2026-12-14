import React from 'react';
import { GAME_THEMES } from '../game/catalog';
import { ThemeId } from '../game/types';

const STARS = [
  { x: 46, y: 120, r: 1.6, o: 0.7 },
  { x: 112, y: 88, r: 1.2, o: 0.5 },
  { x: 210, y: 140, r: 1.4, o: 0.6 },
  { x: 324, y: 110, r: 1.8, o: 0.75 },
  { x: 392, y: 165, r: 1.3, o: 0.55 },
  { x: 64, y: 270, r: 1.5, o: 0.6 },
  { x: 148, y: 318, r: 1.1, o: 0.45 },
  { x: 288, y: 292, r: 1.7, o: 0.7 },
  { x: 368, y: 242, r: 1.2, o: 0.5 },
  { x: 96, y: 412, r: 1.9, o: 0.8 },
  { x: 244, y: 395, r: 1.3, o: 0.55 },
  { x: 38, y: 482, r: 1.4, o: 0.6 },
  { x: 186, y: 468, r: 1.6, o: 0.65 },
  { x: 312, y: 368, r: 1.2, o: 0.5 },
  { x: 404, y: 356, r: 1.8, o: 0.7 },
];

export function FantasyBackdrop({ themeId }: { themeId: ThemeId }) {
  const theme = GAME_THEMES[themeId] ?? GAME_THEMES.midnight;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
      style={{
        background: `linear-gradient(180deg, ${theme.bgTop} 0%, ${theme.bgMid} 54%, ${theme.bgBottom} 100%)`,
      }}
    >
      {/* Soft twilight radial glow behind castle and launcher */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 42% at 50% 62%, rgba(56, 189, 248, 0.22) 0%, rgba(14, 165, 233, 0.04) 58%, transparent 100%)',
        }}
      />

      {/* Full-bleed Fantasy Twilight Scenery (Stars, Moonlit Clouds, Castle Silhouette, Hills) */}
      <svg
        viewBox="0 0 440 800"
        preserveAspectRatio="xMidYMax slice"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id="cloudGradL" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.12" />
          </linearGradient>
          <linearGradient id="cloudBright" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#BFDBFE" stopOpacity="0.52" />
            <stop offset="65%" stopColor="#3B82F6" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#172554" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="hillFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#091B57" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="hillNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#163996" />
            <stop offset="100%" stopColor="#071647" />
          </linearGradient>
          <linearGradient id="castleWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4F79F5" />
            <stop offset="100%" stopColor="#1D3A9C" />
          </linearGradient>
          <linearGradient id="castleRoof" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#172554" />
          </linearGradient>
          <linearGradient id="bushGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22C55E" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#0F5D6B" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#071947" />
          </linearGradient>
          <radialGradient id="windowGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="65%" stopColor={theme.castleGlow} />
            <stop offset="100%" stopColor="#D97706" />
          </radialGradient>
        </defs>

        {/* Soft Starry Swirl Arc */}
        <path
          d="M -20 510 Q 150 400 310 475 T 470 430"
          fill="none"
          stroke="#93C5FD"
          strokeOpacity="0.12"
          strokeWidth="26"
          strokeLinecap="round"
        />

        {/* Distant Twinkling Stars */}
        {STARS.map((st, idx) => (
          <g key={idx} opacity={st.o}>
            <circle cx={st.x} cy={st.y} r={st.r * 2.2} fill="#93C5FD" opacity="0.22" />
            <circle cx={st.x} cy={st.y} r={st.r} fill="#E0F2FE" />
          </g>
        ))}

        {/* Left Billowing Moonlit Clouds */}
        <g>
          <circle cx="16" cy="520" r="64" fill="url(#cloudGradL)" />
          <circle cx="72" cy="542" r="54" fill="url(#cloudGradL)" />
          <circle cx="122" cy="574" r="46" fill="url(#cloudGradL)" />
          <circle cx="48" cy="596" r="68" fill="url(#cloudBright)" />
          <circle cx="106" cy="616" r="50" fill="url(#cloudBright)" />
          <circle cx="-8" cy="614" r="62" fill="url(#cloudBright)" />
        </g>

        {/* Right Soft Clouds */}
        <g>
          <circle cx="428" cy="618" r="58" fill="url(#cloudBright)" />
          <circle cx="378" cy="642" r="44" fill="url(#cloudGradL)" />
        </g>

        {/* Distant Moonlit Hills */}
        <path
          d="M 160 660 Q 290 548 450 584 L 450 800 L 160 800 Z"
          fill="url(#hillFar)"
        />
        <path
          d="M -10 640 Q 120 606 238 648 Q 345 612 450 644 L 450 800 L -10 800 Z"
          fill="url(#hillNear)"
        />

        {/* Enchanted Fairytale Castle Silhouette on Right Hill */}
        <g transform="translate(294, 422)">
          {/* Soft aura behind castle */}
          <ellipse cx="64" cy="112" rx="72" ry="64" fill="#60A5FA" opacity="0.14" />

          {/* Far Left Turret */}
          <rect x="6" y="106" width="22" height="60" rx="2" fill="url(#castleWall)" />
          <polygon points="3,108 17,74 31,108" fill="url(#castleRoof)" />
          <rect x="14" y="122" width="6" height="11" rx="3" fill="url(#windowGlow)" />

          {/* Mid-Left Spire */}
          <rect x="30" y="72" width="26" height="94" rx="2" fill="url(#castleWall)" />
          <polygon points="26,74 43,32 60,74" fill="url(#castleRoof)" />
          <rect x="40" y="92" width="6" height="12" rx="3" fill="url(#windowGlow)" />
          <rect x="40" y="114" width="6" height="12" rx="3" fill="url(#windowGlow)" />

          {/* Main Central Keep & Glowing Castle Gate */}
          <rect x="48" y="96" width="48" height="72" rx="2" fill="url(#castleWall)" />
          <polygon points="44,98 72,62 100,98" fill="url(#castleRoof)" />
          {/* Warm glowing arched entrance */}
          <path
            d="M 63 166 L 63 136 Q 72 124 81 136 L 81 166 Z"
            fill="url(#windowGlow)"
          />
          <rect x="69" y="104" width="6" height="10" rx="3" fill="url(#windowGlow)" />

          {/* Tall Right Royal Spire */}
          <rect x="86" y="48" width="28" height="118" rx="2" fill="url(#castleWall)" />
          <polygon points="81,50 100,0 119,50" fill="url(#castleRoof)" />
          <rect x="97" y="68" width="6" height="13" rx="3" fill="url(#windowGlow)" />
          <rect x="97" y="94" width="6" height="13" rx="3" fill="url(#windowGlow)" />

          {/* Far Right Tower */}
          <rect x="112" y="92" width="22" height="74" rx="2" fill="url(#castleWall)" />
          <polygon points="109,94 123,60 137,94" fill="url(#castleRoof)" />
          <rect x="120" y="112" width="6" height="11" rx="3" fill="url(#windowGlow)" />
        </g>

        {/* Soft Glowing Winding Path down from Castle */}
        <path
          d="M 362 588 Q 338 618 352 652"
          fill="none"
          stroke="#93C5FD"
          strokeOpacity="0.22"
          strokeWidth="12"
          strokeLinecap="round"
        />

        {/* Lush Twilight Foliage Framing Lower Corners */}
        <g>
          <circle cx="14" cy="656" r="34" fill="url(#bushGrad)" />
          <circle cx="48" cy="672" r="28" fill="url(#bushGrad)" />
          <circle cx="76" cy="686" r="20" fill="url(#bushGrad)" />

          <circle cx="426" cy="658" r="32" fill="url(#bushGrad)" />
          <circle cx="394" cy="674" r="26" fill="url(#bushGrad)" />
          <circle cx="366" cy="688" r="18" fill="url(#bushGrad)" />
        </g>

        {/* Darkening Lower Ground Wash for Bottom Power-Up Legibility */}
        <rect x="0" y="676" width="440" height="124" fill="#051238" fillOpacity="0.72" />
      </svg>
    </div>
  );
}
