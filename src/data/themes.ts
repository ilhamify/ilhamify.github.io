import {
  AspectRatioSpec,
  BackgroundCategory,
  BackgroundTheme,
  IslamicSubTopic,
  MotivationalSubTopic,
  TypographyPreset,
} from '../types/studio';

export const ASPECT_RATIOS: AspectRatioSpec[] = [
  { id: '1:1', label: '১:১ স্কয়ার', sublabel: '১০৮০ × ১০৮০', width: 1080, height: 1080 },
  { id: '4:5', label: '৪:৫ পোর্ট্রেট', sublabel: '১০৮০ × ১৩৫০', width: 1080, height: 1350 },
  { id: '9:16', label: '৯:১৬ স্টোরি', sublabel: '১০৮০ × ১৯২০', width: 1080, height: 1920 },
];

export const TYPOGRAPHY_PRESETS: TypographyPreset[] = [
  {
    id: 'anek',
    name: 'আনেক বাংলা (ডিফল্ট)',
    fontFamily: '"Anek Bangla", "Noto Sans Bengali", sans-serif',
    fontWeight: 500,
    lineHeightRatio: 1.52,
  },
  {
    id: 'serif',
    name: 'সাহিত্যিক সেরিফ',
    fontFamily: '"Noto Serif Bengali", "Tiro Bangla", serif',
    fontWeight: 600,
    lineHeightRatio: 1.48,
  },
  {
    id: 'hind',
    name: 'আধুনিক হিন্ড স্যান্স',
    fontFamily: '"Hind Siliguri", "Noto Sans Bengali", sans-serif',
    fontWeight: 600,
    lineHeightRatio: 1.46,
  },
  {
    id: 'baloo',
    name: 'বোল্ড ডিসপ্লে',
    fontFamily: '"Baloo Da 2", "Anek Bangla", "Noto Sans Bengali", sans-serif',
    fontWeight: 600,
    lineHeightRatio: 1.44,
  },
];

export const BACKGROUND_CATEGORIES: { id: 'all' | BackgroundCategory; label: string }[] = [
  { id: 'all', label: 'সবগুলো' },
  { id: 'solid', label: 'এক রঙা' },
  { id: 'gradient', label: 'গ্রেডিয়েন্ট' },
  { id: 'sky', label: 'আকাশ ও মেঘ' },
  { id: 'nature', label: 'প্রকৃতি' },
  { id: 'mosque', label: 'মিনিমাল মসজিদ' },
  { id: 'pattern', label: 'জ্যামিতিক নকশা' },
  { id: 'wisdom', label: 'মোটিভেশন ও জ্ঞান' },
];

export function getThemeBackgroundCss(theme: BackgroundTheme): string {
  const layers: string[] = [];

  if (theme.ambientHighlight) {
    const xPct = Math.round(theme.ambientHighlight.x * 100);
    const yPct = Math.round(theme.ambientHighlight.y * 100);
    layers.push(
      `radial-gradient(circle at ${xPct}% ${yPct}%, ${theme.ambientHighlight.color} 0%, transparent 65%)`
    );
  }

  if (theme.kind === 'solid' || theme.colors.length === 1) {
    if (layers.length === 0) {
      return theme.colors[0];
    }
    layers.push(`linear-gradient(180deg, ${theme.colors[0]}, ${theme.colors[0]})`);
    return layers.join(', ');
  }

  const colorStops = theme.colors
    .map((col, idx) => {
      const stop =
        theme.stops && theme.stops[idx] !== undefined
          ? Math.round(theme.stops[idx] * 100)
          : Math.round((idx / Math.max(1, theme.colors.length - 1)) * 100);
      return `${col} ${stop}%`;
    })
    .join(', ');

  if (theme.kind === 'radial') {
    const cx = Math.round((theme.ambientHighlight?.x ?? 0.35) * 100);
    const cy = Math.round((theme.ambientHighlight?.y ?? 0.3) * 100);
    layers.push(`radial-gradient(circle at ${cx}% ${cy}%, ${colorStops})`);
  } else {
    layers.push(`linear-gradient(${theme.angle ?? 145}deg, ${colorStops})`);
  }

  return layers.join(', ');
}

const INTERLEAVE_CATEGORY_ORDER: BackgroundCategory[] = [
  'gradient',
  'sky',
  'nature',
  'mosque',
  'pattern',
  'wisdom',
  'solid',
];

function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let state = (seed >>> 0) || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function interleaveNewAndExisting(items: BackgroundTheme[]): BackgroundTheme[] {
  const newer = items.filter((item) => item.isNew);
  const older = items.filter((item) => !item.isNew);
  if (newer.length === 0 || older.length === 0) return [...items];

  const mixed: BackgroundTheme[] = [];
  const maxLen = Math.max(newer.length, older.length);
  for (let i = 0; i < maxLen; i++) {
    if (newer[i]) mixed.push(newer[i]);
    if (older[i]) mixed.push(older[i]);
  }
  return mixed;
}

