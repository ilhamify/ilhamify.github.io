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

export function getRelatedTerms(token: string): string[] {
  const normalized = normalizeBanglaText(token);
  if (normalized.length < 2) return [];

  const related = new Set<string>();
  for (const group of SYNONYM_GROUPS) {
    if (group.includes(normalized)) {
      for (const term of group) {
        if (term !== normalized) related.add(term);
      }
    }
  }

  return Array.from(related);
}

/**
 * সার্চ কুয়েরি অনুযায়ী ক্যাপশনের মিল যাচাই করে স্কোর রিটার্ন করে।
 * - ০ মানে কোনো মিল নেই
 * - বড় সংখ্যা মানে আরও সরাসরি ও প্রাসঙ্গিক মিল
 */
export function matchAndScoreCaption(
  item: CaptionItem,
  rawQuery: string,
  subTopicLabel: string,
  categoryLabel: string
): number {
  const q = normalizeBanglaText(rawQuery);
  if (!q) return 1;

  const textNorm = normalizeBanglaText(item.text);
  const attrNorm = normalizeBanglaText(item.attribution);
  const topicNorm = normalizeBanglaText(subTopicLabel);
  const catNorm = normalizeBanglaText(categoryLabel);
  const fullHay = `${textNorm} ${attrNorm} ${topicNorm} ${catNorm}`;

  // ১. পুরো বাক্যাংশ বা শব্দ সরাসরি মিললে সর্বোচ্চ অগ্রাধিকার
  if (textNorm.includes(q)) return 100;
  if (topicNorm.includes(q) || attrNorm.includes(q) || catNorm.includes(q)) return 85;

  // ২. একাধিক শব্দ হলে প্রতিটি শব্দ সরাসরি অথবা সমার্থক শব্দ দিয়ে মিলিয়ে দেখা
  const tokens = q.split(' ').filter((t) => t.length > 0);
  if (tokens.length === 0) return 1;

  let score = 0;
  for (const token of tokens) {
    if (fullHay.includes(token)) {
      score += textNorm.includes(token) ? 30 : 20;
      continue;
    }

    const related = getRelatedTerms(token);
    const matchedRelated = related.find((term) => fullHay.includes(term));
    if (matchedRelated) {
      score += textNorm.includes(matchedRelated) ? 14 : 10;
    } else {
      return 0;
    }
  }

  return score;
}
