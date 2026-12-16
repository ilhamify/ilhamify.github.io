import { CaptionCategory, IslamicSubTopic, MotivationalSubTopic } from '../types/studio';
import { toBanglaNumber } from './banglaDigits';

export type HijriOffset = -1 | 0 | 1;

export interface BanglaDateInfo {
  day: number;
  monthIndex: number; // 0..11
  monthName: string;
  year: number;
  weekdayIndex: number; // 0 (রবিবার) .. 6 (শনিবার)
  weekdayName: string;
  formatted: string;
}

export interface HijriDateInfo {
  day: number;
  monthIndex: number; // 0..11
  monthName: string;
  year: number;
  formatted: string;
}

export interface DayOccasion {
  id: string;
  isSpecial: boolean;
  tone: 'emerald' | 'amber' | 'teal' | 'neutral';
  badgeLabel: string;
  title: string;
  subtitle: string;
  buttonLabel: string;
  category: CaptionCategory;
  preferredSubTopics: (IslamicSubTopic | MotivationalSubTopic)[];
  keywords: string[];
}

const BANGLA_WEEKDAYS = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
] as const;

const BANGLA_MONTHS = [
  'বৈশাখ',
  'জ্যৈষ্ঠ',
  'আষাঢ়',
  'শ্রাবণ',
  'ভাদ্র',
  'আশ্বিন',
  'কার্তিক',
  'অগ্রহায়ণ',
  'পৌষ',
  'মাঘ',
  'ফাল্গুন',
  'চৈত্র',
] as const;

const HIJRI_MONTHS = [
  'মহররম',
  'সফর',
  'রবিউল আউয়াল',
  'রবিউস সানি',
  'জমাদিউল আউয়াল',
  'জমাদিউস সানি',
  'রজব',
  'শাবান',
  'রমজান',
  'শাওয়াল',
  'জিলকদ',
  'জিলহজ',
] as const;

function isGregorianLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function toLocalNoon(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
}

/**
 * বাংলাদেশের সংশোধিত বাংলা একাডেমি পঞ্জিকা (২০১৯ সংস্কার) অনুযায়ী বাংলা তারিখ।
 * বৈশাখ-আশ্বিন: ৩১ দিন, কার্তিক-মাঘ ও চৈত্র: ৩০ দিন, ফাল্গুন: ২৯ দিন (অধিবর্ষে ৩০ দিন)।
 */
export function getRevisedBanglaDate(inputDate: Date): BanglaDateInfo {
  const local = toLocalNoon(inputDate);
  const gYear = local.getFullYear();
  const gMonth = local.getMonth() + 1;
  const gDay = local.getDate();

  const onOrAfterBoishakh = gMonth > 4 || (gMonth === 4 && gDay >= 14);
  const banglaYear = onOrAfterBoishakh ? gYear - 593 : gYear - 594;
  const boishakhStartYear = onOrAfterBoishakh ? gYear : gYear - 1;
  const boishakhStart = new Date(boishakhStartYear, 3, 14, 12, 0, 0, 0);

  // ফাল্গুন মাস পড়ে boishakhStartYear + 1 খ্রিষ্টাব্দে
  const falgunInLeapYear = isGregorianLeapYear(boishakhStartYear + 1);
  const monthLengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, falgunInLeapYear ? 30 : 29, 30];

  let remainingDays = Math.round((local.getTime() - boishakhStart.getTime()) / 86400000);
  if (remainingDays < 0) remainingDays = 0;

  let monthIndex = 0;
  while (monthIndex < 11 && remainingDays >= monthLengths[monthIndex]) {
    remainingDays -= monthLengths[monthIndex];
    monthIndex++;
  }

  const day = remainingDays + 1;
  const monthName = BANGLA_MONTHS[monthIndex];
  const weekdayIndex = local.getDay();
  const weekdayName = BANGLA_WEEKDAYS[weekdayIndex];

  return {
    day,
    monthIndex,
    monthName,
    year: banglaYear,
    weekdayIndex,
    weekdayName,
    formatted: `${toBanglaNumber(day)} ${monthName} ${toBanglaNumber(banglaYear)} বঙ্গাব্দ`,
  };
}

