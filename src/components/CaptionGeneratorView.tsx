import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Clapperboard,
  Copy,
  Hash,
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
import {
  copyTextToClipboard,
  getCaptionHashtags,
} from '../utils/hashtags';
import { CaptionCard } from './CaptionCard';
import { HashtagChipsPreview } from './HashtagChipsPreview';
import { ScrollReveal } from './ScrollReveal';

interface CaptionGeneratorViewProps {
  activeCaption: string;
  activeAttribution: string;
  activeCategory: CaptionCategory | null;
  activeSubTopic: Exclude<CaptionSubTopic, 'all'> | null;
  customHashtags: string;
  onChangeCaption: (text: string) => void;
  onChangeAttribution: (text: string) => void;
  onChangeActiveMeta: (
    category: CaptionCategory | null,
    subTopic: Exclude<CaptionSubTopic, 'all'> | null
  ) => void;
  onChangeCustomHashtags: (value: string) => void;
  onHashtagsCopied: (tagsText: string) => void;
  onSendToCard: (caption: string, attribution: string, item?: CaptionItem) => void;
  onSendToReel: (caption: string, attribution: string, item?: CaptionItem) => void;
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

const PAGE_SIZE = 20;

const CATEGORY_LABELS: Record<CaptionCategory, string> = {
  islamic: 'ইসলামিক',
  motivational: 'মোটিভেশনাল',
};

function shufflePick(pool: CaptionItem[], count: number, excludeIds: string[]): CaptionItem[] {
  if (pool.length === 0) return [];
  const excludeSet = new Set(excludeIds);
  const fresh = pool.filter((item) => !excludeSet.has(item.id));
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
  activeCategory,
  activeSubTopic,
  customHashtags,
  onChangeCaption,
  onChangeAttribution,
  onChangeActiveMeta,
  onChangeCustomHashtags,
  onHashtagsCopied,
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
  const [displayLimit, setDisplayLimit] = useState<number>(PAGE_SIZE);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedEditor, setCopiedEditor] = useState<boolean>(false);
  const [copiedHashtagId, setCopiedHashtagId] = useState<string | null>(null);
  const [copiedEditorHashtags, setCopiedEditorHashtags] = useState<boolean>(false);
  const [highlightedIds, setHighlightedIds] = useState<string[]>([]);
  const captionListTopRef = useRef<HTMLDivElement>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const hashtagTimerRef = useRef<number | null>(null);
  const editorHashtagTimerRef = useRef<number | null>(null);
  const prevTickRef = useRef<number>(filterSelectionTick);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (hashtagTimerRef.current !== null) {
        window.clearTimeout(hashtagTimerRef.current);
      }
      if (editorHashtagTimerRef.current !== null) {
        window.clearTimeout(editorHashtagTimerRef.current);
      }
    };
  }, []);

  const [generatedList, setGeneratedList] = useState<CaptionItem[]>(() =>
    pickBalancedMixed(CAPTIONS_LIBRARY, 5, [])
  );

  // সার্চ বা ফিল্টার বদলালে পেজিনেশন লিমিট শুরুতে (২০টি) রিসেট করুন
  useEffect(() => {
    setDisplayLimit(PAGE_SIZE);
  }, [categoryFilter, subTopic, searchQuery, filterSelectionTick]);

  // হেডারের চিপ বা পপওভার থেকে ক্যাটাগরি/বিষয় পরিবর্তন হলে নতুন ব্যাচ বাছাই করুন
  useEffect(() => {
    if (filterSelectionTick === prevTickRef.current) return;
    prevTickRef.current = filterSelectionTick;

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

  const handleGenerate = useCallback(
    (count: number) => {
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
    },
    [
      categoryFilter,
      onClearOccasionFilter,
      searchQuery,
      subTopic,
      filteredPool,
      onChangeSearchQuery,
      generatedList,
    ]
  );

  useEffect(() => {
    if (!occasionFilter || occasionTrigger === 0) return;

    const picked = pickOccasionCaptions(occasionFilter, Math.max(batchSize, 8));
    setGeneratedList(picked);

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

  const isListView = categoryFilter === 'saved' || searchQuery.trim().length > 0;
  const fullVisibleList = isListView ? filteredPool : generatedList;
  const visibleCaptions = useMemo(
    () => (isListView ? fullVisibleList.slice(0, displayLimit) : fullVisibleList),
    [isListView, fullVisibleList, displayLimit]
  );
  const remainingCount = isListView
    ? Math.max(0, fullVisibleList.length - visibleCaptions.length)
    : 0;

  const highlightedIdSet = useMemo(() => new Set(highlightedIds), [highlightedIds]);
  const trimmedActiveCaption = useMemo(() => activeCaption.trim(), [activeCaption]);

  const matchingLibraryItem = useMemo(() => {
    if (!trimmedActiveCaption) return null;
    return CAPTIONS_LIBRARY.find((c) => c.text.trim() === trimmedActiveCaption) ?? null;
  }, [trimmedActiveCaption]);

  const matchingCustomItem = useMemo(() => {
    if (!trimmedActiveCaption) return null;
    return customSaved.find((c) => c.text.trim() === trimmedActiveCaption) ?? null;
  }, [trimmedActiveCaption, customSaved]);

  const isEditorFavorited = Boolean(
    (matchingLibraryItem && isFavorite(matchingLibraryItem.id)) || matchingCustomItem
  );

  const handleToggleEditorFavorite = () => {
    if (!trimmedActiveCaption) return;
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

  const handleCopyText = useCallback(async (text: string, id: string) => {
    await copyTextToClipboard(text);
    setCopiedId(id);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 2000);
  }, []);

  const handleCopyCardHashtags = useCallback(
    async (item: CaptionItem, tags: string[]) => {
      const tagsText = tags.join(' ');
      await copyTextToClipboard(tagsText);
      setCopiedHashtagId(item.id);
      onHashtagsCopied(tagsText);
      if (hashtagTimerRef.current !== null) {
        window.clearTimeout(hashtagTimerRef.current);
      }
      hashtagTimerRef.current = window.setTimeout(() => {
        setCopiedHashtagId((curr) => (curr === item.id ? null : curr));
      }, 2200);
    },
    [onHashtagsCopied]
  );

  const handleEditCaption = useCallback(
    (item: CaptionItem) => {
      onChangeCaption(item.text);
      onChangeAttribution(item.attribution);
      onChangeActiveMeta(item.category, item.subTopic);
    },
    [onChangeCaption, onChangeAttribution, onChangeActiveMeta]
  );

  const handleCopyEditor = async () => {
    const combined = activeAttribution.trim()
      ? `${activeCaption.trim()}\n— ${activeAttribution.trim()}`
      : activeCaption.trim();
    if (!combined) return;
    await copyTextToClipboard(combined);
    setCopiedEditor(true);
    setTimeout(() => setCopiedEditor(false), 2000);
  };

  const editorHashtags = useMemo(() => {
    if (!trimmedActiveCaption) return [];
    const resolvedCategory =
      matchingLibraryItem?.category ??
      matchingCustomItem?.category ??
      activeCategory ??
      (categoryFilter === 'islamic' || categoryFilter === 'motivational'
        ? categoryFilter
        : null);
    const resolvedSubTopic =
      matchingLibraryItem?.subTopic ??
      matchingCustomItem?.subTopic ??
      activeSubTopic ??
      (subTopic !== 'all' ? subTopic : null);
    return getCaptionHashtags({
      text: trimmedActiveCaption,
      attribution: activeAttribution,
      category: resolvedCategory,
      subTopic: resolvedSubTopic,
      topic: resolvedSubTopic ? ALL_SUBTOPIC_LABELS[resolvedSubTopic] : null,
      hashtags: matchingLibraryItem?.hashtags ?? matchingCustomItem?.hashtags,
      customHashtags,
    });
  }, [
    trimmedActiveCaption,
    activeAttribution,
    activeCategory,
    activeSubTopic,
    categoryFilter,
    subTopic,
    matchingLibraryItem,
    matchingCustomItem,
    customHashtags,
  ]);

  const handleCopyEditorHashtags = async () => {
    if (editorHashtags.length === 0) return;
    const tagsText = editorHashtags.join(' ');
    await copyTextToClipboard(tagsText);
    setCopiedEditorHashtags(true);
    onHashtagsCopied(tagsText);
    if (editorHashtagTimerRef.current !== null) {
      window.clearTimeout(editorHashtagTimerRef.current);
    }
    editorHashtagTimerRef.current = window.setTimeout(() => {
      setCopiedEditorHashtags(false);
    }, 2200);
  };

  const hasAnyFilter =
    categoryFilter !== 'all' || subTopic !== 'all' || searchQuery.trim() !== '';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 md:py-7">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
        {/* বাম কলাম: শিরোনাম, সক্রিয় ফিল্টার সারাংশ ও জেনারেট/সার্চ করা ক্যাপশন */}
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

            {/* সক্রিয় ফিল্টার সারাংশ */}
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
          <div ref={captionListTopRef} className="scroll-mt-4" />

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

          {/* দ্রুত ও হালকা ক্যাপশন তালিকা (পেজিনেটেড + React.memo কার্ড) */}
          <div className="space-y-3">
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
              <>
                {visibleCaptions.map((item) => (
                  <CaptionCard
                    key={item.id}
                    item={item}
                    customHashtags={customHashtags}
                    isCopied={copiedId === item.id}
                    isHashtagCopied={copiedHashtagId === item.id}
                    isSelected={trimmedActiveCaption === item.text.trim()}
                    isNewlyGenerated={highlightedIdSet.has(item.id)}
                    starred={isFavorite(item.id)}
                    onCopy={handleCopyText}
                    onCopyHashtags={handleCopyCardHashtags}
                    onToggleFavorite={toggleFavoriteId}
                    onEdit={handleEditCaption}
                    onSendToCard={onSendToCard}
                    onSendToReel={onSendToReel}
                  />
                ))}

                {/* সার্চ/সেভ তালিকায় প্রাথমিক লিমিট শেষে "আরও দেখুন" পেজিনেশন */}
                {isListView && fullVisibleList.length > PAGE_SIZE && (
                  <div className="pt-2 flex flex-col items-center gap-2">
                    <span className="text-xs text-ink-muted tabular-nums">
                      দেখানো হচ্ছে {toBanglaNumber(visibleCaptions.length)} /{' '}
                      {toBanglaNumber(fullVisibleList.length)}টি ক্যাপশন
                    </span>
                    {remainingCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setDisplayLimit((prev) => prev + PAGE_SIZE)}
                        className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 text-sm font-semibold text-brand-text bg-card border border-brand-border rounded-xl hover:bg-brand-soft transition-colors active:scale-[0.98] flex items-center justify-center gap-2 surface-card-shadow cursor-pointer"
                      >
                        <ChevronDown className="w-4 h-4 shrink-0" />
                        <span>
                          আরও দেখুন ({toBanglaNumber(Math.min(PAGE_SIZE, remainingCount))}টি · বাকি{' '}
                          {toBanglaNumber(remainingCount)}টি)
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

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
        <aside className="lg:col-span-5 lg:sticky lg:top-6">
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
                <div>
                  <label
                    htmlFor="custom-hashtags-input"
                    className="block text-xs font-medium text-ink-secondary mb-1.5"
                  >
                    কাস্টম হ্যাশট্যাগ (ঐচ্ছিক)
                  </label>
                  <input
                    id="custom-hashtags-input"
                    type="text"
                    value={customHashtags}
                    onChange={(e) => onChangeCustomHashtags(e.target.value)}
                    placeholder="যেমন: #শুক্রবার #মনশান্তি (ফাঁকা রাখলে স্বয়ংক্রিয়)"
                    className="w-full h-10 px-3.5 text-sm text-ink placeholder:text-ink-muted bg-inset border border-line rounded-xl focus:outline-none focus:bg-card focus:border-brand"
                  />
                </div>
                {editorHashtags.length > 0 && (
                  <HashtagChipsPreview
                    hashtags={editorHashtags}
                    initialVisible={9}
                    label="এই ক্যাপশনের হ্যাশট্যাগ"
                    defaultExpanded
                    className="pt-1"
                  />
                )}
              </div>

              <div className="pt-2 space-y-2.5">
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyEditor}
                    disabled={!trimmedActiveCaption}
                    className={`min-h-[44px] px-3 sm:px-3.5 py-2.5 sm:flex-1 text-xs sm:text-sm font-medium rounded-xl border transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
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
                    onClick={handleCopyEditorHashtags}
                    disabled={!trimmedActiveCaption}
                    aria-label="প্রাসঙ্গিক হ্যাশট্যাগ কপি করুন"
                    className={`min-h-[44px] px-3 sm:px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-xl border transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                      copiedEditorHashtags
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
                        : 'bg-card-alt text-ink-secondary border-line hover:bg-inset'
                    }`}
                  >
                    {copiedEditorHashtags ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>কপি হয়েছে</span>
                      </>
                    ) : (
                      <>
                        <Hash className="w-4 h-4 shrink-0" />
                        <span>হ্যাশট্যাগ কপি</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleEditorFavorite}
                    disabled={!trimmedActiveCaption}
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
                      onChangeActiveMeta(null, null);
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
