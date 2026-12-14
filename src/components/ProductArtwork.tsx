export function DitaBrandMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="44" height="44" rx="14" fill="#2A1C16" />
      <circle cx="14.5" cy="15.5" r="4.5" fill="#F4B852" />
      <circle cx="29.5" cy="15.5" r="4.5" fill="#F4B852" />
      <circle cx="22" cy="24" r="10.5" fill="#FDF8F3" />
      <ellipse cx="22" cy="26.5" rx="4.6" ry="3.4" fill="#FCE2E1" />
      <circle cx="18.3" cy="22.4" r="1.4" fill="#2A1C16" />
      <circle cx="25.7" cy="22.4" r="1.4" fill="#2A1C16" />
      <ellipse cx="22" cy="25.2" rx="1.8" ry="1.2" fill="#2A1C16" />
      <path
        d="M27.5 11.5C29.8 9.2 33 10.6 32.2 13.6C31.7 15.3 29.5 15.8 27.9 15C27.1 13.7 26.8 12.2 27.5 11.5Z"
        fill="#F28482"
      />
    </svg>
  );
}

export function BearPayMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="20" fill="#F4B852" />
      <circle cx="20" cy="20" r="16.5" stroke="#2A1C16" strokeOpacity="0.14" strokeWidth="1.5" />
      <circle cx="13.5" cy="14" r="3.4" fill="#2A1C16" />
      <circle cx="26.5" cy="14" r="3.4" fill="#2A1C16" />
      <circle cx="20" cy="22" r="8.8" fill="#2A1C16" />
      <text
        x="20"
        y="25.6"
        textAnchor="middle"
        fill="#FDF8F3"
        fontFamily="Fraunces, Georgia, serif"
        fontSize="12"
        fontWeight="700"
      >
        B
      </text>
    </svg>
  );
}