function getKuwaitiTabularHijri(date: Date): { day: number; month: number; year: number } {
  let day = date.getDate();
  let month = date.getMonth();
  let year = date.getFullYear();

  let m = month + 1;
  let y = year;
  if (m < 3) {
    y -= 1;
    m += 12;
  }

  let a = Math.floor(y / 100);
  let b = 2 - a + Math.floor(a / 4);
  if (y < 1583) b = 0;
  if (y === 1582) {
    if (m > 10) b = -10;
    if (m === 10) {
      b = 0;
      if (day > 4) b = -10;
    }
  }

  const jd =
    Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524;

  b = 0;
  if (jd > 2299160) {
    a = Math.floor((jd - 1867216.25) / 36524.25);
    b = 1 + a - Math.floor(a / 4);
  }

  const epoch = 1948084;
  const iYear = 10631 / 30;
  const shift1 = 8.01 / 60;

  let z = jd - epoch;
  const cyc = Math.floor(z / 10631);
  z -= 10631 * cyc;
  const j = Math.floor((z - shift1) / iYear);
  const hYear = 30 * cyc + j;
  z -= Math.floor(j * iYear + shift1);
  let hMonth = Math.floor((z + 28.5001) / 29.5);
  if (hMonth === 13) hMonth = 12;
  const hDay = z - Math.floor(29.5001 * hMonth - 29);

  return {
    day: Math.max(1, Math.min(30, hDay)),
    month: Math.max(1, Math.min(12, hMonth)),
    year: hYear,
  };
}