/**
 * "সবগুলো" ট্যাবের জন্য প্রতিটি ক্যাটাগরি থেকে পালাক্রমে (round-robin) ব্যাকগ্রাউন্ড সাজায়,
 * যাতে পুরোনো ও নতুন সব ক্যাটাগরির ব্যাকগ্রাউন্ড শুরু থেকেই মিশে দেখা যায়।
 */
export function getInterleavedThemes(themes: BackgroundTheme[], seed = 0): BackgroundTheme[] {
  const buckets = new Map<BackgroundCategory, BackgroundTheme[]>();
  for (const cat of INTERLEAVE_CATEGORY_ORDER) {
    buckets.set(cat, []);
  }

  for (const theme of themes) {
    const list = buckets.get(theme.category);
    if (list) {
      list.push(theme);
    } else {
      buckets.set(theme.category, [theme]);
    }
  }

  const orderedCategories =
    seed > 0 ? seededShuffle(INTERLEAVE_CATEGORY_ORDER, seed + 17) : INTERLEAVE_CATEGORY_ORDER;

  const queues = orderedCategories.map((cat, idx) => {
    const items = buckets.get(cat) ?? [];
    if (seed > 0) {
      return seededShuffle(items, seed + idx * 97);
    }
    return interleaveNewAndExisting(items);
  });

  const result: BackgroundTheme[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const q of queues) {
      const next = q.shift();
      if (next) {
        result.push(next);
        added = true;
      }
    }
  }

  return result;
}