export function WallpaperPackArtwork() {
  return (
    <svg
      viewBox="0 0 560 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full object-cover"
      role="img"
      aria-label="Ilustrasi Dita Aesthetic Wallpaper Pack HD"
    >
      <defs>
        <linearGradient id="wpCanvas" x1="0" y1="0" x2="560" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDF4EE" />
          <stop offset="52%" stopColor="#FCE7E3" />
          <stop offset="100%" stopColor="#F9DFC7" />
        </linearGradient>
        <linearGradient id="wpSun" x1="280" y1="116" x2="280" y2="210" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F4B852" />
          <stop offset="100%" stopColor="#F28482" />
        </linearGradient>
        <filter id="softShadow" x="-15%" y="-15%" width="130%" height="135%">
          <feDropShadow dx="0" dy="16" stdDeviation="14" floodColor="#2A1C16" floodOpacity="0.14" />
        </filter>
      </defs>

      <rect width="560" height="400" fill="url(#wpCanvas)" />

      {/* Organic studio backdrop shapes */}
      <circle cx="84" cy="76" r="78" fill="#F4B852" fillOpacity="0.16" />
      <circle cx="486" cy="330" r="106" fill="#F28482" fillOpacity="0.16" />
      <path
        d="M36 334C108 286 196 364 294 336C386 310 462 362 536 320"
        stroke="#2A1C16"
        strokeOpacity="0.06"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Left tilted phone preview (Honey Cloud) */}
      <g transform="translate(86 84) rotate(-8)" filter="url(#softShadow)">
        <rect width="126" height="242" rx="24" fill="#2A1C16" />
        <rect x="6" y="6" width="114" height="230" rx="19" fill="#FFF3DC" />
        <rect x="44" y="13" width="38" height="6" rx="3" fill="#2A1C16" fillOpacity="0.18" />
        <circle cx="88" cy="58" r="20" fill="#F4B852" fillOpacity="0.6" />
        <path d="M6 172 Q40 148 72 168 T120 164 L120 236 L6 236 Z" fill="#FDF8F3" />
        <circle cx="50" cy="116" r="8" fill="#C98D5B" />
        <circle cx="76" cy="116" r="8" fill="#C98D5B" />
        <circle cx="63" cy="131" r="20" fill="#DDA16E" />
        <ellipse cx="63" cy="136" rx="9" ry="7" fill="#FDF8F3" />
        <circle cx="56" cy="128" r="2.2" fill="#2A1C16" />
        <circle cx="70" cy="128" r="2.2" fill="#2A1C16" />
        <ellipse cx="63" cy="134" rx="2.8" ry="2" fill="#2A1C16" />
        <text x="63" y="206" textAnchor="middle" fill="#2A1C16" fontFamily="Fraunces, Georgia, serif" fontSize="10">
          honey cloud
        </text>
      </g>

      {/* Right tilted phone preview (Cocoa Night) */}
      <g transform="translate(348 76) rotate(8)" filter="url(#softShadow)">
        <rect width="126" height="242" rx="24" fill="#2A1C16" />
        <rect x="6" y="6" width="114" height="230" rx="19" fill="#35231D" />
        <rect x="44" y="13" width="38" height="6" rx="3" fill="#FDF8F3" fillOpacity="0.24" />
        <circle cx="64" cy="84" r="26" fill="#F4B852" />
        <circle cx="73" cy="77" r="22" fill="#35231D" />
        <circle cx="32" cy="56" r="2" fill="#FDF8F3" />
        <circle cx="96" cy="118" r="2" fill="#F28482" />
        <circle cx="38" cy="136" r="1.8" fill="#F4B852" />
        <rect x="22" y="156" width="82" height="46" rx="14" fill="#FDF8F3" fillOpacity="0.1" />
        <text x="63" y="183" textAnchor="middle" fill="#FDF8F3" fontFamily="Fraunces, Georgia, serif" fontSize="10">
          cocoa moon
        </text>
      </g>

      {/* Center hero phone mockup (Morning Cream Arch) */}
      <g transform="translate(204 42)" filter="url(#softShadow)">
        <rect width="152" height="314" rx="30" fill="#2A1C16" />
        <rect x="7" y="7" width="138" height="300" rx="24" fill="#FDF8F3" />
        <rect x="53" y="15" width="46" height="7" rx="3.5" fill="#2A1C16" />

        {/* Clock preview */}
        <text
          x="76"
          y="58"
          textAnchor="middle"
          fill="#2A1C16"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontSize="22"
          fontWeight="700"
          letterSpacing="-0.5"
        >
          09:41
        </text>
        <text
          x="76"
          y="72"
          textAnchor="middle"
          fill="#8C7165"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontSize="8"
          fontWeight="600"
        >
          DITA COLLECTION
        </text>

        {/* Arch & Bear illustration */}
        <path
          d="M24 276 V142 C24 106 47 86 76 86 C105 86 128 106 128 142 V276 Z"
          fill="#FCEBE5"
        />
        <circle cx="76" cy="144" r="30" fill="url(#wpSun)" />
        <circle cx="60" cy="204" r="10" fill="#D59A62" />
        <circle cx="92" cy="204" r="10" fill="#D59A62" />
        <circle cx="76" cy="222" r="24" fill="#E3AB75" />
        <ellipse cx="76" cy="228" rx="11" ry="8.5" fill="#FDF8F3" />
        <circle cx="68" cy="218" r="2.6" fill="#2A1C16" />
        <circle cx="84" cy="218" r="2.6" fill="#2A1C16" />
        <ellipse cx="76" cy="225" rx="3.4" ry="2.3" fill="#2A1C16" />
        <circle cx="60" cy="225" r="4" fill="#F28482" fillOpacity="0.48" />
        <circle cx="92" cy="225" r="4" fill="#F28482" fillOpacity="0.48" />
        <text
          x="76"
          y="264"
          textAnchor="middle"
          fill="#2A1C16"
          fontFamily="Fraunces, Georgia, serif"
          fontSize="11"
        >
          soft morning
        </text>
        <rect x="52" y="294" width="48" height="4" rx="2" fill="#2A1C16" fillOpacity="0.2" />
      </g>

      {/* Palette swatches pill */}
      <g transform="translate(36 332)">
        <rect width="128" height="36" rx="18" fill="#FFFFFF" fillOpacity="0.92" />
        <circle cx="24" cy="18" r="8" fill="#FDF8F3" stroke="#E5D5C5" />
        <circle cx="48" cy="18" r="8" fill="#F4B852" />
        <circle cx="72" cy="18" r="8" fill="#F28482" />
        <circle cx="96" cy="18" r="8" fill="#2A1C16" />
      </g>
    </svg>
  );
}