function extractIntlHijri(date: Date, calendarId: string): { day: number; month: number; year: number } | null {
  try {
    const formatter = new Intl.DateTimeFormat(`en-u-ca-${calendarId}`, {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(date);
    const dayStr = parts.find((p) => p.type === 'day')?.value ?? '';
    const monthStr = parts.find((p) => p.type === 'month')?.value ?? '';
    const yearStr = parts.find((p) => p.type === 'year')?.value ?? '';

    const day = parseInt(dayStr.replace(/\D/g, ''), 10);
    const month = parseInt(monthStr.replace(/\D/g, ''), 10);
    const year = parseInt(yearStr.replace(/\D/g, ''), 10);

    if (
      Number.isFinite(day) &&
      Number.isFinite(month) &&
      Number.isFinite(year) &&
      day >= 1 &&
      day <= 30 &&
      month >= 1 &&
      month <= 12 &&
      year >= 1300 &&
      year <= 1700
    ) {
      return { day, month, year };
    }
    return null;
  } catch {
    return null;
  }
}

export function getHijriDate(inputDate: Date, offsetDays: HijriOffset = 0): HijriDateInfo {
  const adjusted = toLocalNoon(inputDate);
  adjusted.setDate(adjusted.getDate() + offsetDays);

  const parsed =
    extractIntlHijri(adjusted, 'islamic-umalqura') ??
    extractIntlHijri(adjusted, 'islamic-civil') ??
    getKuwaitiTabularHijri(adjusted);

  const monthIndex = parsed.month - 1;
  const monthName = HIJRI_MONTHS[monthIndex] ?? HIJRI_MONTHS[0];

  return {
    day: parsed.day,
    monthIndex,
    monthName,
    year: parsed.year,
    formatted: `${toBanglaNumber(parsed.day)} ${monthName} ${toBanglaNumber(parsed.year)} হিজরি`,
  };
}

export function getDayOccasion(
  inputDate: Date,
  bangla: BanglaDateInfo,
  hijri: HijriDateInfo
): DayOccasion {
  const local = toLocalNoon(inputDate);
  const gMonth = local.getMonth() + 1;
  const gDay = local.getDate();
  const isFriday = local.getDay() === 5;
  const hMonth = hijri.monthIndex + 1; // 1..12
  const hDay = hijri.day;

  // ১. ঈদুল ফিতর (১–৩ শাওয়াল)
  if (hMonth === 10 && hDay >= 1 && hDay <= 3) {
    return {
      id: 'eid-ul-fitr',
      isSpecial: true,
      tone: 'emerald',
      badgeLabel: 'ঈদ মোবারক',
      title: 'ঈদুল ফিতর মোবারক · তাকাব্বালাল্লাহু মিন্না ওয়া মিনকুম',
      subtitle: 'শোকর, ভালোবাসা ও ভ্রাতৃত্বের আনন্দে প্রিয়জনদের জন্য বিশেষ ঈদ ক্যাপশন বেছে নিন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'islamic',
      preferredSubTopics: ['shukr', 'tawbah', 'life_akhirah'],
      keywords: ['শোকর', 'কৃতজ্ঞ', 'আনন্দ', 'আত্মীয়', 'ক্ষমা', 'হাসি', 'ভালোবাসা', 'দোয়া'],
    };
  }

  // ২. ঈদুল আজহা (১০–১২ জিলহজ)
  if (hMonth === 12 && hDay >= 10 && hDay <= 12) {
    return {
      id: 'eid-ul-adha',
      isSpecial: true,
      tone: 'emerald',
      badgeLabel: 'ঈদুল আজহা',
      title: 'ঈদুল আজহা মোবারক · ত্যাগ ও শোকরের পবিত্র উৎসব',
      subtitle: 'ত্যাগ, দানশীলতা ও কৃতজ্ঞতার অনুভূতি প্রকাশে প্রাসঙ্গিক ইসলামিক ক্যাপশন দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'islamic',
      preferredSubTopics: ['shukr', 'tawakkul', 'life_akhirah'],
      keywords: ['ত্যাগ', 'দান', 'শোকর', 'কৃতজ্ঞ', 'অসহায়', 'ক্ষমা', 'দোয়া', 'আত্মীয়'],
    };
  }

  // ৩. পবিত্র আরাফাহ দিবস (৯ জিলহজ)
  if (hMonth === 12 && hDay === 9) {
    return {
      id: 'arafah-day',
      isSpecial: true,
      tone: 'amber',
      badgeLabel: 'আরাফাহ দিবস',
      title: 'আজ পবিত্র আরাফাহ দিবস · দোয়া ও ক্ষমা চাওয়ার শ্রেষ্ঠ দিন',
      subtitle: 'জিকির, তওবা ও আন্তরিক দোয়ার প্রাসঙ্গিক বাংলা ক্যাপশনগুলো একসাথে দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'islamic',
      preferredSubTopics: ['quran_salah', 'tawbah', 'shukr'],
      keywords: ['দোয়া', 'মুনাজাত', 'ক্ষমা', 'তওবা', 'জিকির', 'ইস্তিগফার', 'রহমত'],
    };
  }

  // ৪. লাইলাতুল কদর ও রমজানের শেষ দশক (২১, ২৩, ২৫, ২৭, ২৯ রমজান)
  if (hMonth === 9 && hDay >= 21 && hDay % 2 === 1) {
    return {
      id: 'laylatul-qadr',
      isSpecial: true,
      tone: 'amber',
      badgeLabel: 'রমজানের শেষ দশক',
      title: 'বরকতময় রাত ও ইবাদতের প্রহর · কদর অন্বেষণের রাত',
      subtitle: 'রাতের দোয়া, কুরআন ও ক্ষমা প্রার্থনামূলক হৃদয়স্পর্শী ক্যাপশনগুলো দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'islamic',
      preferredSubTopics: ['quran_salah', 'tawbah', 'tawakkul'],
      keywords: ['কদর', 'রাত', 'কুরআন', 'দোয়া', 'ক্ষমা', 'তওবা', 'তাহাজ্জুদ', 'মুনাজাত'],
    };
  }

  // ৫. জুম্মা মোবারক + পবিত্র রমজান
  if (isFriday && hMonth === 9) {
    return {
      id: 'jumma-ramadan',
      isSpecial: true,
      tone: 'emerald',
      badgeLabel: 'জুম্মা ও রমজান',
      title: `জুম্মা মোবারক · পবিত্র রমজানের ${toBanglaNumber(hDay)}তম দিন`,
      subtitle: 'জুমার দরুদ, রমজানের রোজা ও দোয়া-জিকির বিষয়ক বাছাই করা ক্যাপশন দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'islamic',
      preferredSubTopics: ['quran_salah', 'sabr', 'tawbah'],
      keywords: ['জুমা', 'জুমার', 'দরুদ', 'রোজা', 'কুরআন', 'দোয়া', 'নামাজ', 'ক্ষমা'],
    };
  }

  // ৬. পবিত্র শবে বরাত (১৪–১৫ শাবান)
  if (hMonth === 8 && (hDay === 14 || hDay === 15)) {
    return {
      id: 'shab-e-barat',
      isSpecial: true,
      tone: 'amber',
      badgeLabel: 'শবে বরাত',
      title: 'পবিত্র শবে বরাত · তওবা, ক্ষমা ও নতুনভাবে ফিরে আসার উপলক্ষ',
      subtitle: 'ক্ষমা প্রার্থনা, হৃদয়ের নরমতা ও দোয়া সম্পর্কিত বিশেষ ক্যাপশনগুলো দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'islamic',
      preferredSubTopics: ['tawbah', 'quran_salah', 'life_akhirah'],
      keywords: ['ক্ষমা', 'তওবা', 'রাত', 'দোয়া', 'ইস্তিগফার', 'মুনাজাত', 'রহমত'],
    };
  }

  // ৭. পবিত্র শবে মেরাজ (২৭ রজব)
  if (hMonth === 7 && hDay === 27) {
    return {
      id: 'shab-e-meraj',
      isSpecial: true,
      tone: 'teal',
      badgeLabel: 'শবে মেরাজ',
      title: 'পবিত্র শবে মেরাজ · সালাত ও আল্লাহর নৈকট্যের স্মরণ',
      subtitle: 'নামাজ, সিজদা ও রবের নৈকট্য নিয়ে সুন্দর ইসলামিক ক্যাপশন বেছে নিন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'islamic',
      preferredSubTopics: ['quran_salah', 'tawakkul', 'life_akhirah'],
      keywords: ['নামাজ', 'সালাত', 'সিজদা', 'দোয়া', 'রাত', 'কুরআন', 'রব'],
    };
  }

  // ৮. পবিত্র আশুরা (১০ মহররম)
  if (hMonth === 1 && hDay === 10) {
    return {
      id: 'ashura',
      isSpecial: true,
      tone: 'amber',
      badgeLabel: 'পবিত্র আশুরা',
      title: 'পবিত্র আশুরা · সত্য, ধৈর্য ও আত্মত্যাগের শিক্ষা',
      subtitle: 'সবর, সত্যনিষ্ঠা ও আখিরাতের ভাবনা বিষয়ক ক্যাপশনগুলো একসাথে দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'islamic',
      preferredSubTopics: ['sabr', 'tawakkul', 'life_akhirah'],
      keywords: ['সবর', 'ধৈর্য', 'সত্য', 'তওবা', 'ক্ষমা', 'দোয়া', 'আখিরাত'],
    };
  }

  // ৯. হিজরি নববর্ষ (১ মহররম)
  if (hMonth === 1 && hDay === 1) {
    return {
      id: 'hijri-new-year',
      isSpecial: true,
      tone: 'teal',
      badgeLabel: 'হিজরি নববর্ষ',
      title: `হিজরি নববর্ষ ${toBanglaNumber(hijri.year)} মোবারক · নতুন বছরের কল্যাণ কামনা`,
      subtitle: 'নতুন বছরের শুরুতে তাওয়াক্কুল, শোকর ও আত্মশুদ্ধিমূলক ক্যাপশন বেছে নিন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'islamic',
      preferredSubTopics: ['tawakkul', 'shukr', 'life_akhirah'],
      keywords: ['সময়', 'নতুন', 'দোয়া', 'শোকর', 'আখিরাত', 'আয়ু', 'আমল'],
    };
  }

  // ১০. পবিত্র রবিউল আউয়াল (১২ রবিউল আউয়াল)
  if (hMonth === 3 && hDay === 12) {
    return {
      id: 'rabiul-awwal',
      isSpecial: true,
      tone: 'emerald',
      badgeLabel: 'সীরাত স্মরণ',
      title: 'পবিত্র ১২ রবিউল আউয়াল · নবীজির (সা.) আদর্শ ও উত্তম চরিত্রের স্মরণ',
      subtitle: 'দরুদ, কোমল ব্যবহার ও উত্তম চরিত্র বিষয়ক অনুপ্রেরণামূলক ক্যাপশন দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'islamic',
      preferredSubTopics: ['life_akhirah', 'quran_salah', 'tawbah'],
      keywords: ['দরুদ', 'নবীজি', 'চরিত্র', 'ভদ্র', 'দয়া', 'কোমল', 'সত্য'],
    };
  }

  // ১১. সাপ্তাহিক শুক্রবার — জুম্মা মোবারক
  if (isFriday) {
    return {
      id: 'jumma-mubarak',
      isSpecial: true,
      tone: 'emerald',
      badgeLabel: 'জুম্মা মোবারক',
      title: 'জুম্মা মোবারক · দরুদ, কুরআন তিলাওয়াত ও দোয়া কবুলের বরকতময় দিন',
      subtitle: 'জুমার দিন শেয়ার করার জন্য বাছাই করা ইসলামিক ক্যাপশনগুলো এক ক্লিকেই দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'islamic',
      preferredSubTopics: ['quran_salah', 'shukr', 'tawbah'],
      keywords: ['জুমা', 'জুমার', 'দরুদ', 'দোয়া', 'কুরআন', 'নামাজ', 'সালাত', 'রহমত'],
    };
  }

  // ১২. পবিত্র রমজান (অন্যান্য দিন)
  if (hMonth === 9) {
    return {
      id: 'ramadan',
      isSpecial: true,
      tone: 'emerald',
      badgeLabel: 'মাহে রমজান',
      title: `মাহে রমজান · আজ ${toBanglaNumber(hDay)} রমজান ${toBanglaNumber(hijri.year)} হিজরি`,
      subtitle: 'রোজা, সবর, কুরআন ও ইস্তিগফার বিষয়ক হৃদয়স্পর্শী ক্যাপশনগুলো দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'islamic',
      preferredSubTopics: ['sabr', 'quran_salah', 'tawbah'],
      keywords: ['রোজা', 'সবর', 'কুরআন', 'দোয়া', 'ক্ষমা', 'তওবা', 'দান', 'শোকর'],
    };
  }

  // ১৩. জিলহজের প্রথম ১০ দিন (১–৮ জিলহজ)
  if (hMonth === 12 && hDay >= 1 && hDay <= 8) {
    return {
      id: 'dhul-hijjah-ten',
      isSpecial: true,
      tone: 'teal',
      badgeLabel: 'জিলহজের দশক',
      title: `জিলহজের বরকতময় দশক · আজ ${toBanglaNumber(hDay)} জিলহজ`,
      subtitle: 'নেক আমল, শোকর ও জিকির বিষয়ক প্রাসঙ্গিক ক্যাপশনগুলো দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'islamic',
      preferredSubTopics: ['shukr', 'quran_salah', 'tawakkul'],
      keywords: ['জিকির', 'শোকর', 'দান', 'দোয়া', 'আমল', 'ইবাদত'],
    };
  }

  // ১৪. বাংলা নববর্ষ — পহেলা বৈশাখ (১ বৈশাখ)
  if (bangla.monthIndex === 0 && bangla.day === 1) {
    return {
      id: 'pohela-boishakh',
      isSpecial: true,
      tone: 'amber',
      badgeLabel: 'শুভ নববর্ষ',
      title: `শুভ বাংলা নববর্ষ ${toBanglaNumber(bangla.year)} · পহেলা বৈশাখের শুভেচ্ছা`,
      subtitle: 'নতুন বছরের নতুন শুরু, আশাবাদ ও ইতিবাচক চিন্তার ক্যাপশনগুলো দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'motivational',
      preferredSubTopics: ['positivity', 'goals', 'confidence'],
      keywords: ['নতুন', 'শুরু', 'আশা', 'স্বপ্ন', 'লক্ষ্য', 'কৃতজ্ঞ', 'হাসি'],
    };
  }

  // ১৫. আন্তর্জাতিক মাতৃভাষা দিবস (২১ ফেব্রুয়ারি)
  if (gMonth === 2 && gDay === 21) {
    return {
      id: 'ekushey-february',
      isSpecial: true,
      tone: 'teal',
      badgeLabel: 'একুশে ফেব্রুয়ারি',
      title: 'মহান শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস · বাংলা ভাষার প্রতি বিনম্র শ্রদ্ধা',
      subtitle: 'ভাষা, মর্যাদা ও আত্মবিশ্বাস নিয়ে লেখা প্রাসঙ্গিক বাংলা ক্যাপশন দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'motivational',
      preferredSubTopics: ['confidence', 'resilience', 'positivity'],
      keywords: ['ভাষা', 'শ্রদ্ধা', 'সাহস', 'মর্যাদা', 'ত্যাগ', 'আত্মসম্মান'],
    };
  }

  // ১৬. মহান স্বাধীনতা দিবস (২৬ মার্চ)
  if (gMonth === 3 && gDay === 26) {
    return {
      id: 'independence-day',
      isSpecial: true,
      tone: 'emerald',
      badgeLabel: 'স্বাধীনতা দিবস',
      title: 'মহান স্বাধীনতা ও জাতীয় দিবস · বীর শহীদদের প্রতি গভীর শ্রদ্ধা',
      subtitle: 'সাহস, ঘুরে দাঁড়ানো ও দেশপ্রেমমূলক অনুপ্রেরণার ক্যাপশনগুলো দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'motivational',
      preferredSubTopics: ['resilience', 'confidence', 'goals'],
      keywords: ['স্বাধীন', 'সাহস', 'ত্যাগ', 'সম্মান', 'দায়িত্ব', 'সংগ্রাম'],
    };
  }

  // ১৭. মহান বিজয় দিবস (১৬ ডিসেম্বর)
  if (gMonth === 12 && gDay === 16) {
    return {
      id: 'victory-day',
      isSpecial: true,
      tone: 'emerald',
      badgeLabel: 'বিজয় দিবস',
      title: 'মহান বিজয় দিবস · ১৬ ডিসেম্বর বীর মুক্তিযোদ্ধাদের প্রতি বিনম্র শ্রদ্ধা',
      subtitle: 'বিজয়ের প্রেরণা, ধৈর্য ও কৃতজ্ঞতা প্রকাশের উপযোগী ক্যাপশনগুলো দেখুন।',
      buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
      category: 'motivational',
      preferredSubTopics: ['resilience', 'confidence', 'goals'],
      keywords: ['বিজয়', 'সাহস', 'লড়াই', 'ধৈর্য', 'কৃতজ্ঞ', 'স্বপ্ন', 'সাফল্য'],
    };
  }

  // ১৮. সাধারণ দিন — পরিচ্ছন্ন দৈনিক স্ট্যাটাস
  return {
    id: 'daily-reflection',
    isSpecial: false,
    tone: 'neutral',
    badgeLabel: 'আজকের দিন',
    title: 'প্রতিটি নতুন দিনই শোকর, সৎ প্রচেষ্টা ও সুন্দর শুরু করার সুযোগ',
    subtitle: 'আজকের তারিখের সাথে মানানসই শান্ত ও অর্থবহ কিছু ক্যাপশন এক ক্লিকেই দেখুন।',
    buttonLabel: 'এই দিনের ক্যাপশন দেখুন',
    category: 'islamic',
    preferredSubTopics: ['shukr', 'tawakkul', 'sabr'],
    keywords: ['আজকের', 'সকাল', 'শোকর', 'নতুন', 'সময়', 'প্রশান্তি', 'দোয়া'],
  };
}
