import { CaptionCategory, CaptionSubTopic } from '../types/studio';
import { normalizeBanglaText } from './captionSearch';

export interface CaptionHashtagInput {
  text: string;
  attribution?: string;
  category?: CaptionCategory | null;
  subTopic?: Exclude<CaptionSubTopic, 'all'> | null;
  topic?: string | null;
  hashtags?: string[];
  customHashtags?: string | string[];
  minCount?: number;
  maxCount?: number;
}

const BRAND_TAGS = ['#Ilhamify', '#ইলহামিফাই'];

const CATEGORY_TAGS: Record<CaptionCategory, string[]> = {
  islamic: ['#ইসলামিকক্যাপশন', '#IslamicQuotes', '#ইসলামিকউক্তি'],
  motivational: ['#মোটিভেশনালক্যাপশন', '#BanglaMotivation', '#অনুপ্রেরণা'],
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

// সূক্ষ্ম বাংলা ও ইংরেজি কিওয়ার্ড/সমার্থক ম্যাপ — একই ক্যাটাগরির প্রতিটি ক্যাপশনের জন্য আলাদা হ্যাশট্যাগ তৈরি করে
const KEYWORD_TAG_RULES: KeywordTagRule[] = [
  // ইসলামিক মূল বিষয়
  { keywords: ['সবর', 'ধৈর্য', 'ধৈর্য্য', 'সহনশীলতা', 'অপেক্ষা', 'sabr', 'patience'], tags: ['#সবর', '#ধৈর্য'], categoryHint: 'islamic' },
  { keywords: ['শোকর', 'শুকর', 'শুকরিয়া', 'কৃতজ্ঞতা', 'আলহামদুলিল্লাহ', 'নিয়ামত', 'নেয়ামত', 'gratitude', 'shukr'], tags: ['#শোকর', '#আলহামদুলিল্লাহ'], categoryHint: 'islamic' },
  { keywords: ['তাওয়াক্কুল', 'ভরসা', 'তাকদির', 'ইস্তিখারা', 'আস্থা', 'tawakkul', 'trust'], tags: ['#তাওয়াক্কুল', '#আল্লাহরওপরভরসা'], categoryHint: 'islamic' },
  { keywords: ['দোয়া', 'মুনাজাত', 'মোনাজাত', 'প্রার্থনা', 'dua'], tags: ['#দোয়া', '#মুনাজাত'], categoryHint: 'islamic' },
  { keywords: ['জিকির', 'যিকির', 'সুবহানাল্লাহ', 'তাসবিহ', 'দরুদ', 'বিসমিল্লাহ', 'dhikr'], tags: ['#জিকির', '#সুবহানাল্লাহ'], categoryHint: 'islamic' },
  { keywords: ['ক্ষমা', 'তওবা', 'তাওবা', 'ইস্তিগফার', 'ইস্তেগফার', 'মাফ', 'গুনাহ', 'অনুতাপ'], tags: ['#ক্ষমা', '#তওবা'], categoryHint: 'islamic' },
  { keywords: ['রহমত', 'দয়া', 'করুণা', 'মেহেরবানি', 'স্নেহ'], tags: ['#রহমত', '#দয়ালুমন'], categoryHint: 'islamic' },
  { keywords: ['তাহাজ্জুদ', 'রাতের শেষ', 'মাঝরাত', 'নির্জনে'], tags: ['#তাহাজ্জুদ', '#রাতেরদোয়া'], categoryHint: 'islamic' },
  { keywords: ['ফজর', 'ভোর', 'সকাল'], tags: ['#ভোরেরভাবনা', '#ফজর'], categoryHint: 'islamic' },
  { keywords: ['সিজদা', 'রুকু'], tags: ['#সিজদা', '#বিনম্রতা'], categoryHint: 'islamic' },
  { keywords: ['নামাজ', 'নামায', 'সালাত', 'আজান', 'মসজিদ', 'জামাত', 'salah', 'namaz'], tags: ['#সালাত', '#নামাজ'], categoryHint: 'islamic' },
  { keywords: ['জুমা', 'শুক্রবার', 'জুমার'], tags: ['#জুমামুবারক', '#শুক্রবার'], categoryHint: 'islamic' },
  { keywords: ['কুরআন', 'কোরআন', 'আয়াত', 'সূরা', 'তাফসির', 'তিলাওয়াত', 'quran'], tags: ['#কুরআন', '#কুরআনেরআলো'], categoryHint: 'islamic' },
  { keywords: ['আখিরাত', 'পরকাল', 'জান্নাত', 'কবর', 'মৃত্যু', 'কাফন', 'হিসাব', 'নেক আমল', 'akhirah'], tags: ['#আখিরাত', '#পরকালভাবনা'], categoryHint: 'islamic' },
  { keywords: ['ঈমান', 'দ্বীন', 'সুন্নাহ', 'নববি', 'ইবাদত'], tags: ['#ঈমান', '#দ্বীনিভাবনা'], categoryHint: 'islamic' },
  { keywords: ['চরিত্র', 'আখলাক', 'ভদ্রতা', 'নম্র', 'আচরণ', 'সালাম', 'আদব'], tags: ['#উত্তমচরিত্র', '#আখলাক'], categoryHint: 'islamic' },
  { keywords: ['সততা', 'আমানত', 'প্রতিশ্রুতি', 'বিশ্বাস', 'ওজন', 'ঋণ'], tags: ['#সততা', '#আমানত'], categoryHint: 'islamic' },
  { keywords: ['রিজিক', 'রিযিক', 'বরকত', 'হালাল', 'উপার্জন'], tags: ['#রিজিক', '#হালালবরকত'], categoryHint: 'islamic' },
  { keywords: ['সদকা', 'দান', 'অসহায়', 'সহায়তা'], tags: ['#সদকা', '#মানবতা'], categoryHint: 'islamic' },
  { keywords: ['নীরব', 'চুপ', 'রাগ', 'ক্রোধ', 'তর্ক', 'জিহ্বা', 'গিবত'], tags: ['#নীরবসংযম', '#রাগসংবরণ'], categoryHint: 'islamic' },
  { keywords: ['প্রশান্তি', 'শান্তি', 'সুকুন', 'স্বস্তি', 'অস্থির', 'হৃদয়', 'সন্তুষ্ট'], tags: ['#প্রশান্তি', '#মনেরশান্তি'], categoryHint: 'islamic' },
  { keywords: ['বৃষ্টি', 'আকাশ', 'প্রকৃতি', 'গাছ', 'মাটি', 'সমুদ্র'], tags: ['#প্রকৃতিরশিক্ষা', '#সৃষ্টিরমহিমা'], categoryHint: 'islamic' },
  { keywords: ['অল্প', 'তুষ্টি', 'অহংকার', 'বিনয়', 'লোভ', 'হিংসা'], tags: ['#অল্পেতুষ্টি', '#বিনয়'], categoryHint: 'islamic' },

  // মোটিভেশনাল ও জীবনমুখী বিষয়
  { keywords: ['পরিশ্রম', 'অধ্যবসায়', 'শ্রম', 'ঘাম', 'খাট', 'hardwork', 'consistency'], tags: ['#পরিশ্রম', '#অধ্যবসায়'], categoryHint: 'motivational' },
  { keywords: ['অনুশীলন', 'চর্চা', 'দক্ষতা', 'শেখা', 'শিখতে', 'কৌশল', 'স্কিল'], tags: ['#দক্ষতাবৃদ্ধি', '#অনুশীলন'], categoryHint: 'motivational' },
  { keywords: ['আত্মবিশ্বাস', 'নিজের ওপর বিশ্বাস', 'যোগ্যতা', 'মনোবল', 'confidence', 'selfbelief'], tags: ['#আত্মবিশ্বাস', '#মনোবল'], categoryHint: 'motivational' },
  { keywords: ['সাহস', 'ভয়', 'ভয়ের', 'চ্যালেঞ্জ', 'দৃঢ়'], tags: ['#সাহস', '#ভয়জয়'], categoryHint: 'motivational' },
  { keywords: ['ব্যর্থতা', 'ঘুরে দাঁড়ানো', 'পরাজয়', 'হাল ছাড়', 'পড়ে যাওয়া', 'প্রত্যাখ্যান', 'resilience'], tags: ['#ঘুরেদাঁড়ানো', '#অদম্যমন'], categoryHint: 'motivational' },
  { keywords: ['নতুন শুরু', 'নতুন পাতা', 'পরের সকাল', 'আবার', 'সূচনা', 'প্রথম পদক্ষেপ'], tags: ['#নতুনশুরু', '#আগামীকাল'], categoryHint: 'motivational' },
  { keywords: ['সময়', 'ঘড়ি', 'সময়সীমা', 'অগ্রাধিকার', 'রুটিন', 'discipline', 'time'], tags: ['#সময়েরসঠিকব্যবহার', '#শৃঙ্খলা'], categoryHint: 'motivational' },
  { keywords: ['মনোযোগ', 'একাগ্রতা', 'ফোকাস', 'নোটিফিকেশন', 'মোবাইল', 'আলস্য', 'অলসতা', 'focus'], tags: ['#মনোযোগ', '#ফোকাস'], categoryHint: 'motivational' },
  { keywords: ['ইতিবাচক', 'হাসি', 'উদ্যম', 'আশা', 'দৃষ্টিভঙ্গি', 'আনন্দ', 'positivity', 'mindset'], tags: ['#ইতিবাচকমানসিকতা', '#আশারআলো'], categoryHint: 'motivational' },
  { keywords: ['লক্ষ্য', 'গন্তব্য', 'পরিকল্পনা', 'অগ্রগতি', 'ডায়েরি', 'খসড়া', 'goals'], tags: ['#লক্ষ্যঅর্জন', '#পরিকল্পনা'], categoryHint: 'motivational' },
  { keywords: ['স্বপ্ন', 'সাফল্য', 'সফলতা', 'অর্জন', 'জয়', 'উন্নতি', 'success'], tags: ['#স্বপ্নপূরণ', '#সাফল্য'], categoryHint: 'motivational' },
  { keywords: ['সঞ্চয়', 'খরচ', 'আর্থিক', 'ব্যবসা', 'ক্যারিয়ার', 'পেশা', 'দোকান'], tags: ['#ক্যারিয়ার', '#সঞ্চয়'], categoryHint: 'motivational' },
  { keywords: ['নেতৃত্ব', 'মেন্টর', 'পরামর্শ', 'দল', 'সহকর্মী'], tags: ['#নেতৃত্ব', '#সঠিকদিশা'], categoryHint: 'motivational' },

  // শেয়ার্ড মানবিক ও সামাজিক বিষয়
  { keywords: ['মা-বাবা', 'বাবা-মা', 'মায়ের', 'বাবার', 'সন্তান', 'পরিবার', 'ঘর', 'প্রতিবেশী', 'অতিথি'], tags: ['#পরিবার', '#মা_বাবা'], categoryHint: 'islamic' },
  { keywords: ['বন্ধু', 'বন্ধুত্ব', 'সাহচর্য', 'সম্পর্ক', 'প্রিয়জন', 'মানুষ'], tags: ['#সুন্দরসম্পর্ক', '#নেকসাহচর্য'], categoryHint: 'islamic' },
  { keywords: ['ঘুম', 'বিশ্রাম', 'স্বাস্থ্য', 'সুস্থ', 'হাঁটা', 'শরীর'], tags: ['#সুস্থজীবন', '#বিশ্রাম'], categoryHint: 'motivational' },
  { keywords: ['বই', 'পড়া', 'জ্ঞান', 'লেখা', 'ভাবনা', 'শিক্ষা'], tags: ['#জ্ঞানচর্চা', '#বইপড়া'], categoryHint: 'motivational' },
  { keywords: ['কষ্ট', 'দুঃখ', 'অশ্রু', 'চোখের পানি', 'ঝড়', 'কঠিন দিন', 'হতাশা'], tags: ['#কঠিনসময়', '#আত্মিকশক্তি'], categoryHint: 'islamic' },
];

const GENERIC_ATTRIBUTION_SKIP = new Set(
  [
    'সবর ও ধৈর্য',
    'শোকর ও কৃতজ্ঞতা',
    'আল্লাহর ওপর ভরসা',
    'ক্ষমা ও তওবা',
    'কুরআন ও নামাজ',
    'জীবন ও আখিরাত',
    'আত্মবিশ্বাস',
    'পরিশ্রম ও ধৈর্য',
    'ব্যর্থতা থেকে ঘুরে দাঁড়ানো',
    'লক্ষ্য ও স্বপ্ন',
    'সময় ও শৃঙ্খলা',
    'ইতিবাচক মানসিকতা',
  ].map((s) => normalizeBanglaText(s))
);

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
  if (cleaned.length > 26) return null;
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

  for (const word of [
    'আল্লাহ',
    'রব',
    'কুরআন',
    'নামাজ',
    'সালাত',
    'সিজদা',
    'দোয়া',
    'জিকির',
    'ইসলাম',
    'নবী',
    'সুন্নাহ',
    'ঈমান',
    'তওবা',
    'রহমত',
    'আখিরাত',
    'জান্নাত',
    'হালাল',
    'বরকত',
    'আলহামদুলিল্লাহ',
    'সুবহানাল্লাহ',
    'ইস্তিগফার',
  ]) {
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

function buildAttributionTag(attribution: string): string | null {
  const trimmed = attribution.trim();
  if (!trimmed) return null;
  const norm = normalizeBanglaText(trimmed);
  if (GENERIC_ATTRIBUTION_SKIP.has(norm)) return null;
  // কেবল সংক্ষিপ্ত ও পরিষ্কার ১–৩ শব্দের শিরোনাম থেকে ইউনিক ট্যাগ তৈরি করা
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 3) return null;
  // "ভাবনা", "বাণী", "শিক্ষা" যুক্ত দীর্ঘ সূত্র হলে সরল রাখি
  return sanitizeHashtag(words.join(''));
}

/**
 * প্রতিটি ক্যাপশনের জন্য আলাদা ও ডাইনামিক হ্যাশট্যাগ সেট (৬–৯টি) তৈরি করে:
 * ১) caption.hashtags ও customHashtags
 * ২) caption.text, caption.topic/subTopic ও caption.attribution-এর মূল বাংলা/ইংরেজি কিওয়ার্ড
 * ৩) caption.category ও subTopic-এর প্রাসঙ্গিক ট্যাগ
 * ৪) Set দিয়ে ডুপ্লিকেট বাদ দিয়ে শেষে #Ilhamify #ইলহামিফাই যুক্ত করে।
 */
export function getCaptionHashtags(input: CaptionHashtagInput): string[] {
  const safeMin = Math.max(BRAND_TAGS.length + 1, Math.min(input.minCount ?? 6, input.maxCount ?? 9));
  const safeMax = Math.max(safeMin, input.maxCount ?? 9);
  const bodyLimit = Math.max(1, safeMax - BRAND_TAGS.length); // শেষের ২টি স্লট ব্র্যান্ড ট্যাগের জন্য সংরক্ষিত

  const attribution = input.attribution ?? '';
  const topicText = input.topic ?? '';
  const hayNorm = normalizeBanglaText(`${input.text} ${attribution} ${topicText}`);
  const resolvedCategory: CaptionCategory = input.category ?? inferCategory(hayNorm);

  const brandKeys = new Set(BRAND_TAGS.map((t) => normalizeBanglaText(t.slice(1))));
  const bodyTags: string[] = [];
  const seenKeys = new Set<string>();

  const pushBodyTag = (rawTag: string) => {
    if (bodyTags.length >= bodyLimit) return;
    const tag = sanitizeHashtag(rawTag);
    if (!tag) return;
    const key = normalizeBanglaText(tag.slice(1));
    if (!key || seenKeys.has(key) || brandKeys.has(key)) return;
    seenKeys.add(key);
    bodyTags.push(tag);
  };

  // ১. ক্যাপশনের নিজস্ব hashtags ও ব্যবহারকারীর কাস্টম হ্যাশট্যাগ
  for (const tag of parseCustomHashtags(input.hashtags)) {
    pushBodyTag(tag);
  }
  for (const tag of parseCustomHashtags(input.customHashtags)) {
    pushBodyTag(tag);
  }

  // ২. ক্যাপশনের নিজস্ব শিরোনাম (attribution) থেকে আলাদা ট্যাগ
  const attrTag = buildAttributionTag(attribution);
  if (attrTag) {
    pushBodyTag(attrTag);
  }

  // ৩. ক্যাপশনের টেক্সট ও টপিকের মূল বাংলা/ইংরেজি কিওয়ার্ড ম্যাচ
  for (const rule of KEYWORD_TAG_RULES) {
    if (bodyTags.length >= bodyLimit) break;
    if (rule.keywords.some((kw) => hayNorm.includes(normalizeBanglaText(kw)))) {
      pushBodyTag(rule.tags[0]);
      if (rule.tags[1] && bodyTags.length < bodyLimit) {
        pushBodyTag(rule.tags[1]);
      }
    }
  }

  // ৪. সাব-টপিক ট্যাগ
  if (input.subTopic && SUBTOPIC_TAGS[input.subTopic]) {
    for (const tag of SUBTOPIC_TAGS[input.subTopic]) {
      pushBodyTag(tag);
    }
  }

  // ৫. ক্যাটাগরি ট্যাগ
  for (const tag of CATEGORY_TAGS[resolvedCategory]) {
    pushBodyTag(tag);
  }

  // ৬. ন্যূনতম সংখ্যা (মোট ৬টি) নিশ্চিত করতে ফলব্যাক ট্যাগ
  const minBodyCount = safeMin - BRAND_TAGS.length;
  if (bodyTags.length < minBodyCount) {
    for (const fbTag of FALLBACK_TAGS[resolvedCategory]) {
      pushBodyTag(fbTag);
      if (bodyTags.length >= minBodyCount) break;
    }
  }

  // ৭. Set দিয়ে চূড়ান্ত ডুপ্লিকেটমুক্ত তালিকা — শেষের দিকে #Ilhamify #ইলহামিফাই
  const finalSet = new Set<string>([...bodyTags, ...BRAND_TAGS]);
  return Array.from(finalSet);
}

// ব্যাকওয়ার্ড-কমপ্যাটিবিলিটির জন্য র‍্যাপার ফাংশন
export function generateCaptionHashtags(input: CaptionHashtagInput): string[] {
  return getCaptionHashtags(input);
}

export function formatCaptionHashtags(input: CaptionHashtagInput): string {
  return getCaptionHashtags(input).join(' ');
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
