import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clapperboard,
  Copy,
  Image as ImageIcon,
  RefreshCw,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { CAPTIONS_LIBRARY } from '../data/captions';
import { ALL_SUBTOPIC_LABELS } from '../data/themes';
import {
  CaptionCategory,
  CaptionItem,
  CaptionSubTopic,
  CategoryFilter,
} from '../types/studio';
import { toBanglaNumber } from '../utils/banglaDigits';
import { DayOccasion } from '../utils/calendarDates';
import { ScrollReveal } from './ScrollReveal';

interface CaptionGeneratorViewProps {
  activeCaption: string;
  activeAttribution: string;
  onChangeCaption: (text: string) => void;
  onChangeAttribution: (text: string) => void;
  onSendToCard: (caption: string, attribution: string) => void;
  onSendToReel: (caption: string, attribution: string) => void;
  occasionFilter: DayOccasion | null;
  occasionTrigger: number;
  onClearOccasionFilter: () => void;
  categoryFilter: CategoryFilter;
  subTopic: CaptionSubTopic;
  searchQuery: string;
  filteredPool: CaptionItem[];
  totalCaptionCount: number;
  savedPoolCount: number;
  customSaved: CaptionItem[];
  filterSelectionTick: number;
  isFavorite: (id: string) => boolean;
  toggleFavoriteId: (id: string) => void;
  saveCustomCaption: (
    text: string,
    attribution: string,
    category: CaptionCategory
  ) => string | null;
  onChangeCategory: (category: CategoryFilter) => void;
  onChangeSubTopic: (subTopic: CaptionSubTopic) => void;
  onChangeSearchQuery: (query: string) => void;
  onResetSearchFilters: () => void;
}

const CATEGORY_LABELS: Record<CaptionCategory, string> = {
  islamic: 'ইসলামিক',
  motivational: 'মোটিভেশনাল',
};

function shufflePick(pool: CaptionItem[], count: number, excludeIds: string[]): CaptionItem[] {
  if (pool.length === 0) return [];
  const fresh = pool.filter((item) => !excludeIds.includes(item.id));
  const source = fresh.length >= count ? [...fresh] : [...pool];

  for (let i = source.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }
  return source.slice(0, Math.min(count, source.length));
}

function pickBalancedMixed(
  pool: CaptionItem[],
  count: number,
  excludeIds: string[]
): CaptionItem[] {
  const islamicPool = pool.filter((item) => item.category === 'islamic');
  const motivationalPool = pool.filter((item) => item.category === 'motivational');

  if (islamicPool.length === 0 || motivationalPool.length === 0 || count <= 1) {
    return shufflePick(pool, count, excludeIds);
  }

  const startWithIslamic = Math.random() < 0.5;
  const firstCount = Math.ceil(count / 2);
  const secondCount = count - firstCount;

  const firstPicks = shufflePick(
    startWithIslamic ? islamicPool : motivationalPool,
    firstCount,
    excludeIds
  );
  const secondPicks = shufflePick(
    startWithIslamic ? motivationalPool : islamicPool,
    secondCount,
    excludeIds
  );

  const combined: CaptionItem[] = [];
  const maxLen = Math.max(firstPicks.length, secondPicks.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < firstPicks.length) combined.push(firstPicks[i]);
    if (i < secondPicks.length) combined.push(secondPicks[i]);
  }
  return combined.slice(0, count);
}

function pickOccasionCaptions(occasion: DayOccasion, count = 8): CaptionItem[] {
  const categoryPool = CAPTIONS_LIBRARY.filter((item) => item.category === occasion.category);
  const scored = categoryPool.map((item) => {
    const hay = `${item.text} ${item.attribution} ${ALL_SUBTOPIC_LABELS[item.subTopic]}`;
    let score = 0;
    for (const kw of occasion.keywords) {
      if (hay.includes(kw)) score += 3;
    }
    if (occasion.preferredSubTopics.includes(item.subTopic)) {
      score += 1;
    }
    return { item, score, rand: Math.random() };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.rand - b.rand;
  });

  return scored.slice(0, Math.min(count, scored.length)).map((entry) => entry.item);
}

