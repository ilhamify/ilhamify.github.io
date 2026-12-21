import { CaptionItem } from '../types/studio';

/**
 * বাংলা ইউনিকোডের প্রচলিত বিকল্প রূপ (যেমন য়/য়, ড়/ড়, ঢ়/ঢ়) একীভূত করে
 * যাতে বানানভেদ থাকলেও সার্চ নির্ভরযোগ্যভাবে কাজ করে।
 */
export function normalizeBanglaText(input: string): string {
  return input
    .toLowerCase()
    .replace(/\u09AF\u09BC/g, '\u09DF') // য + ় -> য়
    .replace(/\u09A1\u09BC/g, '\u09DC') // ড + ় -> ড়
    .replace(/\u09A2\u09BC/g, '\u09DD') // ঢ + ় -> ঢ়
    .replace(/[\u200B-\u200D\uFEFF]/g, '') // জিরো-উইথ ক্যারেক্টার বাদ
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * বাংলা সমার্থক, বানানভেদ ও সম্পর্কিত শব্দের গ্রুপ।
 * প্রতিটি গ্রুপের যেকোনো শব্দ লিখলে একই গ্রুপের অন্য শব্দযুক্ত ক্যাপশনও পাওয়া যাবে।
 */
const RAW_SYNONYM_GROUPS: string[][] = [
  ['ধৈর্য', 'ধৈর্য্য', 'সবর', 'সাবর', 'সহনশীলতা', 'অপেক্ষা'],
  ['ক্ষমা', 'তওবা', 'তাওবা', 'মাফ', 'ইস্তিগফার', 'ইস্তেগফার', 'ক্ষমাশীল', 'রহমত', 'গুনাহ'],
  ['নামাজ', 'নামায', 'সালাত', 'সিজদা', 'ইবাদত', 'জিকির', 'যিকির', 'কুরআন', 'কোরআন'],
  ['ভরসা', 'তাওয়াক্কুল', 'তাওয়াক্কুল', 'আস্থা', 'নির্ভরতা'],
  ['শোকর', 'শুকর', 'শুকরিয়া', 'কৃতজ্ঞতা', 'আলহামদুলিল্লাহ', 'নিয়ামত', 'নেয়ামত'],
  ['সফলতা', 'সাফল্য', 'লক্ষ্য', 'স্বপ্ন', 'পরিশ্রম', 'অর্জন', 'উন্নতি', 'অধ্যবসায়', 'জয়'],
  ['হতাশা', 'ব্যর্থতা', 'ইতিবাচক', 'ঘুরে দাঁড়ানো', 'আশা', 'মন খারাপ', 'কষ্ট', 'ভেঙে'],
  ['সময়', 'শৃঙ্খলা', 'রুটিন', 'মনোযোগ', 'একাগ্রতা', 'অলসতা'],
  ['আত্মবিশ্বাস', 'মনোবল', 'সাহস', 'শক্তি', 'সক্ষমতা'],
  ['দোয়া', 'মোনাজাত', 'প্রার্থনা', 'মুনাজাত'],
  ['আখিরাত', 'পরকাল', 'দুনিয়া', 'মৃত্যু', 'কবর', 'জান্নাত', 'জীবন'],
  ['রিজিক', 'রিযিক', 'বরকত', 'হালাল'],
  ['চরিত্র', 'আখলাক', 'ভদ্রতা', 'সততা', 'ব্যবহার', 'নম্রতা'],
  ['শান্তি', 'প্রশান্তি', 'সুকুন', 'স্বস্তি', 'স্থিরতা'],
];

const SYNONYM_GROUPS: string[][] = RAW_SYNONYM_GROUPS.map((group) =>
  Array.from(new Set(group.map((term) => normalizeBanglaText(term)).filter(Boolean)))
);

// মডিউল লোডের সময় একবার তৈরি করা O(1) সমার্থক টার্ম → গ্রুপ ইনডেক্স ম্যাপ
const TERM_TO_GROUPS: Map<string, number[]> = (() => {
  const map = new Map<string, number[]>();
  for (let groupIdx = 0; groupIdx < SYNONYM_GROUPS.length; groupIdx++) {
    for (const term of SYNONYM_GROUPS[groupIdx]) {
      const existing = map.get(term);
      if (existing) {
        existing.push(groupIdx);
      } else {
        map.set(term, [groupIdx]);
      }
    }
  }
  return map;
})();

export function getRelatedTerms(token: string): string[] {
  const normalized = normalizeBanglaText(token);
  if (normalized.length < 2) return [];

  const groupIds = TERM_TO_GROUPS.get(normalized);
  if (!groupIds) return [];

  const related = new Set<string>();
  for (const groupIdx of groupIds) {
    for (const term of SYNONYM_GROUPS[groupIdx]) {
      if (term !== normalized) related.add(term);
    }
  }

  return Array.from(related);
}

/**
 * প্রতিটি ক্যাপশনের জন্য একবার প্রি-কম্পিউট করা সার্চ ইন্ডেক্স এন্ট্রি।
 * এর ফলে প্রতি কি-স্ট্রোকে regex নর্মালাইজেশন বা সমার্থক লুপ চালাতে হয় না।
 */
export interface CaptionSearchEntry {
  item: CaptionItem;
  textNorm: string;
  attrNorm: string;
  topicNorm: string;
  catNorm: string;
  fullHay: string;
  synonymKeys: number[]; // এই ক্যাপশনে উপস্থিত সমার্থক গ্রুপগুলোর ইনডেক্স (বিটমাস্ক ছাড়াও ৩০+ গ্রুপ নিরাপদ)
  synonymMask: number; // দ্রুত ৩২-বিট বিটমাস্ক (প্রথম ৩০টি গ্রুপের জন্য O(1) মিল)
}

export function buildCaptionSearchIndex(
  items: CaptionItem[],
  getSubTopicLabel: (item: CaptionItem) => string,
  getCategoryLabel: (item: CaptionItem) => string
): CaptionSearchEntry[] {
  const entries = new Array<CaptionSearchEntry>(items.length);

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const textNorm = normalizeBanglaText(item.text);
    const attrNorm = normalizeBanglaText(item.attribution);
    const topicNorm = normalizeBanglaText(getSubTopicLabel(item));
    const catNorm = normalizeBanglaText(getCategoryLabel(item));
    const fullHay = `${textNorm} ${attrNorm} ${topicNorm} ${catNorm}`;

    let synonymMask = 0;
    const synonymKeys: number[] = [];

    for (let g = 0; g < SYNONYM_GROUPS.length; g++) {
      const group = SYNONYM_GROUPS[g];
      for (let t = 0; t < group.length; t++) {
        if (fullHay.includes(group[t])) {
          synonymKeys.push(g);
          if (g < 30) {
            synonymMask |= 1 << g;
          }
          break;
        }
      }
    }

    entries[i] = {
      item,
      textNorm,
      attrNorm,
      topicNorm,
      catNorm,
      fullHay,
      synonymKeys,
      synonymMask,
    };
  }

  return entries;
}

