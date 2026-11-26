/**
 * Deterministic Local SVG Initials Avatar Generator
 * Works identically in browser React views and Node.js ESM backend routes
 * so fallback avatars never rely on external image CDNs.
 */

const PALETTES = {
  scholar: [
    ['#0c2240', '#1d4ed8', '#93c5fd'],
    ['#0f2938', '#0284c7', '#7dd3fc'],
    ['#162244', '#4338ca', '#a5b4fc'],
    ['#0c2e2c', '#0d9488', '#5eead4']
  ],
  faculty: [
    ['#2d1b06', '#d97706', '#fde68a'],
    ['#2a1810', '#ea580c', '#fed7aa']
  ],
  admin: [
    ['#1e1b4b', '#4f46e5', '#c7d2fe']
  ]
};

function hashSeed(input = '') {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function extractInitials(name = 'Aura Scholar') {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'AA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function generateInitialsAvatar(name = 'Aura Scholar', role = 'scholar') {
  const normalizedRole = String(role || '').toLowerCase();
  const bucket = normalizedRole.includes('faculty') || normalizedRole.includes('teacher')
    ? PALETTES.faculty
    : normalizedRole.includes('admin') || normalizedRole.includes('director')
    ? PALETTES.admin
    : PALETTES.scholar;

  const [bgStart, bgEnd, textFill] = bucket[hashSeed(String(name || 'Aura')) % bucket.length];
  const initials = extractInitials(name);

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0%" stop-color="${bgStart}"/>` +
    `<stop offset="100%" stop-color="${bgEnd}"/>` +
    `</linearGradient></defs>` +
    `<rect width="120" height="120" rx="60" fill="url(#g)"/>` +
    `<circle cx="60" cy="60" r="56" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2"/>` +
    `<text x="60" y="62" text-anchor="middle" dominant-baseline="central" ` +
    `font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="42" font-weight="700" ` +
    `letter-spacing="1" fill="${textFill}">${initials}</text>` +
    `</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function getSafeAvatar(avatar, name = 'Aura Scholar', role = 'scholar') {
  if (typeof avatar === 'string') {
    const trimmed = avatar.trim();
    if (trimmed && !trimmed.includes('images.unsplash.com')) {
      return trimmed;
    }
  }
  return generateInitialsAvatar(name, role);
}