export function CaptionGeneratorView({
  activeCaption,
  activeAttribution,
  onChangeCaption,
  onChangeAttribution,
  onSendToCard,
  onSendToReel,
  occasionFilter,
  occasionTrigger,
  onClearOccasionFilter,
  categoryFilter,
  subTopic,
  searchQuery,
  filteredPool,
  totalCaptionCount,
  savedPoolCount,
  customSaved,
  filterSelectionTick,
  isFavorite,
  toggleFavoriteId,
  saveCustomCaption,
  onChangeCategory,
  onChangeSubTopic,
  onChangeSearchQuery,
  onResetSearchFilters,
}: CaptionGeneratorViewProps) {
  const [batchSize, setBatchSize] = useState<number>(5);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedEditor, setCopiedEditor] = useState<boolean>(false);
  const [listCycle, setListCycle] = useState<number>(0);
  const [highlightedIds, setHighlightedIds] = useState<string[]>([]);
  const captionListTopRef = useRef<HTMLDivElement>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const prevTickRef = useRef<number>(filterSelectionTick);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const [generatedList, setGeneratedList] = useState<CaptionItem[]>(() =>
    pickBalancedMixed(CAPTIONS_LIBRARY, 5, [])
  );

  // হেডারের চিপ বা পপওভার থেকে ক্যাটাগরি/বিষয় পরিবর্তন হলে নতুন ব্যাচ বাছাই করুন
  useEffect(() => {
    if (filterSelectionTick === prevTickRef.current) return;
    prevTickRef.current = filterSelectionTick;
    setListCycle((c) => c + 1);

    if (categoryFilter === 'saved') return;

    const nextPool = CAPTIONS_LIBRARY.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (subTopic !== 'all' && item.subTopic !== subTopic) return false;
      return true;
    });

    setGeneratedList(
      categoryFilter === 'all' && subTopic === 'all'
        ? pickBalancedMixed(nextPool, batchSize, [])
        : shufflePick(nextPool, batchSize, [])
    );
  }, [filterSelectionTick, categoryFilter, subTopic, batchSize]);

  const handleGenerate = (count: number) => {
    if (categoryFilter === 'saved') return;
    onClearOccasionFilter();
    const pool = searchQuery.trim()
      ? CAPTIONS_LIBRARY.filter((item) => {
          if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
          if (subTopic !== 'all' && item.subTopic !== subTopic) return false;
          return true;
        })
      : filteredPool;

    if (searchQuery.trim()) {
      onChangeSearchQuery('');
    }

    const exclude = generatedList.map((item) => item.id);
    const picked =
      categoryFilter === 'all' && subTopic === 'all'
        ? pickBalancedMixed(pool, count, exclude)
        : shufflePick(pool, count, exclude);
    setGeneratedList(picked);
    setListCycle((c) => c + 1);

    const newIds = picked.map((item) => item.id);
    setHighlightedIds(newIds);
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedIds([]);
    }, 1500);

    requestAnimationFrame(() => {
      captionListTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  useEffect(() => {
    if (!occasionFilter || occasionTrigger === 0) return;

    const picked = pickOccasionCaptions(occasionFilter, Math.max(batchSize, 8));
    setGeneratedList(picked);
    setListCycle((c) => c + 1);

    const newIds = picked.map((item) => item.id);
    setHighlightedIds(newIds);
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedIds([]);
    }, 1800);

    const scrollTimer = window.setTimeout(() => {
      captionListTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 90);

    return () => window.clearTimeout(scrollTimer);
  }, [occasionFilter, occasionTrigger, batchSize]);

  const visibleCaptions =
    categoryFilter === 'saved' || searchQuery.trim() ? filteredPool : generatedList;

  const matchingLibraryItem = useMemo(() => {
    const clean = activeCaption.trim();
    if (!clean) return null;
    return CAPTIONS_LIBRARY.find((c) => c.text.trim() === clean) ?? null;
  }, [activeCaption]);

  const matchingCustomItem = useMemo(() => {
    const clean = activeCaption.trim();
    if (!clean) return null;
    return customSaved.find((c) => c.text.trim() === clean) ?? null;
  }, [activeCaption, customSaved]);

  const isEditorFavorited = Boolean(
    (matchingLibraryItem && isFavorite(matchingLibraryItem.id)) || matchingCustomItem
  );

  const handleToggleEditorFavorite = () => {
    if (!activeCaption.trim()) return;
    if (matchingLibraryItem) {
      toggleFavoriteId(matchingLibraryItem.id);
      return;
    }
    if (matchingCustomItem) {
      toggleFavoriteId(matchingCustomItem.id);
      return;
    }
    const targetCat: CaptionCategory =
      categoryFilter === 'motivational' ? 'motivational' : 'islamic';
    saveCustomCaption(activeCaption, activeAttribution, targetCat);
  };

  const handleCopyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 2000);
  };

  const handleCopyEditor = async () => {
    const combined = activeAttribution.trim()
      ? `${activeCaption.trim()}\n— ${activeAttribution.trim()}`
      : activeCaption.trim();
    if (!combined) return;
    try {
      await navigator.clipboard.writeText(combined);
    } catch {
      // ফলের ব্যাকআপ এড়িয়ে যাওয়া হয়েছে
    }
    setCopiedEditor(true);
    setTimeout(() => setCopiedEditor(false), 2000);
  };

  const hasAnyFilter =
    categoryFilter !== 'all' || subTopic !== 'all' || searchQuery.trim() !== '';

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-5 md:py-7">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
        {/* বাম কলাম: শিরোনাম, সক্রিয় ফিল্টার সারাংশ ও জেনারেট করা ক্যাপশন */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-ink">
                ক্যাপশন জেনারেটর
              </h1>
              <span className="text-xs font-medium text-brand-text bg-brand-soft border border-brand-border rounded-full px-3 py-1 tabular-nums whitespace-nowrap">
                {categoryFilter === 'saved'
                  ? `সেভ করা ${toBanglaNumber(filteredPool.length)}টি`
                  : `${toBanglaNumber(filteredPool.length)}টি ক্যাপশন পাওয়া গেছে`}
              </span>
            </div>

            <p className="text-sm text-ink-secondary">
              মোট{' '}
              <span className="tabular-nums font-semibold text-ink">
                {toBanglaNumber(totalCaptionCount)}টি
              </span>{' '}
              বাংলা ক্যাপশন থেকে বাছাই করুন, কপি করুন বা নিজের মতো সম্পাদনা করুন।
            </p>

            {/* সক্রিয় ফিল্টার সারাংশ (কেবল ফিল্টার বা সার্চ চালু থাকলে দেখাবে) */}
            {hasAnyFilter && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {categoryFilter !== 'all' && (
                  <span className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-card border border-line text-xs font-medium text-ink">
                    <span>
                      {categoryFilter === 'saved'
                        ? 'সেভ করা ক্যাপশন'
                        : CATEGORY_LABELS[categoryFilter]}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeCategory('all')}
                      aria-label="ক্যাটাগরি ফিল্টার সরান"
                      className="p-0.5 rounded-full hover:bg-inset transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                )}

                {subTopic !== 'all' && (
                  <span className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-brand-soft border border-brand-border text-xs font-medium text-brand-text">
                    <SlidersHorizontal className="w-3 h-3 shrink-0" />
                    <span className="truncate max-w-[180px] sm:max-w-none">
                      {ALL_SUBTOPIC_LABELS[subTopic]}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeSubTopic('all')}
                      aria-label="বিষয় ফিল্টার সরান"
                      className="p-0.5 rounded-full hover:bg-teal-200/60 dark:hover:bg-teal-800/60 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                )}

                {searchQuery.trim() !== '' && (
                  <span className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-card border border-line text-xs font-medium text-ink-secondary">
                    <span className="truncate max-w-[160px] sm:max-w-[240px]">
                      “{searchQuery.trim()}”
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeSearchQuery('')}
                      aria-label="সার্চ শব্দ মুছুন"
                      className="p-0.5 rounded-full hover:bg-inset transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onChangeCategory('all');
                    onResetSearchFilters();
                  }}
                  className="px-2 py-1 text-xs font-medium text-brand-text hover:underline cursor-pointer whitespace-nowrap"
                >
                  সব রিসেট
                </button>
              </div>
            )}
          </div>

          {/* স্ক্রল অ্যাংকর */}
          <div ref={captionListTopRef} className="scroll-mt-40 md:scroll-mt-44" />

          {occasionFilter && !searchQuery.trim() && categoryFilter !== 'saved' && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-brand-soft border border-brand-border text-xs">
              <div className="flex flex-wrap items-center gap-1.5 text-ink">
                <span className="font-semibold">উপলক্ষ সাজেশন:</span>
                <span>{occasionFilter.badgeLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="text-brand-text tabular-nums">
                  প্রাসঙ্গিক {toBanglaNumber(visibleCaptions.length)}টি ক্যাপশন
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleGenerate(batchSize)}
                className="text-xs font-medium text-brand-text hover:underline cursor-pointer"
              >
                সব ক্যাপশন দেখুন
              </button>
            </div>
          )}

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${categoryFilter}-${subTopic}-${listCycle}-${searchQuery.trim() ? 'q' : 'n'}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-3"
            >
              {visibleCaptions.length === 0 ? (
                categoryFilter === 'saved' && savedPoolCount === 0 ? (
                  <div className="bg-card border border-line rounded-2xl p-8 text-center space-y-3 surface-card-shadow">
                    <div className="w-10 h-10 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center mx-auto">
                      <Star className="w-5 h-5 text-amber-500" />
                    </div>
                    <p className="text-sm font-medium text-ink">
                      এখনো কোনো ক্যাপশন সেভ করা হয়নি
                    </p>
                    <p className="text-xs text-ink-muted max-w-sm mx-auto">
                      যেকোনো ইসলামিক বা মোটিভেশনাল ক্যাপশনের তারকা চিহ্নে চাপ দিন অথবা এডিটর থেকে নিজের ক্যাপশন সেভ করুন।
                    </p>
                    <button
                      type="button"
                      onClick={() => onChangeCategory('all')}
                      className="px-4 py-2 min-h-[40px] text-xs font-medium text-brand-text bg-brand-soft border border-brand-border rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-colors cursor-pointer"
                    >
                      ক্যাপশন দেখুন
                    </button>
                  </div>
                ) : (
                  <div className="bg-card border border-line rounded-2xl p-8 text-center space-y-3 surface-card-shadow">
                    <p className="text-sm font-medium text-ink">
                      আপনার খোঁজার সাথে মিলে এমন কোনো ক্যাপশন পাওয়া যায়নি।
                    </p>
                    <p className="text-xs text-ink-muted">
                      সার্চ বক্স খালি করে অথবা সবগুলো বিষয় নির্বাচন করে আবার চেষ্টা করুন।
                    </p>
                    <button
                      type="button"
                      onClick={onResetSearchFilters}
                      className="px-4 py-2 min-h-[40px] text-xs font-medium text-brand-text bg-brand-soft border border-brand-border rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-colors cursor-pointer"
                    >
                      ফিল্টার রিসেট করুন
                    </button>
                  </div>
                )
              ) : (
                visibleCaptions.map((item, idx) => {
                  const isCopied = copiedId === item.id;
                  const isSelected = activeCaption.trim() === item.text.trim();
                  const isNewlyGenerated = highlightedIds.includes(item.id);
                  const starred = isFavorite(item.id);

                  return (
                    <ScrollReveal
                      key={item.id}
                      delayMs={idx < 3 ? idx * 45 : (idx % 3) * 55}
                    >
                      <article
                        className={`border rounded-2xl p-4 sm:p-5 surface-card-shadow transition-colors duration-300 ${
                          isNewlyGenerated
                            ? 'bg-brand-soft border-brand ring-2 ring-brand/20'
                            : isSelected
                            ? 'bg-card border-brand ring-1 ring-brand/20'
                            : 'bg-card border-line'
                        }`}
                      >
                        {/* মেটাডেটা লাইন ও প্রিয় বাটন */}
                        <div className="flex items-start sm:items-center justify-between gap-2 text-xs text-ink-muted mb-2">
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
                            <span className="font-semibold text-brand-text">
                              {CATEGORY_LABELS[item.category]}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{ALL_SUBTOPIC_LABELS[item.subTopic]}</span>
                            {item.attribution && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{item.attribution}</span>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="tabular-nums text-ink-muted">
                              {toBanglaNumber(item.text.length)} অক্ষর
                            </span>
                            <motion.button
                              whileTap={{ scale: 0.85 }}
                              type="button"
                              onClick={() => toggleFavoriteId(item.id)}
                              aria-label={
                                starred ? 'সেভ তালিকা থেকে সরান' : 'প্রিয় তালিকায় সেভ করুন'
                              }
                              aria-pressed={starred}
                              title={starred ? 'সেভ তালিকা থেকে সরান' : 'সেভ করুন'}
                              className={`min-w-[38px] min-h-[38px] -mr-1.5 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                                starred
                                  ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                                  : 'text-ink-muted hover:text-amber-500 hover:bg-inset'
                              }`}
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  starred ? 'fill-amber-400 text-amber-500' : ''
                                }`}
                              />
                            </motion.button>
                          </div>
                        </div>

                        <p className="text-base md:text-[17px] leading-relaxed text-ink font-medium">
                          {item.text}
                        </p>

                        <div className="mt-4 pt-3 border-t border-line flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2">
                          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={() => handleCopyText(item.text, item.id)}
                              className={`min-h-[40px] px-2.5 sm:px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                                isCopied
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
                                  : 'bg-card-alt text-ink-secondary border-line hover:bg-inset'
                              }`}
                            >
                              {isCopied ? (
                                <>
                                  <Check className="w-3.5 h-3.5 shrink-0" />
                                  কপি হয়েছে
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5 shrink-0" />
                                  কপি করুন
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onChangeCaption(item.text);
                                onChangeAttribution(item.attribution);
                              }}
                              className="min-h-[40px] px-2.5 sm:px-3.5 py-2 text-xs font-medium text-ink-secondary bg-card-alt border border-line rounded-lg hover:bg-inset transition-colors flex items-center justify-center whitespace-nowrap cursor-pointer"
                            >
                              সম্পাদনা করুন
                            </button>
                          </div>

                          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                            <motion.button
                              whileTap={{ scale: 0.96 }}
                              type="button"
                              onClick={() => onSendToCard(item.text, item.attribution)}
                              className="min-h-[40px] px-2.5 sm:px-3 py-2 text-xs font-medium text-brand-text bg-brand-soft border border-brand-border rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                            >
                              <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                              কার্ড তৈরি
                            </motion.button>
                            <motion.button
                              whileTap={{ scale: 0.96 }}
                              type="button"
                              onClick={() => onSendToReel(item.text, item.attribution)}
                              className="min-h-[40px] px-2.5 sm:px-3 py-2 text-xs font-medium text-ink bg-inset border border-line rounded-lg hover:bg-line/70 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                            >
                              <Clapperboard className="w-3.5 h-3.5 shrink-0" />
                              রিল তৈরি
                            </motion.button>
                          </div>
                        </div>
                      </article>
                    </ScrollReveal>
                  );
                })
              )}
            </motion.div>
          </AnimatePresence>

          {/* ক্যাপশন তালিকার নিচে র‍্যান্ডম জেনারেট কন্ট্রোল */}
          {categoryFilter !== 'saved' && (
            <ScrollReveal>
              <div className="bg-card border border-line rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5 surface-card-shadow">
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => handleGenerate(1)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs sm:text-sm font-medium text-ink-secondary bg-card-alt border border-line rounded-xl hover:bg-inset transition-colors flex items-center justify-center whitespace-nowrap cursor-pointer"
                >
                  একটি নতুন ক্যাপশন
                </motion.button>

                <div className="w-full sm:w-auto flex items-stretch border border-line rounded-xl overflow-hidden bg-card-alt">
                  <select
                    aria-label="কতগুলো ক্যাপশন তৈরি হবে"
                    value={batchSize}
                    onChange={(e) => {
                      const next = parseInt(e.target.value, 10);
                      setBatchSize(next);
                      handleGenerate(next);
                    }}
                    className="h-[44px] pl-3 pr-2 text-xs sm:text-sm font-medium text-ink bg-inset border-r border-line focus:outline-none cursor-pointer tabular-nums shrink-0"
                  >
                    <option value={3}>৩টি</option>
                    <option value={5}>৫টি</option>
                    <option value={8}>৮টি</option>
                  </select>
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={() => handleGenerate(batchSize)}
                    className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-brand hover:bg-brand-hover transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span>নতুন {toBanglaNumber(batchSize)}টি দেখুন</span>
                  </motion.button>
                </div>
              </div>
            </ScrollReveal>
          )}
        </div>

        {/* ডান কলাম: কাস্টম ক্যাপশন এডিটর */}
        <aside className="lg:col-span-5 lg:sticky lg:top-[10.75rem]">
          <ScrollReveal delayMs={60}>
            <div className="bg-card border border-line rounded-2xl p-4 sm:p-5 md:p-6 space-y-5 surface-card-shadow transition-colors duration-200">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-ink">
                    কাস্টম ক্যাপশন এডিটর
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    কার্ড বা রিল বানানোর আগে লেখা পরিবর্তন বা নিজের লেখা যোগ করুন
                  </p>
                </div>
                <span className="text-xs tabular-nums text-ink-muted shrink-0">
                  {toBanglaNumber(activeCaption.length)} অক্ষর
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="custom-caption-textarea"
                    className="block text-xs font-medium text-ink-secondary mb-1.5"
                  >
                    মূল ক্যাপশন (বাংলা)
                  </label>
                  <textarea
                    id="custom-caption-textarea"
                    rows={5}
                    value={activeCaption}
                    onChange={(e) => onChangeCaption(e.target.value)}
                    placeholder="এখানে আপনার ইসলামিক বা মোটিভেশনাল বাংলা ক্যাপশন লিখুন..."
                    className="w-full p-3.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted bg-inset border border-line rounded-xl focus:outline-none focus:bg-card focus:border-brand focus:ring-2 focus:ring-brand/15 resize-y"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-attribution-input"
                    className="block text-xs font-medium text-ink-secondary mb-1.5"
                  >
                    ছোট শিরোনাম বা সূত্র (ঐচ্ছিক)
                  </label>
                  <input
                    id="custom-attribution-input"
                    type="text"
                    value={activeAttribution}
                    onChange={(e) => onChangeAttribution(e.target.value)}
                    placeholder="যেমন: সবর ও প্রশান্তি অথবা সূরা আশ-শারহ ভাবনা"
                    className="w-full h-11 px-3.5 text-sm text-ink placeholder:text-ink-muted bg-inset border border-line rounded-xl focus:outline-none focus:bg-card focus:border-brand"
                  />
                </div>
              </div>

              <div className="pt-2 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyEditor}
                    disabled={!activeCaption.trim()}
                    className={`flex-1 min-w-[108px] min-h-[44px] px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium rounded-xl border transition-colors flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer ${
                      copiedEditor
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
                        : 'bg-card-alt text-ink-secondary border-line hover:bg-inset disabled:opacity-50'
                    }`}
                  >
                    {copiedEditor ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        কপি হয়েছে
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 shrink-0" />
                        কপি করুন
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleEditorFavorite}
                    disabled={!activeCaption.trim()}
                    aria-pressed={isEditorFavorited}
                    className={`min-h-[44px] px-3 sm:px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-xl border transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 whitespace-nowrap cursor-pointer ${
                      isEditorFavorited
                        ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                        : 'bg-card-alt text-ink-secondary border-line hover:bg-inset'
                    }`}
                  >
                    <Star
                      className={`w-4 h-4 shrink-0 ${
                        isEditorFavorited ? 'fill-amber-400 text-amber-500' : 'text-ink-muted'
                      }`}
                    />
                    {isEditorFavorited ? 'সেভ করা' : 'সেভ'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onChangeCaption('');
                      onChangeAttribution('');
                    }}
                    className="min-h-[44px] px-3 sm:px-3.5 py-2.5 text-xs sm:text-sm font-medium text-ink-secondary bg-card-alt border border-line rounded-xl hover:bg-inset transition-colors whitespace-nowrap cursor-pointer"
                  >
                    মুছুন
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSendToCard(activeCaption, activeAttribution)}
                    className="min-h-[46px] px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-brand rounded-xl hover:bg-brand-hover transition-colors flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 shrink-0" />
                    কার্ড মেকার
                  </button>

                  <button
                    type="button"
                    onClick={() => onSendToReel(activeCaption, activeAttribution)}
                    className="min-h-[46px] px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-brand-text bg-brand-soft border border-brand-border rounded-xl hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-colors flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Clapperboard className="w-4 h-4 shrink-0" />
                    রিল মেকার
                  </button>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </aside>
      </div>
    </div>
  );
}
