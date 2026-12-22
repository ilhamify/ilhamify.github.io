import { CaptionCategory, CaptionSubTopic } from '../types/studio';
import { normalizeBanglaText } from './captionSearch';

export interface CaptionHashtagInput {
  text: string;
  attribution?: string;
  category?: CaptionCategory | null;
  subTopic?: Exclude<CaptionSubTopic, 'all'> | null;
  customHashtags?: string | string[];
  minCount?: number;
  maxCount?: number;
}

const BRAND_TAGS = ['#Ilhamify', '#ইলহামিফাই'];

const CATEGORY_TAGS: Record<CaptionCategory, string[]> = {
  islamic: ['#ইসলামিকক্যাপশন', '#ইসলামিকউক্তি', '#IslamicQuotes'],
  motivational: ['#মোটিভেশনালক্যাপশন', '#অনুপ্রেরণা', '#BanglaMotivation'],
};

const SUBTOPIC_TAGS: Record<Exclude<CaptionSubTopic, 'all'>, string[]> = {
  sabr: ['#সবর', '#ধৈর্য', '#Sabr'],
  shukr: ['#শোকর', '#কৃতজ্ঞতা', '#Alhamdulillah'],
  tawakkul: ['#তাওয়াক্কুল', '#আল্লাহরওপরভরসা', '#Tawakkul'],
  tawbah: ['#ক্ষমা', '#তওবা', '#রহমত'],
  quran_salah: ['#দোয়া', '#জিকির', '#সালাত'],
  life_akhirah: ['#উত্তমচরিত্র', '#আখিরাত', '#ইসলামিকজীবন'],
  confidence: ['#আত্মবিশ্বাস', '#সাহস', '#SelfBelief'],
  hardwork: ['#পরিশ্রম', '#অধ্যবসায়', '#HardWork'],
  resilience: ['#ঘুরেদাঁড়ানো', '#অদম্যমন', '#Resilience'],
  goals: ['#লক্ষ্যঅর্জন', '#স্বপ্নপূরণ', '#Goals'],
  discipline: ['#সময়ব্যবস্থাপনা', '#শৃঙ্খলা', '#Focus'],
  positivity: ['#ইতিবাচকমানসিকতা', '#মনোবল', '#PositiveMindset'],
};

interface KeywordTagRule {
  keywords: string[];
  tags: string[];
  categoryHint: CaptionCategory;
}