export const BACKGROUND_THEMES: BackgroundTheme[] = [
  // ==================== গ্রেডিয়েন্ট ও প্রিমিয়াম ====================
  {
    id: 'emerald-night',
    name: 'গভীর পান্না রাত',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#042f2e', '#0f3d3e', '#021717'],
    angle: 145,
    textColor: '#f8fafc',
    mutedColor: '#99f6e4',
    accentColor: '#2dd4bf',
    glowColor: 'rgba(45, 212, 191, 0.22)',
    isDark: true,
  },
  {
    id: 'royal-emerald-teal',
    name: 'রয়্যাল পান্না ও টিল',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#061a1b', '#103536', '#264d4d', '#0c2728', '#041213'],
    stops: [0, 0.28, 0.56, 0.82, 1],
    angle: 140,
    ambientHighlight: {
      color: 'rgba(94, 234, 212, 0.20)',
      x: 0.28,
      y: 0.24,
      radius: 0.78,
    },
    textColor: '#f8fafc',
    mutedColor: '#bfe3e3',
    accentColor: '#5eead4',
    glowColor: 'rgba(78, 114, 114, 0.34)',
    isDark: true,
    isPremium: true,
  },
  {
    id: 'golden-night',
    name: 'স্বর্ণালী রাত',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#090807', '#17130d', '#241c10', '#120f0b', '#070605'],
    stops: [0, 0.3, 0.55, 0.8, 1],
    angle: 150,
    ambientHighlight: {
      color: 'rgba(218, 165, 32, 0.22)',
      x: 0.74,
      y: 0.22,
      radius: 0.75,
    },
    textColor: '#fbf9f5',
    mutedColor: '#ead49b',
    accentColor: '#eab308',
    glowColor: 'rgba(212, 175, 55, 0.24)',
    isDark: true,
    isPremium: true,
  },
  {
    id: 'midnight-indigo-glow',
    name: 'নিশীথ নীল আলো',
    category: 'gradient',
    kind: 'radial',
    colors: ['#18275c', '#0d173d', '#070d24', '#030612'],
    stops: [0, 0.36, 0.72, 1],
    ambientHighlight: {
      color: 'rgba(99, 102, 241, 0.20)',
      x: 0.35,
      y: 0.26,
      radius: 0.8,
    },
    textColor: '#f8fafc',
    mutedColor: '#c7d2fe',
    accentColor: '#818cf8',
    glowColor: 'rgba(99, 102, 241, 0.26)',
    isDark: true,
    isPremium: true,
  },
  {
    id: 'royal-plum-shadow',
    name: 'রাজকীয় বেগুনি ছায়া',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#12081e', '#28123f', '#1c1836', '#0e1320', '#090710'],
    stops: [0, 0.32, 0.6, 0.85, 1],
    angle: 145,
    ambientHighlight: {
      color: 'rgba(192, 132, 252, 0.18)',
      x: 0.7,
      y: 0.25,
      radius: 0.76,
    },
    textColor: '#faf7ff',
    mutedColor: '#e2d4fb',
    accentColor: '#d8b4fe',
    glowColor: 'rgba(168, 85, 247, 0.24)',
    isDark: true,
    isPremium: true,
  },
  {
    id: 'aurora-glow',
    name: 'অরোরার আভা',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#03181e', '#0a3a3a', '#0f524c', '#134e5e', '#041a22'],
    stops: [0, 0.25, 0.52, 0.78, 1],
    angle: 135,
    ambientHighlight: {
      color: 'rgba(45, 212, 191, 0.22)',
      x: 0.3,
      y: 0.2,
      radius: 0.82,
    },
    textColor: '#f0fdfa',
    mutedColor: '#a7f3d0',
    accentColor: '#2dd4bf',
    glowColor: 'rgba(45, 212, 191, 0.26)',
    isDark: true,
    isPremium: true,
  },
  {
    id: 'teal-velvet-signature',
    name: 'ইলহাম টিল ভেলভেট',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#132020', '#233a3a', '#395757', '#264040', '#111d1d'],
    stops: [0, 0.28, 0.54, 0.78, 1],
    angle: 145,
    ambientHighlight: {
      color: 'rgba(130, 178, 178, 0.20)',
      x: 0.5,
      y: 0.28,
      radius: 0.78,
    },
    textColor: '#ffffff',
    mutedColor: '#cce0e0',
    accentColor: '#7bc4c4',
    glowColor: 'rgba(78, 114, 114, 0.34)',
    isDark: true,
    isPremium: true,
  },
  {
    id: 'golden-dawn',
    name: 'সোনালি ভোর',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#fffaf1', '#fef1d6', '#fde3c3', '#fff4e0'],
    stops: [0, 0.35, 0.7, 1],
    angle: 140,
    ambientHighlight: {
      color: 'rgba(245, 158, 11, 0.14)',
      x: 0.75,
      y: 0.2,
      radius: 0.75,
    },
    textColor: '#23170e',
    mutedColor: '#6b4222',
    accentColor: '#b45309',
    glowColor: 'rgba(217, 119, 6, 0.15)',
    isDark: false,
    isPremium: true,
  },
  {
    id: 'mystic-rose-cream',
    name: 'মিস্টিক রোজ ও ক্রিম',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#fff8f9', '#fbeaf0', '#f3e7f7', '#fcf7f4'],
    stops: [0, 0.34, 0.68, 1],
    angle: 135,
    ambientHighlight: {
      color: 'rgba(219, 39, 119, 0.08)',
      x: 0.26,
      y: 0.24,
      radius: 0.72,
    },
    textColor: '#2c1522',
    mutedColor: '#6d3550',
    accentColor: '#9d174d',
    glowColor: 'rgba(190, 24, 93, 0.12)',
    isDark: false,
    isPremium: true,
  },
  {
    id: 'silver-moonlight',
    name: 'সিলভার মুনলাইট',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#f8fafc', '#ebf0f6', '#dde5ef', '#f3f6fa'],
    stops: [0, 0.35, 0.68, 1],
    angle: 145,
    ambientHighlight: {
      color: 'rgba(78, 114, 114, 0.10)',
      x: 0.72,
      y: 0.24,
      radius: 0.74,
    },
    textColor: '#0f172a',
    mutedColor: '#334155',
    accentColor: '#385454',
    glowColor: 'rgba(71, 85, 105, 0.14)',
    isDark: false,
    isPremium: true,
  },
  {
    id: 'ivory-sand-luxury',
    name: 'মুক্তা ও বালুকাবেলা',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#fcfaf6', '#f4ede1', '#ebe0cf', '#f9f6f0'],
    stops: [0, 0.35, 0.68, 1],
    angle: 145,
    ambientHighlight: {
      color: 'rgba(180, 134, 72, 0.12)',
      x: 0.3,
      y: 0.22,
      radius: 0.72,
    },
    textColor: '#1f1812',
    mutedColor: '#5c4938',
    accentColor: '#4E7272',
    glowColor: 'rgba(161, 121, 70, 0.14)',
    isDark: false,
    isPremium: true,
  },
  {
    id: 'obsidian-gold',
    name: 'কালো ও সোনালি',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#09090b', '#18181b', '#272014'],
    angle: 160,
    textColor: '#fafaf9',
    mutedColor: '#e7d5a8',
    accentColor: '#d4af37',
    glowColor: 'rgba(212, 175, 55, 0.20)',
    isDark: true,
  },
  {
    id: 'slate-mist',
    name: 'নীলচে স্লেট',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#0f172a', '#1e293b', '#0f172a'],
    angle: 135,
    textColor: '#f8fafc',
    mutedColor: '#cbd5e1',
    accentColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.18)',
    isDark: true,
  },
  {
    id: 'desert-dusk',
    name: 'মরু গোধূলি',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#2c1810', '#542d1b', '#1f110b'],
    angle: 150,
    textColor: '#fef3c7',
    mutedColor: '#fcd34d',
    accentColor: '#f59e0b',
    glowColor: 'rgba(245, 158, 11, 0.18)',
    isDark: true,
  },
  {
    id: 'sage-linen',
    name: 'সবুজ লিনেন',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#ecfdf5', '#d1fae5', '#f0fdf4'],
    angle: 135,
    textColor: '#064e3b',
    mutedColor: '#047857',
    accentColor: '#0f766e',
    glowColor: 'rgba(16, 185, 129, 0.16)',
    isDark: false,
  },
  {
    id: 'deep-ocean',
    name: 'গভীর সমুদ্র',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#082f49', '#0c4a6e', '#041a2b'],
    angle: 165,
    textColor: '#f0f9ff',
    mutedColor: '#bae6fd',
    accentColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.20)',
    isDark: true,
  },
  {
    id: 'soft-rose',
    name: 'কোমল গোলাপি',
    category: 'gradient',
    kind: 'gradient',
    colors: ['#fdf2f2', '#fce7f3', '#fff1f2'],
    angle: 140,
    textColor: '#3f1d28',
    mutedColor: '#831843',
    accentColor: '#be185d',
    glowColor: 'rgba(190, 24, 93, 0.12)',
    isDark: false,
  },

  // ==================== এক রঙা (Solid) ====================
  {
    id: 'ivory-parchment',
    name: 'স্নিগ্ধ আইভরি',
    category: 'solid',
    kind: 'solid',
    colors: ['#f8f6f1'],
    textColor: '#1c1917',
    mutedColor: '#57534e',
    accentColor: '#0f766e',
    glowColor: 'rgba(15, 118, 110, 0.12)',
    isDark: false,
  },
  {
    id: 'crisp-paper',
    name: 'শুভ্র কাগজ',
    category: 'solid',
    kind: 'solid',
    colors: ['#ffffff'],
    textColor: '#0f172a',
    mutedColor: '#475569',
    accentColor: '#0f766e',
    glowColor: 'rgba(15, 23, 42, 0.08)',
    isDark: false,
  },
  {
    id: 'charcoal-mono',
    name: 'চারকোল কালো',
    category: 'solid',
    kind: 'solid',
    colors: ['#141416'],
    textColor: '#f4f4f5',
    mutedColor: '#a1a1aa',
    accentColor: '#e4e4e7',
    glowColor: 'rgba(244, 244, 245, 0.12)',
    isDark: true,
  },
  {
    id: 'deep-teal-solid',
    name: 'গভীর ইলহাম টিল',
    category: 'solid',
    kind: 'solid',
    colors: ['#162C2C'],
    textColor: '#F5FAFA',
    mutedColor: '#B5D2D2',
    accentColor: '#78B6B6',
    glowColor: 'rgba(120, 182, 182, 0.18)',
    isDark: true,
  },
  {
    id: 'warm-sand-solid',
    name: 'উষ্ণ বালি',
    category: 'solid',
    kind: 'solid',
    colors: ['#EFE9DF'],
    textColor: '#231D16',
    mutedColor: '#5E5142',
    accentColor: '#4E7272',
    glowColor: 'rgba(78, 114, 114, 0.14)',
    isDark: false,
  },

  // ==================== আকাশ ও মেঘ (Sky & Clouds) ====================
  {
    id: 'sky-fajr-clouds',
    name: 'ভোরের নরম মেঘ',
    category: 'sky',
    kind: 'gradient',
    colors: ['#DCE7F2', '#ECE6DF', '#F8DFCF'],
    stops: [0, 0.52, 1],
    angle: 180,
    scenePresetId: 'sky-fajr-clouds',
    defaultOverlay: { mode: 'light', opacity: 0.24 },
    textColor: '#162330',
    mutedColor: '#3C5063',
    accentColor: '#346470',
    glowColor: 'rgba(246, 195, 146, 0.24)',
    isDark: false,
    isPremium: true,
  },
  {
    id: 'sky-daylight-breeze',
    name: 'স্নিগ্ধ নীল আকাশ',
    category: 'sky',
    kind: 'gradient',
    colors: ['#18486B', '#357499', '#75AEC9'],
    stops: [0, 0.55, 1],
    angle: 180,
    scenePresetId: 'sky-daylight-breeze',
    defaultOverlay: { mode: 'dark', opacity: 0.24 },
    textColor: '#FFFFFF',
    mutedColor: '#DCF1FC',
    accentColor: '#BAE6FD',
    glowColor: 'rgba(186, 230, 253, 0.24)',
    isDark: true,
  },
  {
    id: 'sky-twilight-horizon',
    name: 'গোধূলির রঙিন মেঘ',
    category: 'sky',
    kind: 'gradient',
    colors: ['#161A38', '#3F2848', '#874651', '#C87E5B'],
    stops: [0, 0.36, 0.72, 1],
    angle: 180,
    scenePresetId: 'sky-twilight-horizon',
    defaultOverlay: { mode: 'dark', opacity: 0.26 },
    textColor: '#FFFDF8',
    mutedColor: '#FDE4CE',
    accentColor: '#FBBF77',
    glowColor: 'rgba(251, 191, 119, 0.26)',
    isDark: true,
    isPremium: true,
  },
  {
    id: 'sky-night-crescent',
    name: 'তারাময় রাত ও চাঁদ',
    category: 'sky',
    kind: 'gradient',
    colors: ['#050C1A', '#0C1E35', '#13314B'],
    stops: [0, 0.5, 1],
    angle: 180,
    scenePresetId: 'sky-night-crescent',
    defaultOverlay: { mode: 'dark', opacity: 0.22 },
    textColor: '#F8FAFC',
    mutedColor: '#C4DCFA',
    accentColor: '#FDE68A',
    glowColor: 'rgba(253, 230, 138, 0.22)',
    isDark: true,
    isPremium: true,
  },

  // ==================== প্রকৃতি (Nature) ====================
  {
    id: 'nature-misty-hills',
    name: 'কুয়াশাচ্ছন্ন পাহাড়',
    category: 'nature',
    kind: 'gradient',
    colors: ['#0B1D20', '#163536', '#28504E', '#132B2C'],
    stops: [0, 0.35, 0.68, 1],
    angle: 180,
    scenePresetId: 'nature-misty-hills',
    defaultOverlay: { mode: 'dark', opacity: 0.24 },
    textColor: '#F8FAFC',
    mutedColor: '#C5E3E0',
    accentColor: '#6EE7B7',
    glowColor: 'rgba(110, 231, 183, 0.22)',
    isDark: true,
    isPremium: true,
  },
  {
    id: 'nature-calm-lake',
    name: 'শান্ত হ্রদের প্রতিবিম্ব',
    category: 'nature',
    kind: 'gradient',
    colors: ['#071924', '#0F3040', '#1B4B5A', '#0A202B'],
    stops: [0, 0.38, 0.62, 1],
    angle: 180,
    scenePresetId: 'nature-calm-lake',
    defaultOverlay: { mode: 'dark', opacity: 0.26 },
    textColor: '#F8FAFC',
    mutedColor: '#BAE6FD',
    accentColor: '#5EEAD4',
    glowColor: 'rgba(94, 234, 212, 0.22)',
    isDark: true,
  },
  {
    id: 'nature-botanical-sage',
    name: 'সবুজ পাতার ছায়া',
    category: 'nature',
    kind: 'gradient',
    colors: ['#EEF5F0', '#DFEBE2', '#F3F8F4'],
    stops: [0, 0.55, 1],
    angle: 165,
    scenePresetId: 'nature-botanical-sage',
    defaultOverlay: { mode: 'light', opacity: 0.22 },
    textColor: '#12291E',
    mutedColor: '#365B48',
    accentColor: '#2D6A4F',
    glowColor: 'rgba(45, 106, 79, 0.16)',
    isDark: false,
  },
  {
    id: 'nature-rain-forest',
    name: 'বৃষ্টিভেজা সবুজ অরণ্য',
    category: 'nature',
    kind: 'gradient',
    colors: ['#061713', '#0E2E26', '#0A221D'],
    stops: [0, 0.55, 1],
    angle: 180,
    scenePresetId: 'nature-rain-forest',
    defaultOverlay: { mode: 'dark', opacity: 0.24 },
    textColor: '#F3FAF7',
    mutedColor: '#A7F3D0',
    accentColor: '#34D399',
    glowColor: 'rgba(52, 211, 153, 0.20)',
    isDark: true,
    isPremium: true,
  },

  // ==================== মিনিমাল মসজিদ (Minimal Mosque) ====================
  {
    id: 'mosque-fajr-dome',
    name: 'ফজরের নীল গম্বুজ',
    category: 'mosque',
    kind: 'gradient',
    colors: ['#0A192D', '#17374D', '#2D5566', '#4E7278'],
    stops: [0, 0.38, 0.72, 1],
    angle: 180,
    scenePresetId: 'mosque-fajr-dome',
    defaultOverlay: { mode: 'dark', opacity: 0.22 },
    textColor: '#F8FAFC',
    mutedColor: '#D6ECEA',
    accentColor: '#F5D08A',
    glowColor: 'rgba(245, 208, 138, 0.22)',
    isDark: true,
    isPremium: true,
  },
  {
    id: 'mosque-golden-arch',
    name: 'সোনালি মেহরাব আর্চ',
    category: 'mosque',
    kind: 'gradient',
    colors: ['#0A1413', '#122220', '#08100F'],
    stops: [0, 0.5, 1],
    angle: 165,
    scenePresetId: 'mosque-golden-arch',
    defaultOverlay: { mode: 'dark', opacity: 0.18 },
    textColor: '#FCFBF7',
    mutedColor: '#E8D5A7',
    accentColor: '#D4AF37',
    glowColor: 'rgba(212, 175, 55, 0.22)',
    isDark: true,
    isPremium: true,
  },
  {
    id: 'mosque-midnight-crescent',
    name: 'রাতের মিনার ও চাঁদ',
    category: 'mosque',
    kind: 'gradient',
    colors: ['#041316', '#0A2529', '#0F373A'],
    stops: [0, 0.52, 1],
    angle: 180,
    scenePresetId: 'mosque-midnight-crescent',
    defaultOverlay: { mode: 'dark', opacity: 0.20 },
    textColor: '#F8FAFC',
    mutedColor: '#B3E5E1',
    accentColor: '#5EEAD4',
    glowColor: 'rgba(94, 234, 212, 0.22)',
    isDark: true,
  },
  {
    id: 'mosque-ivory-arch',
    name: 'শুভ্র মার্বেল খিলান',
    category: 'mosque',
    kind: 'gradient',
    colors: ['#FAF8F3', '#F1ECE1', '#E7E0D1'],
    stops: [0, 0.55, 1],
    angle: 170,
    scenePresetId: 'mosque-ivory-arch',
    defaultOverlay: { mode: 'light', opacity: 0.20 },
    textColor: '#1B2420',
    mutedColor: '#4C5953',
    accentColor: '#4E7272',
    glowColor: 'rgba(78, 114, 114, 0.16)',
    isDark: false,
    isPremium: true,
  },

  // ==================== নতুন ১৬টি ব্যাকগ্রাউন্ড ও দৃশ্যপট ====================
  // ১-৪: আকাশ ও মেঘ
  {
    id: 'sky-golden-dawn-clouds',
    name: 'ভোরের সোনালি আকাশ ও হালকা মেঘ',
    category: 'sky',
    kind: 'gradient',
    colors: ['#1E2A4A', '#564E6E', '#BA7E64', '#F2C38B'],
    stops: [0, 0.36, 0.72, 1],
    angle: 180,
    scenePresetId: 'sky-golden-dawn-clouds',
    defaultOverlay: { mode: 'dark', opacity: 0.24 },
    textColor: '#FFFDF8',
    mutedColor: '#FDE8C8',
    accentColor: '#FDE68A',
    glowColor: 'rgba(253, 230, 138, 0.24)',
    isDark: true,
    isPremium: true,
    isNew: true,
  },
  {
    id: 'sky-soft-dusk-drift',
    name: 'সন্ধ্যাবেলার নরম গোধূলি ও ভেসে চলা মেঘ',
    category: 'sky',
    kind: 'gradient',
    colors: ['#151936', '#3A2D56', '#7A4866', '#BE7B74'],
    stops: [0, 0.38, 0.74, 1],
    angle: 180,
    scenePresetId: 'sky-soft-dusk-drift',
    defaultOverlay: { mode: 'dark', opacity: 0.24 },
    textColor: '#FFFDF9',
    mutedColor: '#F5D6DF',
    accentColor: '#F9A8D4',
    glowColor: 'rgba(249, 168, 212, 0.22)',
    isDark: true,
    isNew: true,
  },
  {
    id: 'sky-serene-white-clouds',
    name: 'শান্ত নীল আকাশ ও সাদা মেঘের ভেলা',
    category: 'sky',
    kind: 'gradient',
    colors: ['#C5E5F6', '#E2F2FC', '#F4FAFF'],
    stops: [0, 0.55, 1],
    angle: 180,
    scenePresetId: 'sky-serene-white-clouds',
    defaultOverlay: { mode: 'light', opacity: 0.22 },
    textColor: '#0F2A3D',
    mutedColor: '#365870',
    accentColor: '#2563EB',
    glowColor: 'rgba(96, 165, 250, 0.18)',
    isDark: false,
    isNew: true,
  },
  {
    id: 'sky-deep-starry-night',
    name: 'তারাভরা গভীর রাতের আকাশ',
    category: 'sky',
    kind: 'gradient',
    colors: ['#030712', '#09132B', '#112445'],
    stops: [0, 0.52, 1],
    angle: 180,
    scenePresetId: 'sky-deep-starry-night',
    defaultOverlay: { mode: 'dark', opacity: 0.20 },
    textColor: '#F8FAFC',
    mutedColor: '#CBD5E1',
    accentColor: '#93C5FD',
    glowColor: 'rgba(147, 197, 253, 0.24)',
    isDark: true,
    isPremium: true,
    isNew: true,
  },

  // ৫-৮: প্রকৃতি
  {
    id: 'nature-raindrops-leaf',
    name: 'বৃষ্টির ফোঁটা ও সবুজ পাতার স্নিগ্ধতা',
    category: 'nature',
    kind: 'gradient',
    colors: ['#061C15', '#0E3326', '#164837'],
    stops: [0, 0.52, 1],
    angle: 165,
    scenePresetId: 'nature-raindrops-leaf',
    defaultOverlay: { mode: 'dark', opacity: 0.24 },
    textColor: '#F3FBF7',
    mutedColor: '#A7F3D0',
    accentColor: '#6EE7B7',
    glowColor: 'rgba(110, 231, 183, 0.22)',
    isDark: true,
    isPremium: true,
    isNew: true,
  },
  {
    id: 'nature-misty-valley',
    name: 'কুয়াশাচ্ছন্ন পাহাড় ও নির্জন উপত্যকা',
    category: 'nature',
    kind: 'gradient',
    colors: ['#D6E4E2', '#E8F0EE', '#F3F7F6', '#CADAD7'],
    stops: [0, 0.35, 0.7, 1],
    angle: 180,
    scenePresetId: 'nature-misty-valley',
    defaultOverlay: { mode: 'light', opacity: 0.24 },
    textColor: '#132725',
    mutedColor: '#3E5B58',
    accentColor: '#3A6662',
    glowColor: 'rgba(78, 114, 114, 0.16)',
    isDark: false,
    isNew: true,
  },
  {
    id: 'nature-river-shore',
    name: 'শান্ত নদীর ঢেউ ও নদীর তীরের আভা',
    category: 'nature',
    kind: 'gradient',
    colors: ['#0B212A', '#194452', '#3D6569', '#102A33'],
    stops: [0, 0.38, 0.65, 1],
    angle: 180,
    scenePresetId: 'nature-river-shore',
    defaultOverlay: { mode: 'dark', opacity: 0.25 },
    textColor: '#F8FAFC',
    mutedColor: '#CCE7E8',
    accentColor: '#FCD34D',
    glowColor: 'rgba(252, 211, 77, 0.20)',
    isDark: true,
    isNew: true,
  },
  {
    id: 'nature-desert-dunes',
    name: 'প্রশান্ত মরুভূমির বালিয়াড়ি ও নরম আলো',
    category: 'nature',
    kind: 'gradient',
    colors: ['#2B1B15', '#5B3726', '#986342', '#3C2419'],
    stops: [0, 0.36, 0.7, 1],
    angle: 180,
    scenePresetId: 'nature-desert-dunes',
    defaultOverlay: { mode: 'dark', opacity: 0.26 },
    textColor: '#FFFBF4',
    mutedColor: '#F8DEC0',
    accentColor: '#F5C47B',
    glowColor: 'rgba(245, 196, 123, 0.22)',
    isDark: true,
    isPremium: true,
    isNew: true,
  },

  // ৯-১১: মিনিমাল মসজিদ
  {
    id: 'mosque-minimal-silhouette',
    name: 'গম্বুজ ও মিনারের মিনিমাল সিলুয়েট',
    category: 'mosque',
    kind: 'gradient',
    colors: ['#08181D', '#122E37', '#1E464E'],
    stops: [0, 0.52, 1],
    angle: 180,
    scenePresetId: 'mosque-minimal-silhouette',
    defaultOverlay: { mode: 'dark', opacity: 0.20 },
    textColor: '#F8FAFC',
    mutedColor: '#C4E7ED',
    accentColor: '#7DD3FC',
    glowColor: 'rgba(125, 211, 252, 0.22)',
    isDark: true,
    isNew: true,
  },
  {
    id: 'mosque-fajr-courtyard',
    name: 'ফজরের আবছা আলোয় শান্ত মসজিদ প্রাঙ্গণ',
    category: 'mosque',
    kind: 'gradient',
    colors: ['#DCE6EC', '#EBF0F2', '#F7F4EC'],
    stops: [0, 0.55, 1],
    angle: 175,
    scenePresetId: 'mosque-fajr-courtyard',
    defaultOverlay: { mode: 'light', opacity: 0.22 },
    textColor: '#182429',
    mutedColor: '#485A61',
    accentColor: '#4E7272',
    glowColor: 'rgba(78, 114, 114, 0.16)',
    isDark: false,
    isPremium: true,
    isNew: true,
  },
  {
    id: 'mosque-evening-lamp',
    name: 'সন্ধ্যায় প্রদীপ বা নরম আলোয় মসজিদের ছায়া',
    category: 'mosque',
    kind: 'gradient',
    colors: ['#120F1A', '#241B2B', '#382732'],
    stops: [0, 0.52, 1],
    angle: 170,
    scenePresetId: 'mosque-evening-lamp',
    defaultOverlay: { mode: 'dark', opacity: 0.22 },
    textColor: '#FFFBF2',
    mutedColor: '#F2DCBB',
    accentColor: '#F59E0B',
    glowColor: 'rgba(245, 158, 11, 0.24)',
    isDark: true,
    isPremium: true,
    isNew: true,
  },

  // ১২-১৩: জ্যামিতিক / ইসলামিক প্যাটার্ন
  {
    id: 'pattern-islamic-geometry',
    name: 'সূক্ষ্ম ইসলামিক জ্যামিতিক নকশা',
    category: 'pattern',
    kind: 'gradient',
    colors: ['#071E1E', '#0F3232', '#081C1C'],
    stops: [0, 0.5, 1],
    angle: 150,
    scenePresetId: 'pattern-islamic-geometry',
    defaultOverlay: { mode: 'dark', opacity: 0.20 },
    textColor: '#F4FAFA',
    mutedColor: '#BCE2DF',
    accentColor: '#64B6AC',
    glowColor: 'rgba(100, 182, 172, 0.22)',
    isDark: true,
    isPremium: true,
    isNew: true,
  },
  {
    id: 'pattern-crescent-star-frame',
    name: 'ক্রিসেন্ট চাঁদ ও তারার মিনিমাল ফ্রেম',
    category: 'pattern',
    kind: 'gradient',
    colors: ['#FBF9F4', '#F3EDE0', '#EAE1CE'],
    stops: [0, 0.55, 1],
    angle: 165,
    scenePresetId: 'pattern-crescent-star-frame',
    defaultOverlay: { mode: 'light', opacity: 0.18 },
    textColor: '#1F2421',
    mutedColor: '#5B4D38',
    accentColor: '#8C6D3F',
    glowColor: 'rgba(140, 109, 63, 0.16)',
    isDark: false,
    isNew: true,
  },

  // ১৪-১৬: মোটিভেশন ও জ্ঞান
  {
    id: 'wisdom-open-book-glow',
    name: 'খোলা কিতাব ও নরম আলো',
    category: 'wisdom',
    kind: 'gradient',
    colors: ['#0B1622', '#15293C', '#0E1D2B'],
    stops: [0, 0.52, 1],
    angle: 180,
    scenePresetId: 'wisdom-open-book-glow',
    defaultOverlay: { mode: 'dark', opacity: 0.24 },
    textColor: '#F8FAFC',
    mutedColor: '#D6E4F0',
    accentColor: '#FCD34D',
    glowColor: 'rgba(252, 211, 77, 0.22)',
    isDark: true,
    isPremium: true,
    isNew: true,
  },
  {
    id: 'wisdom-first-sunrise',
    name: 'সূর্যোদয়ের প্রথম কিরণ ও নতুন সকাল',
    category: 'wisdom',
    kind: 'gradient',
    colors: ['#1F2A3C', '#4E5166', '#B56E58', '#F2B47E'],
    stops: [0, 0.36, 0.72, 1],
    angle: 180,
    scenePresetId: 'wisdom-first-sunrise',
    defaultOverlay: { mode: 'dark', opacity: 0.24 },
    textColor: '#FFFDF9',
    mutedColor: '#FDE4CF',
    accentColor: '#FDBA74',
    glowColor: 'rgba(253, 186, 116, 0.24)',
    isDark: true,
    isNew: true,
  },
  {
    id: 'wisdom-horizon-path',
    name: 'দীর্ঘ পথের পথিক ও দিগন্তের রেখা',
    category: 'wisdom',
    kind: 'gradient',
    colors: ['#0E1B1E', '#1C3438', '#365B5E', '#182C30'],
    stops: [0, 0.4, 0.7, 1],
    angle: 180,
    scenePresetId: 'wisdom-horizon-path',
    defaultOverlay: { mode: 'dark', opacity: 0.24 },
    textColor: '#F8FAFC',
    mutedColor: '#C2E3E1',
    accentColor: '#5EEAD4',
    glowColor: 'rgba(94, 234, 212, 0.22)',
    isDark: true,
    isPremium: true,
    isNew: true,
  },
];

