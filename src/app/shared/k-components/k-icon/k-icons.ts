/**
 * Set de íconos propio (SVG 24×24, trazo 2, extremos redondeados).
 * Se dibujan inline: ninguna fuente ni CDN externo (§3).
 */

/** Círculo como path. */
function c(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
}

/** Rectángulo con radio como path. */
function r(x: number, y: number, w: number, h: number, rx = 0): string {
  if (!rx) return `M${x} ${y}h${w}v${h}h${-w}Z`;
  return (
    `M${x + rx} ${y}h${w - 2 * rx}a${rx} ${rx} 0 0 1 ${rx} ${rx}v${h - 2 * rx}` +
    `a${rx} ${rx} 0 0 1 ${-rx} ${rx}h${-(w - 2 * rx)}a${rx} ${rx} 0 0 1 ${-rx} ${-rx}` +
    `v${-(h - 2 * rx)}a${rx} ${rx} 0 0 1 ${rx} ${-rx}Z`
  );
}

export const K_ICONS = {
  sun: [
    c(12, 12, 4),
    'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41',
  ],
  moon: ['M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z'],
  check: ['M20 6 9 17l-5-5'],
  x: ['M18 6 6 18M6 6l12 12'],
  'chevron-down': ['m6 9 6 6 6-6'],
  'chevron-up': ['m18 15-6-6-6 6'],
  'chevron-left': ['m15 18-6-6 6-6'],
  'chevron-right': ['m9 18 6-6-6-6'],
  info: [c(12, 12, 10), 'M12 16v-4M12 8h.01'],
  'alert-triangle': [
    'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z',
    'M12 9v4M12 17h.01',
  ],
  'alert-circle': [c(12, 12, 10), 'M12 8v4M12 16h.01'],
  'check-circle': [c(12, 12, 10), 'm9 12 2 2 4-4'],
  'x-circle': [c(12, 12, 10), 'm15 9-6 6M9 9l6 6'],
  clock: [c(12, 12, 10), 'M12 6v6l4 2'],
  'log-in': ['M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4', 'm10 17 5-5-5-5', 'M15 12H3'],
  'log-out': ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'm16 17 5-5-5-5', 'M21 12H9'],
  coffee: [
    'M17 8h1a4 4 0 1 1 0 8h-1',
    'M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z',
    'M6 2v2M10 2v2M14 2v2',
  ],
  user: [c(12, 8, 4), 'M4 21a8 8 0 0 1 16 0'],
  users: [
    c(9, 8, 4),
    'M2 21a7 7 0 0 1 14 0',
    'M16 3.13a4 4 0 0 1 0 7.75',
    'M22 21a7 7 0 0 0-4-6.3',
  ],
  menu: ['M4 6h16M4 12h16M4 18h16'],
  mail: [r(2, 4, 20, 16, 2), 'm22 7-10 6L2 7'],
  message: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z'],
  'shield-check': ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z', 'm9 12 2 2 4-4'],
  search: [c(11, 11, 8), 'm21 21-4.3-4.3'],
  plus: ['M12 5v14M5 12h14'],
  download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'm7 10 5 5 5-5', 'M12 15V3'],
  refresh: ['M21 12a9 9 0 1 1-2.64-6.36L21 8', 'M21 3v5h-5'],
  eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z', c(12, 12, 3)],
  'eye-off': [
    'M3 3l18 18',
    'M10.58 10.58a2 2 0 0 0 2.83 2.83',
    'M9.88 5.09A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.06 3.94',
    'M6.61 6.61A17.4 17.4 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.39-1.61',
  ],
  calendar: [r(3, 4, 18, 18, 2), 'M16 2v4M8 2v4M3 10h18'],
  home: ['M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z'],
  sliders: ['M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6'],
  'file-text': [
    'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z',
    'M14 2v6h6',
    'M16 13H8M16 17H8M10 9H8',
  ],
  list: ['M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01'],
  hash: ['M4 9h16M4 15h16M10 3 8 21M16 3l-2 18'],
  trash: ['M3 6h18', 'M8 6V4h8v2', 'm19 6-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6'],
  edit: ['M12 20h9', 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z'],
  dashboard: [r(3, 3, 7, 9, 1), r(14, 3, 7, 5, 1), r(14, 12, 7, 9, 1), r(3, 16, 7, 5, 1)],
  grid: [r(3, 3, 7, 7, 1), r(14, 3, 7, 7, 1), r(14, 14, 7, 7, 1), r(3, 14, 7, 7, 1)],
  send: ['m22 2-7 20-4-9-9-4Z', 'M22 2 11 13'],
  lock: [r(3, 11, 18, 11, 2), 'M7 11V7a5 5 0 0 1 10 0v4'],
  key: [c(7.5, 15.5, 5.5), 'm21 2-9.6 9.6', 'm15.5 7.5 3 3L22 7l-3-3'],
  inbox: [
    'M22 12h-6l-2 3h-4l-2-3H2',
    'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z',
  ],
  'more-vertical': [c(12, 5, 1), c(12, 12, 1), c(12, 19, 1)],
  filter: ['M22 3H2l8 9.46V19l4 2v-8.54Z'],
  link: [
    'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71',
    'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71',
  ],
  terminal: ['m4 17 6-6-6-6', 'M12 19h8'],
  wand: [
    'M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M15 9h.01M17.8 6.2 19 5',
    'm3 21 9-9M12.2 6.2 11 5',
  ],
  activity: ['M22 12h-4l-3 9L9 3l-3 9H2'],
  copy: [r(9, 9, 13, 13, 2), 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'],
  briefcase: [r(2, 7, 20, 14, 2), 'M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16'],
} as const satisfies Record<string, readonly string[]>;

export type KIconName = keyof typeof K_ICONS;