const KEYWORD_TAG_RULES: KeywordTagRule[] = [
  {
    keywords: ['সবর', 'ধৈর্য', 'ধৈর্য্য', 'সহনশীলতা', 'অপেক্ষা'],
    tags: ['#সবর', '#ধৈর্য'],
    categoryHint: 'islamic',
  },
  {
    keywords: ['শোকর', 'শুকর', 'শুকরিয়া', 'কৃতজ্ঞতা', 'আলহামদুলিল্লাহ', 'নিয়ামত', 'নেয়ামত'],
    tags: ['#শোকর', '#আলহামদুলিল্লাহ'],
    categoryHint: 'islamic',
  },
  {
    keywords: ['তাওয়াক্কুল', 'ভরসা', 'তাকদির', 'ইস্তিখারা', 'আস্থা'],
    tags: ['#তাওয়াক্কুল', '#আল্লাহরওপরভরসা'],
    categoryHint: 'islamic',
  },
  {
    keywords: ['দোয়া', 'মুনাজাত', 'মোনাজাত', 'প্রার্থনা', 'জিকির', 'যিকির', 'সুবহানাল্লাহ', 'দরুদ'],
    tags: ['#দোয়া', '#জিকির'],
    categoryHint: 'islamic',
  },
  {
    keywords: ['ক্ষমা', 'তওবা', 'তাওবা', 'ইস্তিগফার', 'ইস্তেগফার', 'মাফ', 'রহমত', 'গুনাহ'],
    tags: ['#ক্ষমা', '#তওবা', '#রহমত'],
    categoryHint: 'islamic',
  },
  {
    keywords: ['নামাজ', 'নামায', 'সালাত', 'সিজদা', 'রুকু', 'তাহাজ্জুদ', 'ফজর', 'জুমা', 'মসজিদ', 'আজান'],
    tags: ['#নামাজ', '#সালাত'],
    categoryHint: 'islamic',
  },
  {
    keywords: ['কুরআন', 'কোরআন', 'আয়াত', 'সূরা', 'তাফসির', 'তিলাওয়াত'],
    tags: ['#কুরআন', '#কুরআনেরশিক্ষা'],
    categoryHint: 'islamic',
  },
  {
    keywords: ['আখিরাত', 'পরকাল', 'জান্নাত', 'কবর', 'মৃত্যু', 'হিসাব', 'নেক আমল', 'ঈমান'],
    tags: ['#আখিরাত', '#পরকালভাবনা'],
    categoryHint: 'islamic',
  },
  {
    keywords: ['চরিত্র', 'আখলাক', 'ভদ্রতা', 'সততা', 'আমানত', 'নম্র', 'প্রতিশ্রুতি', 'দয়া', 'সদকা'],
    tags: ['#উত্তমচরিত্র', '#আখলাক'],
    categoryHint: 'islamic',
  },
  {
    keywords: ['রিজিক', 'রিযিক', 'বরকত', 'হালাল', 'বিসমিল্লাহ'],
    tags: ['#রিজিক', '#বরকত'],
    categoryHint: 'islamic',
  },
  {
    keywords: ['প্রশান্তি', 'শান্তি', 'সুকুন', 'স্বস্তি', 'অস্থির', 'হৃদয়', 'মন'],
    tags: ['#প্রশান্তি', '#মনেরশান্তি'],
    categoryHint: 'islamic',
  },
  {
    keywords: ['পরিশ্রম', 'অধ্যবসায়', 'অনুশীলন', 'চর্চা', 'ধারাবাহিক', 'ঘাম', 'শ্রম', 'সাধনা'],
    tags: ['#পরিশ্রম', '#অধ্যবসায়'],
    categoryHint: 'motivational',
  },
  {
    keywords: ['আত্মবিশ্বাস', 'সাহস', 'নিজের ওপর বিশ্বাস', 'সক্ষমতা', 'মনোবল', 'যোগ্যতা', 'দৃঢ়'],
    tags: ['#আত্মবিশ্বাস', '#সাহস'],
    categoryHint: 'motivational',
  },
  {
    keywords: ['ব্যর্থতা', 'ঘুরে দাঁড়ানো', 'পরাজয়', 'হাল ছাড়', 'পড়ে যাওয়া', 'প্রত্যাখ্যান', 'ঝড়', 'কঠিন দিন'],
    tags: ['#ঘুরেদাঁড়ানো', '#অদম্যমন'],
    categoryHint: 'motivational',
  },
  {
    keywords: ['সময়', 'শৃঙ্খলা', 'রুটিন', 'মনোযোগ', 'একাগ্রতা', 'অলসতা', 'আলস্য', 'অগ্রাধিকার', 'ফোকাস'],
    tags: ['#সময়েরসঠিকব্যবহার', '#শৃঙ্খলা'],
    categoryHint: 'motivational',
  },
  {
    keywords: ['ইতিবাচক', 'হাসি', 'উদ্যম', 'আশা', 'দৃষ্টিভঙ্গি', 'সুন্দর', 'আনন্দ', 'ভালোবাসা'],
    tags: ['#ইতিবাচকমানসিকতা', '#আশারআলো'],
    categoryHint: 'motivational',
  },
  {
    keywords: ['লক্ষ্য', 'স্বপ্ন', 'সাফল্য', 'সফলতা', 'অর্জন', 'উন্নতি', 'পরিকল্পনা', 'দক্ষতা', 'ক্যারিয়ার', 'অগ্রগতি'],
    tags: ['#লক্ষ্যঅর্জন', '#সফলতা'],
    categoryHint: 'motivational',
  },
];

const FALLBACK_TAGS: Record<CaptionCategory, string[]> = {
  islamic: [
    '#ইসলামিকস্ট্যাটাস',
    '#বাংলাক্যাপশন',
    '#দ্বীনিভাবনা',
    '#IslamicReminder',
    '#BanglaIslamicQuotes',
  ],
  motivational: [
    '#জীবনমুখীকথা',
    '#বাংলাক্যাপশন',
    '#বাংলাউক্তি',
    '#DailyMotivation',
    '#BanglaQuotes',
  ],
};

