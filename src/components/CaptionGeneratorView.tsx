import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Clapperboard,
  Copy,
  Image as ImageIcon,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { CAPTIONS_LIBRARY } from '../data/captions';
import {
  ALL_SUBTOPIC_LABELS,
  ISLAMIC_SUBTOPICS,
  MOTIVATIONAL_SUBTOPICS,
} from '../data/themes';
import { useFavoriteCaptions } from '../hooks/useFavoriteCaptions';
import {
  CaptionCategory,
  CaptionItem,
  CaptionSubTopic,
} from '../types/studio';
import { toBanglaNumber } from '../utils/banglaDigits';
import { DayOccasion } from '../utils/calendarDates';
import { matchAndScoreCaption } from '../utils/captionSearch';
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
}

const CATEGORY_ORDER: CaptionCategory[] = ['islamic', 'motivational'];

const CATEGORY_LABELS: Record<CaptionCategory, string> = {
  islamic: 'ইসলামিক',
  motivational: 'মোটিভেশনাল',
};

type CategoryFilter = 'all' | CaptionCategory | 'saved';

function interleaveCaptions(items: CaptionItem[]): CaptionItem[] {
  const islamic = items.filter((item) => item.category === 'islamic');
  const motivational = items.filter((item) => item.category === 'motivational');
  if (islamic.length === 0 || motivational.length === 0) return items;

  const mixed: CaptionItem[] = [];
  const maxLen = Math.max(islamic.length, motivational.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < islamic.length) mixed.push(islamic[i]);
    if (i < motivational.length) mixed.push(motivational[i]);
  }
  return mixed;
}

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
}: CaptionGeneratorViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [categoryMenuOpen, setCategoryMenuOpen] = useState<boolean>(false);
  const [keywordMenuOpen, setKeywordMenuOpen] = useState<boolean>(false);
  const [subTopic, setSubTopic] = useState<CaptionSubTopic>('all');
  const [batchSize, setBatchSize] = useState<number>(5);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedEditor, setCopiedEditor] = useState<boolean>(false);
  const [listCycle, setListCycle] = useState<number>(0);
  const [highlightedIds, setHighlightedIds] = useState<string[]>([]);
  const captionListTopRef = useRef<HTMLDivElement>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const categoryMenuRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!categoryMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        categoryMenuRef.current &&
        !categoryMenuRef.current.contains(event.target as Node)
      ) {
        setCategoryMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCategoryMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [categoryMenuOpen]);

  useEffect(() => {
    if (!keywordMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setKeywordMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setKeywordMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [keywordMenuOpen]);

  const {
    favoriteIds,
    customSaved,
    toggleFavoriteId,
    isFavorite,
    saveCustomCaption,
  } = useFavoriteCaptions();

  const savedPool = useMemo(() => {
    const libraryFavorites = favoriteIds
      .map((id) => CAPTIONS_LIBRARY.find((item) => item.id === id))
      .filter((item): item is CaptionItem => Boolean(item));
    return [...customSaved, ...libraryFavorites];
  }, [favoriteIds, customSaved]);

  const totalSavedCount = savedPool.length;

  const availableSubTopics = useMemo(() => {
    if (categoryFilter === 'islamic') {
      return [{ id: 'all' as const, label: 'সবগুলো বিষয়' }, ...ISLAMIC_SUBTOPICS];
    }
    if (categoryFilter === 'motivational') {
      return [{ id: 'all' as const, label: 'সবগুলো বিষয়' }, ...MOTIVATIONAL_SUBTOPICS];
    }
    return [
      { id: 'all' as const, label: 'সবগুলো বিষয়' },
      ...ISLAMIC_SUBTOPICS,
      ...MOTIVATIONAL_SUBTOPICS,
    ];
  }, [categoryFilter]);

  const filteredPool = useMemo(() => {
    const q = searchQuery.trim();
    const source = categoryFilter === 'saved' ? savedPool : CAPTIONS_LIBRARY;

    const scored: { item: CaptionItem; score: number }[] = [];
    for (const item of source) {
      if (
        categoryFilter !== 'saved' &&
        categoryFilter !== 'all' &&
        item.category !== categoryFilter
      ) {
        continue;
      }
      if (subTopic !== 'all' && item.subTopic !== subTopic) continue;

      if (q) {
        const score = matchAndScoreCaption(
          item,
          q,
          ALL_SUBTOPIC_LABELS[item.subTopic],
          CATEGORY_LABELS[item.category]
        );
        if (score > 0) {
          scored.push({ item, score });
        }
      } else {
        scored.push({ item, score: 1 });
      }
    }

    if (q) {
      scored.sort((a, b) => b.score - a.score);
      return scored.map((entry) => entry.item);
    }

    const matched = scored.map((entry) => entry.item);
    return categoryFilter === 'all' ? interleaveCaptions(matched) : matched;
  }, [categoryFilter, savedPool, subTopic, searchQuery]);

  const [generatedList, setGeneratedList] = useState<CaptionItem[]>(() =>
    pickBalancedMixed(CAPTIONS_LIBRARY, 5, [])
  );

  const handleCategoryChange = (nextCategory: CategoryFilter) => {
    onClearOccasionFilter();
    setCategoryFilter(nextCategory);
    setCategoryMenuOpen(false);
    setKeywordMenuOpen(false);
    setSubTopic('all');
    setListCycle((c) => c + 1);
    if (nextCategory === 'saved') return;

    const nextPool =
      nextCategory === 'all'
        ? CAPTIONS_LIBRARY
        : CAPTIONS_LIBRARY.filter((item) => item.category === nextCategory);
    setGeneratedList(
      nextCategory === 'all'
        ? pickBalancedMixed(nextPool, batchSize, [])
        : shufflePick(nextPool, batchSize, [])
    );
  };

  const handleSubTopicChange = (nextSubTopic: CaptionSubTopic) => {
    onClearOccasionFilter();
    setSubTopic(nextSubTopic);
    setListCycle((c) => c + 1);
    if (categoryFilter === 'saved') return;

    const nextPool = CAPTIONS_LIBRARY.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (nextSubTopic !== 'all' && item.subTopic !== nextSubTopic) return false;
      return true;
    });
    setGeneratedList(
      categoryFilter === 'all' && nextSubTopic === 'all'
        ? pickBalancedMixed(nextPool, batchSize, [])
        : shufflePick(nextPool, batchSize, [])
    );
  };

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
      setSearchQuery('');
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

    setCategoryFilter(occasionFilter.category);
    setCategoryMenuOpen(false);
    setKeywordMenuOpen(false);
    setSubTopic('all');
    setSearchQuery('');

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

  // একক সোর্স (CAPTIONS_LIBRARY) থেকে মোট ও ক্যাটাগরিভিত্তিক সংখ্যা গণনা
  const totalCaptionCount = CAPTIONS_LIBRARY.length;
  const categoryCounts = useMemo<Record<CaptionCategory, number>>(() => {
    const counts: Record<CaptionCategory, number> = {
      islamic: 0,
      motivational: 0,
    };
    for (const item of CAPTIONS_LIBRARY) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, []);

  const isSpecificCategory = categoryFilter !== 'all' && categoryFilter !== 'saved';

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* বাম কলাম: কন্ট্রোল ও জেনারেট করা ক্যাপশন */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              ক্যাপশন জেনারেটর
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              মোট <span className="tabular-nums">{toBanglaNumber(totalCaptionCount)}টি</span> বাংলা ক্যাপশন থেকে বাছাই করুন, কপি করুন বা নিজের মতো সম্পাদনা করুন।
            </p>
          </div>

          {/* মূল ফিল্টার প্যানেল */}
          <div className="relative z-20 bg-white dark:bg-[#142020] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-5 space-y-4 transition-colors duration-200">
            {/* ক্যাটাগরি ও সেভ করা ক্যাপশন */}
            <div ref={categoryMenuRef} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap sm:inline-flex sm:flex-nowrap p-1 bg-slate-100 dark:bg-[#0E1717] rounded-xl w-full sm:w-auto gap-1">
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('all')}
                    className={`flex-1 sm:flex-initial min-h-[42px] px-3 sm:px-4 py-2 text-[13px] sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                      categoryFilter === 'all'
                        ? 'bg-white dark:bg-[#1E2E2E] text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    সবগুলো
                  </button>

                  <div className="sm:relative flex-1 sm:flex-initial">
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={categoryMenuOpen}
                      onClick={() => {
                        setKeywordMenuOpen(false);
                        setCategoryMenuOpen((open) => !open);
                      }}
                      className={`w-full min-h-[42px] px-3 sm:px-4 py-2 text-[13px] sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap flex items-center justify-center gap-1.5 ${
                        isSpecificCategory
                          ? 'bg-white dark:bg-[#1E2E2E] text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      <span>
                        {isSpecificCategory
                          ? `ক্যাটাগরি: ${CATEGORY_LABELS[categoryFilter]}`
                          : 'ক্যাটাগরি'}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                          categoryMenuOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {/* ডেক্সটপ ও ট্যাবলেট (sm+) পপওভার ড্রপডাউন */}
                    <AnimatePresence>
                      {categoryMenuOpen && (
                        <motion.div
                          role="menu"
                          aria-label="ক্যাপশন ক্যাটাগরি নির্বাচন"
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                          className="hidden sm:block absolute left-0 top-full mt-2 w-64 max-w-[calc(100vw-2rem)] z-30 rounded-xl bg-white dark:bg-[#192828] border border-slate-200 dark:border-slate-700 shadow-lg dark:shadow-black/40 p-1.5 space-y-1"
                        >
                          {CATEGORY_ORDER.map((cat) => {
                            const selected = categoryFilter === cat;
                            return (
                              <button
                                key={cat}
                                type="button"
                                role="menuitemradio"
                                aria-checked={selected}
                                onClick={() => handleCategoryChange(cat)}
                                className={`w-full min-h-[40px] px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-between gap-3 transition-colors whitespace-nowrap ${
                                  selected
                                    ? 'bg-teal-50 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200'
                                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#213333]'
                                }`}
                              >
                                <span>{CATEGORY_LABELS[cat]}</span>
                                <span className="flex items-center gap-1.5 text-xs tabular-nums shrink-0 text-slate-500 dark:text-slate-400">
                                  <span>{toBanglaNumber(categoryCounts[cat])}টি</span>
                                  {selected && (
                                    <Check className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" />
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCategoryChange('saved')}
                    className={`w-full sm:w-auto sm:flex-initial min-h-[42px] px-3 sm:px-4 py-2 text-[13px] sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap flex items-center justify-center gap-1.5 ${
                      categoryFilter === 'saved'
                        ? 'bg-white dark:bg-[#1E2E2E] text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <Star
                      className={`w-3.5 h-3.5 shrink-0 ${
                        categoryFilter === 'saved' || totalSavedCount > 0
                          ? 'text-amber-500 fill-amber-400'
                          : 'text-slate-400'
                      }`}
                    />
                    <span>সেভ করা ক্যাপশন</span>
                    <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      ({toBanglaNumber(totalSavedCount)})
                    </span>
                  </button>
                </div>
              </div>

              {/* মোবাইল (< sm) ইন-ফ্লো ক্যাটাগরি প্যানেল — কোনো ওভারল্যাপ বা কাটা পড়ার ঝুঁকি নেই */}
              <AnimatePresence>
                {categoryMenuOpen && (
                  <motion.div
                    role="menu"
                    aria-label="ক্যাপশন ক্যাটাগরি নির্বাচন"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    className="sm:hidden w-full rounded-xl bg-slate-50 dark:bg-[#192828] border border-slate-200 dark:border-slate-700 shadow-sm dark:shadow-black/30 p-1.5 grid grid-cols-1 min-[390px]:grid-cols-2 gap-1.5"
                  >
                    {CATEGORY_ORDER.map((cat) => {
                      const selected = categoryFilter === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          onClick={() => handleCategoryChange(cat)}
                          className={`w-full min-h-[42px] px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-between gap-2 transition-colors whitespace-nowrap ${
                            selected
                              ? 'bg-white dark:bg-[#1E2E2E] text-teal-800 dark:text-teal-200 border border-teal-200/80 dark:border-teal-700/60 shadow-2xs'
                              : 'bg-white/70 dark:bg-[#142020] text-slate-700 dark:text-slate-200 border border-transparent hover:bg-white dark:hover:bg-[#213333]'
                          }`}
                        >
                          <span>{CATEGORY_LABELS[cat]}</span>
                          <span className="flex items-center gap-1 text-xs tabular-nums shrink-0 text-slate-500 dark:text-slate-400">
                            <span>{toBanglaNumber(categoryCounts[cat])}টি</span>
                            {selected && (
                              <Check className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* সার্চ বক্স ও ফোকাস-চালিত কিওয়ার্ড/বিষয় তালিকা */}
            <div ref={searchContainerRef} className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  {subTopic !== 'all' ? (
                    <span className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-lg bg-teal-50 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-700/60 font-medium">
                      <SlidersHorizontal className="w-3 h-3 shrink-0" />
                      <span className="truncate max-w-[180px] sm:max-w-none">
                        {ALL_SUBTOPIC_LABELS[subTopic]}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSubTopicChange('all')}
                        aria-label="বিষয় ফিল্টার সরান"
                        className="p-0.5 rounded-md hover:bg-teal-200/60 dark:hover:bg-teal-800/60 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ) : (
                    <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                      খুঁজুন বা বিষয় বাছাই করুন
                    </span>
                  )}

                  {(subTopic !== 'all' || searchQuery.trim() !== '') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        handleSubTopicChange('all');
                        setKeywordMenuOpen(false);
                      }}
                      className="px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 hover:underline transition-colors cursor-pointer whitespace-nowrap"
                    >
                      সবগুলো বিষয়
                    </button>
                  )}
                </div>

                <span className="tabular-nums shrink-0">
                  {categoryFilter === 'saved'
                    ? `মোট ${toBanglaNumber(filteredPool.length)}টি সেভ করা ক্যাপশন`
                    : `${toBanglaNumber(filteredPool.length)}টি ক্যাপশন পাওয়া গেছে`}
                </span>
              </div>

              <div className="relative w-full min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => {
                    setCategoryMenuOpen(false);
                    setKeywordMenuOpen(true);
                  }}
                  onClick={() => {
                    setCategoryMenuOpen(false);
                    setKeywordMenuOpen(true);
                  }}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (!keywordMenuOpen) setKeywordMenuOpen(true);
                  }}
                  placeholder="শব্দ বা বিষয় লিখে খুঁজুন..."
                  aria-expanded={keywordMenuOpen}
                  aria-controls="keyword-topics-panel"
                  className={`w-full h-11 pl-9 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-slate-50 dark:bg-[#0E1717] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:bg-white dark:focus:bg-[#121D1D] focus:border-teal-700 dark:focus:border-teal-400 ${
                    searchQuery || subTopic !== 'all' ? 'pr-10' : 'pr-3'
                  }`}
                />
                {(searchQuery || subTopic !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      if (subTopic !== 'all') {
                        handleSubTopicChange('all');
                      }
                      setKeywordMenuOpen(false);
                    }}
                    aria-label="সার্চ ও ফিল্টার মুছুন"
                    title="ক্লিয়ার করুন"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* ডিফল্ট অবস্থায় লুকানো, সার্চ বক্সে ক্লিক/ফোকাস করলে ঠিক নিচেই খুলে আসে (ইন-ফ্লো, ডানদিকে কাটে না) */}
              <AnimatePresence initial={false}>
                {keywordMenuOpen && (
                  <motion.div
                    id="keyword-topics-panel"
                    role="region"
                    aria-label="বিষয় ও কিওয়ার্ড তালিকা"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#0E1717] border border-slate-200 dark:border-slate-700 p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        জনপ্রিয় বিষয় নির্বাচন করুন
                      </span>
                      <button
                        type="button"
                        onClick={() => setKeywordMenuOpen(false)}
                        className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 flex items-center gap-1 cursor-pointer"
                      >
                        বন্ধ করুন
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {availableSubTopics.map((topic) => {
                        const active = subTopic === topic.id;
                        return (
                          <button
                            key={topic.id}
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              handleSubTopicChange(topic.id);
                              setKeywordMenuOpen(false);
                            }}
                            className={`min-h-[36px] max-w-full px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors text-left leading-snug break-words cursor-pointer ${
                              active
                                ? 'bg-teal-700 text-white border-teal-700'
                                : 'bg-white dark:bg-[#192828] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-100 dark:hover:bg-[#203232]'
                            }`}
                          >
                            {topic.label}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* স্ক্রল ও ক্যাপশন তালিকা */}
          <div ref={captionListTopRef} className="scroll-mt-20" />

          {occasionFilter && !searchQuery.trim() && categoryFilter !== 'saved' && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-teal-50/75 dark:bg-teal-900/35 border border-teal-200 dark:border-teal-800/70 text-xs">
              <div className="flex flex-wrap items-center gap-1.5 text-teal-900 dark:text-teal-100">
                <span className="font-semibold">উপলক্ষ সাজেশন:</span>
                <span>{occasionFilter.badgeLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="text-teal-700 dark:text-teal-300 tabular-nums">
                  প্রাসঙ্গিক {toBanglaNumber(visibleCaptions.length)}টি ক্যাপশন
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleGenerate(batchSize)}
                className="text-xs font-medium text-teal-800 dark:text-teal-200 hover:underline cursor-pointer"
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
                categoryFilter === 'saved' && totalSavedCount === 0 ? (
                  <div className="bg-white dark:bg-[#142020] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-3">
                    <div className="w-10 h-10 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center mx-auto">
                      <Star className="w-5 h-5 text-amber-500" />
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      এখনো কোনো ক্যাপশন সেভ করা হয়নি
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                      যেকোনো ইসলামিক বা মোটিভেশনাল ক্যাপশনের তারকা চিহ্নে চাপ দিন অথবা এডিটর থেকে নিজের ক্যাপশন সেভ করুন।
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCategoryChange('all')}
                      className="px-4 py-2 min-h-[40px] text-xs font-medium text-teal-800 dark:text-teal-100 bg-teal-50 dark:bg-teal-900/50 border border-teal-200 dark:border-teal-700/60 rounded-lg hover:bg-teal-100 dark:hover:bg-teal-800/60 transition-colors"
                    >
                      ক্যাপশন দেখুন
                    </button>
                  </div>
                ) : (
                  <div className="bg-white dark:bg-[#142020] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-3">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      আপনার খোঁজার সাথে মিলে এমন কোনো ক্যাপশন পাওয়া যায়নি।
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      সার্চ বক্স খালি করে অথবা সবগুলো বিষয় নির্বাচন করে আবার চেষ্টা করুন।
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        handleSubTopicChange('all');
                      }}
                      className="px-4 py-2 min-h-[40px] text-xs font-medium text-teal-800 dark:text-teal-100 bg-teal-50 dark:bg-teal-900/50 border border-teal-200 dark:border-teal-700/60 rounded-lg hover:bg-teal-100 dark:hover:bg-teal-800/60 transition-colors"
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
                        className={`border rounded-2xl p-4 sm:p-5 transition-colors duration-300 ${
                          isNewlyGenerated
                            ? 'bg-teal-100/75 dark:bg-teal-900/45 border-teal-700 dark:border-teal-400 ring-2 ring-teal-700/20 dark:ring-teal-400/20'
                            : isSelected
                            ? 'bg-white dark:bg-[#142020] border-teal-700 dark:border-teal-400 ring-1 ring-teal-700/20 dark:ring-teal-400/20'
                            : 'bg-white dark:bg-[#142020] border-slate-200 dark:border-slate-800'
                        }`}
                      >
                      {/* মেটাডেটা লাইন ও প্রিয় বাটন */}
                      <div className="flex items-start sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
                          <span className="font-medium text-slate-700 dark:text-slate-200">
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
                          <span className="tabular-nums text-slate-400 dark:text-slate-500">
                            {toBanglaNumber(item.text.length)} অক্ষর
                          </span>
                          <motion.button
                            whileTap={{ scale: 0.85 }}
                            type="button"
                            onClick={() => toggleFavoriteId(item.id)}
                            aria-label={starred ? 'সেভ তালিকা থেকে সরান' : 'প্রিয় তালিকায় সেভ করুন'}
                            aria-pressed={starred}
                            title={starred ? 'সেভ তালিকা থেকে সরান' : 'সেভ করুন'}
                            className={`min-w-[38px] min-h-[38px] -mr-1.5 flex items-center justify-center rounded-lg transition-colors ${
                              starred
                                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                                : 'text-slate-400 hover:text-amber-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Star
                              className={`w-4 h-4 ${starred ? 'fill-amber-400 text-amber-500' : ''}`}
                            />
                          </motion.button>
                        </div>
                      </div>

                      <p className="text-base md:text-[17px] leading-relaxed text-slate-900 dark:text-slate-100 font-medium">
                        {item.text}
                      </p>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2">
                      <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => handleCopyText(item.text, item.id)}
                          className={`min-h-[40px] px-2.5 sm:px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                            isCopied
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
                              : 'bg-white dark:bg-[#192828] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#213333]'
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
                          className="min-h-[40px] px-2.5 sm:px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#192828] border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-[#213333] transition-colors flex items-center justify-center whitespace-nowrap"
                        >
                          সম্পাদনা করুন
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          type="button"
                          onClick={() => onSendToCard(item.text, item.attribution)}
                          className="min-h-[40px] px-2.5 sm:px-3 py-2 text-xs font-medium text-teal-800 dark:text-teal-100 bg-teal-50 dark:bg-teal-900/50 border border-teal-200 dark:border-teal-700/60 rounded-lg hover:bg-teal-100 dark:hover:bg-teal-800/60 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                          কার্ড তৈরি
                        </motion.button>
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          type="button"
                          onClick={() => onSendToReel(item.text, item.attribution)}
                          className="min-h-[40px] px-2.5 sm:px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-[#1E2E2E] border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-[#273B3B] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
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
              <div className="bg-white dark:bg-[#142020] border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5">
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => handleGenerate(1)}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#192828] border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-[#213333] transition-colors flex items-center justify-center whitespace-nowrap"
              >
                একটি নতুন ক্যাপশন
              </motion.button>

              <div className="w-full sm:w-auto flex items-stretch border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-[#192828]">
                <select
                  aria-label="কতগুলো ক্যাপশন তৈরি হবে"
                  value={batchSize}
                  onChange={(e) => {
                    const next = parseInt(e.target.value, 10);
                    setBatchSize(next);
                    handleGenerate(next);
                  }}
                  className="h-[44px] pl-3 pr-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#0E1717] border-r border-slate-200 dark:border-slate-700 focus:outline-none cursor-pointer tabular-nums shrink-0"
                >
                  <option value={3}>৩টি</option>
                  <option value={5}>৫টি</option>
                  <option value={8}>৮টি</option>
                </select>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => handleGenerate(batchSize)}
                  className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 dark:hover:bg-teal-500 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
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
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <ScrollReveal delayMs={60}>
            <div className="bg-white dark:bg-[#142020] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 md:p-6 space-y-5 transition-colors duration-200">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  কাস্টম ক্যাপশন এডিটর
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  কার্ড বা রিল বানানোর আগে লেখা পরিবর্তন বা নিজের লেখা যোগ করুন
                </p>
              </div>
              <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {toBanglaNumber(activeCaption.length)} অক্ষর
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="custom-caption-textarea"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  মূল ক্যাপশন (বাংলা)
                </label>
                <textarea
                  id="custom-caption-textarea"
                  rows={5}
                  value={activeCaption}
                  onChange={(e) => onChangeCaption(e.target.value)}
                  placeholder="এখানে আপনার ইসলামিক বা মোটিভেশনাল বাংলা ক্যাপশন লিখুন..."
                  className="w-full p-3.5 text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-slate-50 dark:bg-[#0E1717] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:bg-white dark:focus:bg-[#121D1D] focus:border-teal-700 dark:focus:border-teal-400 focus:ring-2 focus:ring-teal-700/15 resize-y"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-attribution-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  ছোট শিরোনাম বা সূত্র (ঐচ্ছিক)
                </label>
                <input
                  id="custom-attribution-input"
                  type="text"
                  value={activeAttribution}
                  onChange={(e) => onChangeAttribution(e.target.value)}
                  placeholder="যেমন: সবর ও প্রশান্তি অথবা সূরা আশ-শারহ ভাবনা"
                  className="w-full h-11 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-slate-50 dark:bg-[#0E1717] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:bg-white dark:focus:bg-[#121D1D] focus:border-teal-700 dark:focus:border-teal-400"
                />
              </div>
            </div>

            <div className="pt-2 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyEditor}
                  disabled={!activeCaption.trim()}
                  className={`flex-1 min-w-[108px] min-h-[44px] px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium rounded-xl border transition-colors flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap ${
                    copiedEditor
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
                      : 'bg-white dark:bg-[#192828] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#213333] disabled:opacity-50'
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
                  className={`min-h-[44px] px-3 sm:px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-xl border transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 whitespace-nowrap ${
                    isEditorFavorited
                      ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                      : 'bg-white dark:bg-[#192828] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#213333]'
                  }`}
                >
                  <Star
                    className={`w-4 h-4 shrink-0 ${
                      isEditorFavorited ? 'fill-amber-400 text-amber-500' : 'text-slate-400'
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
                  className="min-h-[44px] px-3 sm:px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-[#192828] border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-[#213333] transition-colors whitespace-nowrap"
                >
                  মুছুন
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => onSendToCard(activeCaption, activeAttribution)}
                  className="min-h-[46px] px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-teal-700 rounded-xl hover:bg-teal-800 dark:hover:bg-teal-500 transition-colors flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap"
                >
                  <ImageIcon className="w-4 h-4 shrink-0" />
                  কার্ড মেকার
                </button>

                <button
                  type="button"
                  onClick={() => onSendToReel(activeCaption, activeAttribution)}
                  className="min-h-[46px] px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-slate-900 dark:bg-[#1E2E2E] dark:border dark:border-slate-700 rounded-xl hover:bg-slate-800 dark:hover:bg-[#273B3B] transition-colors flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap"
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