export function PlannerKitArtwork() {
  return (
    <svg
      viewBox="0 0 560 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full object-cover"
      role="img"
      aria-label="Ilustrasi Bear Couple Planner dan Sticker Kit"
    >
      <defs>
        <linearGradient id="plCanvas" x1="0" y1="0" x2="560" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF5E6" />
          <stop offset="55%" stopColor="#FBEBD6" />
          <stop offset="100%" stopColor="#F9DFDC" />
        </linearGradient>
        <filter id="tabletShadow" x="-12%" y="-12%" width="126%" height="130%">
          <feDropShadow dx="0" dy="16" stdDeviation="15" floodColor="#2A1C16" floodOpacity="0.14" />
        </filter>
      </defs>

      <rect width="560" height="400" fill="url(#plCanvas)" />
      <circle cx="488" cy="74" r="82" fill="#F4B852" fillOpacity="0.2" />
      <circle cx="64" cy="340" r="86" fill="#F28482" fillOpacity="0.15" />

      {/* Main Tablet Planner Mockup */}
      <g transform="translate(52 48)" filter="url(#tabletShadow)">
        <rect width="376" height="278" rx="28" fill="#2A1C16" />
        <rect x="10" y="10" width="356" height="258" rx="20" fill="#FDF8F3" />

        {/* Center binder rings */}
        <line x1="188" y1="22" x2="188" y2="256" stroke="#E8D8C8" strokeWidth="1.5" strokeDasharray="4 4" />
        <rect x="180" y="54" width="16" height="7" rx="3.5" fill="#F4B852" />
        <rect x="180" y="104" width="16" height="7" rx="3.5" fill="#F4B852" />
        <rect x="180" y="154" width="16" height="7" rx="3.5" fill="#F4B852" />
        <rect x="180" y="204" width="16" height="7" rx="3.5" fill="#F4B852" />

        {/* Left Page: Couple Weekly Header */}
        <text
          x="30"
          y="42"
          fill="#2A1C16"
          fontFamily="Fraunces, Georgia, serif"
          fontSize="14"
          fontWeight="700"
        >
          Weekly Bear Plan
        </text>
        <rect x="30" y="54" width="136" height="42" rx="12" fill="#FFFFFF" stroke="#EFE1D3" />
        <circle cx="46" cy="75" r="7" fill="#F28482" fillOpacity="0.3" />
        <rect x="60" y="68" width="64" height="5" rx="2.5" fill="#2A1C16" fillOpacity="0.7" />
        <rect x="60" y="79" width="88" height="4" rx="2" fill="#2A1C16" fillOpacity="0.2" />

        <rect x="30" y="106" width="136" height="42" rx="12" fill="#FFFFFF" stroke="#EFE1D3" />
        <circle cx="46" cy="127" r="7" fill="#F4B852" fillOpacity="0.45" />
        <rect x="60" y="120" width="76" height="5" rx="2.5" fill="#2A1C16" fillOpacity="0.7" />
        <rect x="60" y="131" width="72" height="4" rx="2" fill="#2A1C16" fillOpacity="0.2" />

        <rect x="30" y="158" width="136" height="86" rx="14" fill="#FFF1F0" stroke="#F7D3D1" />
        <text
          x="44"
          y="180"
          fill="#C95957"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontSize="9"
          fontWeight="700"
        >
          COUPLE SAVINGS
        </text>
        <rect x="44" y="194" width="108" height="8" rx="4" fill="#FFFFFF" />
        <rect x="44" y="194" width="78" height="8" rx="4" fill="#F28482" />
        <text
          x="44"
          y="224"
          fill="#2A1C16"
          fontFamily="JetBrains Mono, monospace"
          fontSize="11"
          fontWeight="700"
        >
          Target: B 250,00
        </text>

        {/* Right Page: Cute Bear Couple + Date Checklist */}
        <rect x="208" y="30" width="140" height="106" rx="16" fill="#FFF8EE" stroke="#F3E1C7" />
        {/* Honey bear */}
        <circle cx="248" cy="64" r="8" fill="#D5965C" />
        <circle cx="272" cy="64" r="8" fill="#D5965C" />
        <circle cx="260" cy="79" r="18" fill="#E3AA74" />
        <ellipse cx="260" cy="84" rx="8" ry="6" fill="#FDF8F3" />
        <circle cx="254" cy="76" r="2" fill="#2A1C16" />
        <circle cx="266" cy="76" r="2" fill="#2A1C16" />
        {/* Cocoa bear */}
        <circle cx="294" cy="64" r="8" fill="#684333" />
        <circle cx="318" cy="64" r="8" fill="#684333" />
        <circle cx="306" cy="79" r="18" fill="#7D523F" />
        <ellipse cx="306" cy="84" rx="8" ry="6" fill="#F4DEC8" />
        <circle cx="300" cy="76" r="2" fill="#FDF8F3" />
        <circle cx="312" cy="76" r="2" fill="#FDF8F3" />
        {/* Floating blush heart */}
        <path
          d="M283 62 C276 56 277 48 281.5 48 C283 48 283 50.5 283 51.5 C283 50.5 283 48 284.5 48 C289 48 290 56 283 62 Z"
          fill="#F28482"
        />
        <text
          x="278"
          y="120"
          textAnchor="middle"
          fill="#6E5950"
          fontFamily="Fraunces, Georgia, serif"
          fontSize="10"
        >
          bear couple notes
        </text>

        {/* Checklist lines */}
        <rect x="208" y="148" width="140" height="96" rx="16" fill="#FFFFFF" stroke="#EFE1D3" />
        <circle cx="226" cy="170" r="6" fill="#22C55E" />
        <path d="M223 170 L225.2 172.2 L229.4 167.8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="240" y="167" width="84" height="5" rx="2.5" fill="#2A1C16" fillOpacity="0.65" />

        <circle cx="226" cy="196" r="6" fill="#22C55E" />
        <path d="M223 196 L225.2 198.2 L229.4 193.8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="240" y="193" width="70" height="5" rx="2.5" fill="#2A1C16" fillOpacity="0.65" />

        <circle cx="226" cy="222" r="6" stroke="#DFCBB8" strokeWidth="2" />
        <rect x="240" y="219" width="90" height="5" rx="2.5" fill="#2A1C16" fillOpacity="0.25" />
      </g>

      {/* Floating Sticker Sheet Card on right */}
      <g transform="translate(384 156) rotate(6)" filter="url(#tabletShadow)">
        <rect width="140" height="196" rx="22" fill="#FFFFFF" stroke="#EFE1D3" strokeWidth="1.5" />
        <text
          x="70"
          y="28"
          textAnchor="middle"
          fill="#8C7165"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontSize="9"
          fontWeight="700"
          letterSpacing="1"
        >
          STICKER KIT
        </text>
        {/* 4 mini die-cut stickers */}
        <circle cx="44" cy="70" r="22" fill="#FCE7E6" />
        <path
          d="M44 79 C32 70 33 60 39.5 60 C42.5 60 44 63 44 65 C44 63 45.5 60 48.5 60 C55 60 56 70 44 79 Z"
          fill="#F28482"
        />

        <circle cx="96" cy="70" r="22" fill="#FEF1D2" />
        <circle cx="96" cy="70" r="12" fill="#F4B852" />
        <text x="96" y="74" textAnchor="middle" fill="#2A1C16" fontFamily="Fraunces, Georgia, serif" fontSize="12" fontWeight="700">
          B
        </text>

        <circle cx="44" cy="128" r="22" fill="#E9F9EF" />
        <path d="M36 128 L42 134 L53 122" stroke="#22C55E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />

        <circle cx="96" cy="128" r="22" fill="#F6ECE4" />
        <circle cx="88" cy="120" r="4.5" fill="#C98D5B" />
        <circle cx="104" cy="120" r="4.5" fill="#C98D5B" />
        <circle cx="96" cy="130" r="11" fill="#E3AA74" />
        <circle cx="92" cy="128" r="1.5" fill="#2A1C16" />
        <circle cx="100" cy="128" r="1.5" fill="#2A1C16" />

        <rect x="26" y="164" width="88" height="14" rx="7" fill="#FDF8F3" />
        <text x="70" y="174" textAnchor="middle" fill="#6E5950" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="8" fontWeight="600">
          6 Die-Cut SVG
        </text>
      </g>
    </svg>
  );
}