export interface PreparedSearchToken {
  value: string;
  groupMask: number;
  extraGroups: number[];
}

export interface PreparedSearchQuery {
  normalized: string;
  isShort: boolean; // ১ অক্ষরের কুয়েরিতে ভারী টোকেনাইজেশন ও সমার্থক হিসাব এড়িয়ে যাওয়া হয়
  tokens: PreparedSearchToken[];
}

/**
 * সার্চ কুয়েরি একবার নর্মালাইজ ও টোকেনাইজ করে রাখে,
 * যাতে পুরো লাইব্রেরিতে লুপ চালানোর সময় প্রতিটি আইটেমের জন্য তা আর করতে না হয়।
 */
export function prepareSearchQuery(rawQuery: string): PreparedSearchQuery | null {
  const normalized = normalizeBanglaText(rawQuery);
  if (!normalized) return null;

  if (normalized.length < 2) {
    return {
      normalized,
      isShort: true,
      tokens: [],
    };
  }

  const rawTokens = normalized.split(' ');
  const tokens: PreparedSearchToken[] = [];

  for (let i = 0; i < rawTokens.length; i++) {
    const token = rawTokens[i];
    if (!token) continue;

    let groupMask = 0;
    const extraGroups: number[] = [];
    const groupIds = TERM_TO_GROUPS.get(token);
    if (groupIds) {
      for (let g = 0; g < groupIds.length; g++) {
        const gid = groupIds[g];
        if (gid < 30) {
          groupMask |= 1 << gid;
        } else {
          extraGroups.push(gid);
        }
      }
    }

    tokens.push({ value: token, groupMask, extraGroups });
  }

  return {
    normalized,
    isShort: false,
    tokens,
  };
}

/**
 * প্রি-কম্পিউট করা ইন্ডেক্স এন্ট্রি ও প্রিপেয়ার্ড কুয়েরি দিয়ে অতি-দ্রুত স্কোর নির্ণয় করে।
 * - ০ মানে কোনো মিল নেই
 * - বড় সংখ্যা মানে আরও সরাসরি ও প্রাসঙ্গিক মিল
 */
export function scoreIndexedCaption(
  entry: CaptionSearchEntry,
  prepared: PreparedSearchQuery
): number {
  const q = prepared.normalized;

  // ১. পুরো বাক্যাংশ বা শব্দ সরাসরি মিললে সর্বোচ্চ অগ্রাধিকার
  if (entry.textNorm.includes(q)) return 100;
  if (
    entry.topicNorm.includes(q) ||
    entry.attrNorm.includes(q) ||
    entry.catNorm.includes(q)
  ) {
    return 85;
  }

  // ২. ১ অক্ষরের খুব ছোট ইনপুটে ভারী টোকেন ও সমার্থক হিসাব বাদ দেওয়া হয়
  if (prepared.isShort || prepared.tokens.length === 0) {
    return 0;
  }

  // ৩. একাধিক শব্দ হলে প্রতিটি শব্দ সরাসরি অথবা প্রি-কম্পিউট সমার্থক গ্রুপে মিলিয়ে দেখা
  let score = 0;
  for (let i = 0; i < prepared.tokens.length; i++) {
    const token = prepared.tokens[i];
    if (entry.fullHay.includes(token.value)) {
      score += entry.textNorm.includes(token.value) ? 30 : 20;
      continue;
    }

    let matchedSynonym = false;
    if (token.groupMask !== 0 && (entry.synonymMask & token.groupMask) !== 0) {
      matchedSynonym = true;
    } else if (token.extraGroups.length > 0 && entry.synonymKeys.length > 0) {
      for (let g = 0; g < token.extraGroups.length; g++) {
        if (entry.synonymKeys.includes(token.extraGroups[g])) {
          matchedSynonym = true;
          break;
        }
      }
    }

    if (matchedSynonym) {
      score += 12;
    } else {
      return 0;
    }
  }

  return score;
}

/**
 * একক ক্যাপশন যাচাইয়ের ব্যাকওয়ার্ড-কম্প্যাটিবল হেল্পার।
 */
export function matchAndScoreCaption(
  item: CaptionItem,
  rawQuery: string,
  subTopicLabel: string,
  categoryLabel: string
): number {
  const prepared = prepareSearchQuery(rawQuery);
  if (!prepared) return 1;

  const entry = buildCaptionSearchIndex(
    [item],
    () => subTopicLabel,
    () => categoryLabel
  )[0];
  return scoreIndexedCaption(entry, prepared);
}