export const ISLAMIC_SUBTOPICS: { id: IslamicSubTopic; label: string }[] = [
  { id: 'sabr', label: 'সবর ও ধৈর্য' },
  { id: 'shukr', label: 'শোকর ও কৃতজ্ঞতা' },
  { id: 'tawakkul', label: 'আল্লাহর ওপর ভরসা' },
  { id: 'tawbah', label: 'ক্ষমা ও তওবা' },
  { id: 'quran_salah', label: 'কুরআন ও নামাজ' },
  { id: 'life_akhirah', label: 'জীবন ও আখিরাত' },
];

export const MOTIVATIONAL_SUBTOPICS: { id: MotivationalSubTopic; label: string }[] = [
  { id: 'confidence', label: 'আত্মবিশ্বাস' },
  { id: 'hardwork', label: 'পরিশ্রম ও ধৈর্য' },
  { id: 'resilience', label: 'ব্যর্থতা থেকে ঘুরে দাঁড়ানো' },
  { id: 'goals', label: 'লক্ষ্য ও স্বপ্ন' },
  { id: 'discipline', label: 'সময় ও শৃঙ্খলা' },
  { id: 'positivity', label: 'ইতিবাচক মানসিকতা' },
];

export const ALL_SUBTOPIC_LABELS: Record<
  'all' | IslamicSubTopic | MotivationalSubTopic,
  string
> = {
  all: 'সবগুলো বিষয়',
  sabr: 'সবর ও ধৈর্য',
  shukr: 'শোকর ও কৃতজ্ঞতা',
  tawakkul: 'আল্লাহর ওপর ভরসা',
  tawbah: 'ক্ষমা ও তওবা',
  quran_salah: 'কুরআন ও নামাজ',
  life_akhirah: 'জীবন ও আখিরাত',
  confidence: 'আত্মবিশ্বাস',
  hardwork: 'পরিশ্রম ও ধৈর্য',
  resilience: 'ব্যর্থতা থেকে ঘুরে দাঁড়ানো',
  goals: 'লক্ষ্য ও স্বপ্ন',
  discipline: 'সময় ও শৃঙ্খলা',
  positivity: 'ইতিবাচক মানসিকতা',
};