function sanitizeHashtag(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^[#＃]+/, '')
    .replace(/[।,;—–!?:"'‘’“”()\[\]{}\/\\|<>~`@$%^&*+=.]+/g, '')
    .replace(/\s+/g, '');

  if (!cleaned || cleaned.length < 2) return null;
  return `#${cleaned}`;
}

export function parseCustomHashtags(input?: string | string[]): string[] {
  if (!input) return [];
  const rawList = Array.isArray(input) ? input : input.split(/[\s,،]+/);
  const result: string[] = [];
  const seen = new Set<string>();

  for (const raw of rawList) {
    const tag = sanitizeHashtag(raw);
    if (!tag) continue;
    const key = normalizeBanglaText(tag.slice(1));
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
  }
  return result;
}

function inferCategory(hayNorm: string): CaptionCategory {
  let islamicScore = 0;
  let motivationalScore = 0;

  // সাধারণ ইসলামিক শব্দসূচক
  for (const word of ['আল্লাহ', 'রব', 'কুরআন', 'নামাজ', 'সালাত', 'সিজদা', 'দোয়া', 'জিকির', 'ইসলাম', 'নবী', 'সুন্নাহ', 'ঈমান', 'তওবা', 'রহমত', 'আখিরাত', 'জান্নাত', 'হালাল', 'বরকত', 'আলহামদুলিল্লাহ', 'সুবহানাল্লাহ', 'ইস্তিগফার']) {
    if (hayNorm.includes(normalizeBanglaText(word))) islamicScore += 2;
  }

  for (const rule of KEYWORD_TAG_RULES) {
    for (const kw of rule.keywords) {
      if (hayNorm.includes(normalizeBanglaText(kw))) {
        if (rule.categoryHint === 'islamic') islamicScore += 1;
        else motivationalScore += 1;
      }
    }
  }

  return motivationalScore > islamicScore ? 'motivational' : 'islamic';
}

/**
 * ক্যাপশনের টেক্সট, ক্যাটাগরি, টপিক ও মূল শব্দের ভিত্তিতে
 * ব্র্যান্ড ট্যাগ (#Ilhamify #ইলহামিফাই)-সহ ৫–১০টি প্রাসঙ্গিক হ্যাশট্যাগ তৈরি করে।
 */
export function generateCaptionHashtags({
  text,
  attribution = '',
  category,
  subTopic,
  customHashtags,
  minCount = 5,
  maxCount = 10,
}: CaptionHashtagInput): string[] {
  const safeMin = Math.max(1, Math.min(minCount, maxCount));
  const safeMax = Math.max(safeMin, maxCount);

  const hayNorm = normalizeBanglaText(`${text} ${attribution}`);
  const resolvedCategory: CaptionCategory = category ?? inferCategory(hayNorm);

  const tags: string[] = [];
  const seen = new Set<string>();

  const pushTag = (rawTag: string) => {
    if (tags.length >= safeMax) return;
    const tag = sanitizeHashtag(rawTag);
    if (!tag) return;
    const key = normalizeBanglaText(tag.slice(1));
    if (!key || seen.has(key)) return;
    seen.add(key);
    tags.push(tag);
  };

  // ১. ব্র্যান্ড হ্যাশট্যাগ (বাংলা ও ইংরেজি)
  for (const brandTag of BRAND_TAGS) {
    pushTag(brandTag);
  }

  // ২. ব্যবহারকারীর কাস্টম হ্যাশট্যাগ (থাকলে অগ্রাধিকার সহ)
  for (const customTag of parseCustomHashtags(customHashtags)) {
    pushTag(customTag);
  }

  // ৩. বিষয়ভিত্তিক (subTopic) হ্যাশট্যাগ
  if (subTopic && SUBTOPIC_TAGS[subTopic]) {
    for (const topicTag of SUBTOPIC_TAGS[subTopic]) {
      pushTag(topicTag);
    }
  }

  // ৪. ক্যাপশনের মূল শব্দ ও সমার্থক ম্যাপ থেকে প্রাসঙ্গিক হ্যাশট্যাগ
  const keywordMatches: string[] = [];
  for (const rule of KEYWORD_TAG_RULES) {
    if (rule.keywords.some((kw) => hayNorm.includes(normalizeBanglaText(kw)))) {
      keywordMatches.push(...rule.tags);
    }
  }
  for (const kwTag of keywordMatches) {
    pushTag(kwTag);
  }

  // ৫. ক্যাটাগরিভিত্তিক বাংলা ও ইংরেজি হ্যাশট্যাগ
  for (const catTag of CATEGORY_TAGS[resolvedCategory]) {
    pushTag(catTag);
  }

  // ৬. ন্যূনতম সংখ্যা (৫টি) পূরণ না হলে নিরাপদ ফলব্যাক ট্যাগ যুক্ত করুন
  if (tags.length < safeMin) {
    for (const fbTag of FALLBACK_TAGS[resolvedCategory]) {
      pushTag(fbTag);
      if (tags.length >= safeMin) break;
    }
  }

  // ৭. কিছুটা সমৃদ্ধ তালিকা (৮টি পর্যন্ত) হলে দেখতে ভালো লাগে; ফলব্যাক কেবল প্রয়োজনে
  if (tags.length < 7) {
    for (const fbTag of FALLBACK_TAGS[resolvedCategory]) {
      pushTag(fbTag);
      if (tags.length >= 7) break;
    }
  }

  return tags;
}

export function formatCaptionHashtags(input: CaptionHashtagInput): string {
  return generateCaptionHashtags(input).join(' ');
}

/**
 * নিরাপদ ক্লিপবোর্ড কপি হেল্পার: navigator.clipboard.writeText ব্যর্থ হলে
 * fallback textarea + execCommand('copy') ব্যবহার করে।
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // নিচের fallback পদ্ধতিতে চেষ্টা করা হবে
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    area.style.top = '0';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}
