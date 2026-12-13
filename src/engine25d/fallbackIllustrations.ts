/**
 * Ultra-lightweight inline SVG data URIs.
 * All 28 character & animal standees ship as pre-cropped transparent WebP sprites
 * in `public/assets/sprites/`, so only the foreground wooden hay trough prop
 * requires an inline SVG illustration.
 */

function toSvgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export const FALLBACK_EMPTY_SVG = toSvgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="22" fill="#e2e8f0" opacity="0.5"/></svg>`,
);

/**
 * Storybook Wooden Ranch Hay Trough filled with lush fresh green grass
 */
export const FALLBACK_HORSE_TROUGH_SVG = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200">
  <defs>
    <linearGradient id="woodTop" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#b97b42"/>
      <stop offset="100%" stop-color="#8b5426"/>
    </linearGradient>
    <linearGradient id="woodDark" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#7c481e"/>
      <stop offset="100%" stop-color="#583112"/>
    </linearGradient>
    <linearGradient id="grassMound" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#86efac"/>
      <stop offset="55%" stop-color="#4ade80"/>
      <stop offset="100%" stop-color="#16a34a"/>
    </linearGradient>
  </defs>
  <rect x="44" y="132" width="22" height="58" rx="6" fill="url(#woodDark)" stroke="#47260d" stroke-width="3"/>
  <rect x="254" y="132" width="22" height="58" rx="6" fill="url(#woodDark)" stroke="#47260d" stroke-width="3"/>
  <path d="M44 96 C62 46 116 32 162 44 C206 28 262 48 276 96 Z" fill="url(#grassMound)" stroke="#15803d" stroke-width="3"/>
  <g stroke="#22c55e" stroke-width="5" stroke-linecap="round" fill="none">
    <path d="M88 70 Q76 42 64 36"/>
    <path d="M124 58 Q122 28 110 20"/>
    <path d="M164 56 Q168 24 182 18"/>
    <path d="M206 60 Q222 32 238 28"/>
    <path d="M238 74 Q256 54 270 52"/>
  </g>
  <polygon points="26,88 294,88 272,150 48,150" fill="url(#woodTop)" stroke="#4e2a0e" stroke-width="4" stroke-linejoin="round"/>
  <line x1="36" y1="112" x2="284" y2="112" stroke="#613614" stroke-width="3.5"/>
  <line x1="42" y1="132" x2="278" y2="132" stroke="#613614" stroke-width="3.5"/>
  <rect x="20" y="80" width="280" height="16" rx="7" fill="#cc8d4e" stroke="#4e2a0e" stroke-width="3.5"/>
  <g fill="#47260d">
    <circle cx="52" cy="100" r="3.5"/>
    <circle cx="268" cy="100" r="3.5"/>
    <circle cx="58" cy="140" r="3.5"/>
    <circle cx="262" cy="140" r="3.5"/>
  </g>
</svg>
`);
