import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Image as ImageIcon,
  Moon,
  PenLine,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Stamp,
  Star,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ISLAMIC_SUBTOPICS,
  MOTIVATIONAL_SUBTOPICS,
} from '../data/themes';
import {
  BrandKitState,
  CaptionCategory,
  CaptionSubTopic,
  CategoryFilter,
  StudioTab,
} from '../types/studio';
import { toBanglaNumber } from '../utils/banglaDigits';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  onOpenBrandKit: () => void;
  onQuickComposeCaption: () => void;
  brandKit: BrandKitState;
  isDark: boolean;
  onToggleTheme: () => void;
  categoryFilter: CategoryFilter;
  subTopic: CaptionSubTopic;
  searchQuery: string;
  totalCaptionCount: number;
  categoryCounts: Record<CaptionCategory, number>;
  savedCount: number;
  matchedCount: number;
  onChangeCategory: (category: CategoryFilter) => void;
  onChangeSubTopic: (subTopic: CaptionSubTopic) => void;
  onChangeSearchQuery: (query: string) => void;
  onResetSearchFilters: () => void;
}

const DESKTOP_TABS: { id: StudioTab; label: string }[] = [
  { id: 'captions', label: 'ক্যাপশন জেনারেটর' },
  { id: 'card', label: 'কার্ড মেকার' },
  { id: 'reel', label: 'রিল মেকার' },
];

const CATEGORY_ORDER: CaptionCategory[] = ['islamic', 'motivational'];

const CATEGORY_LABELS: Record<CaptionCategory, string> = {
  islamic: 'ইসলামিক',
  motivational: 'মোটিভেশনাল',
};

const CATEGORY_QUICK_ITEMS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'সবগুলো' },
  { id: 'islamic', label: 'ইসলামিক' },
  { id: 'motivational', label: 'মোটিভেশনাল' },
  { id: 'saved', label: 'সেভ করা' },
];

export function Header({
  activeTab,
  onSelectTab,
  onOpenBrandKit,
  onQuickComposeCaption,
  brandKit,
  isDark,
  onToggleTheme,
  categoryFilter,
  subTopic,
  searchQuery,
  totalCaptionCount,
  categoryCounts,
  savedCount,
  matchedCount,
  onChangeCategory,
  onChangeSubTopic,
  onChangeSearchQuery,
  onResetSearchFilters,
}: HeaderProps) {
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [keywordMenuOpen, setKeywordMenuOpen] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [popoverMaxHeight, setPopoverMaxHeight] = useState<number>(360);
  const headerShellRef = useRef<HTMLElement>(null);
  const searchAreaRef = useRef<HTMLDivElement>(null);
  const keywordPopoverRef = useRef<HTMLDivElement>(null);
  const categoryAreaRef = useRef<HTMLDivElement>(null);
  const categoryPopoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const chipRailRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const hasBrandSetup =
    (brandKit.showHandle && brandKit.handleText.trim().length > 0) ||
    (brandKit.showLogo && Boolean(brandKit.logoDataUrl));

  const hasActiveSearchOrTopic = searchQuery.trim().length > 0 || subTopic !== 'all';
  const isSpecificCategory = categoryFilter === 'islamic' || categoryFilter === 'motivational';

  const availableSubTopics = useMemo(() => {
    if (categoryFilter === 'islamic') {
      return ISLAMIC_SUBTOPICS;
    }
    if (categoryFilter === 'motivational') {
      return MOTIVATIONAL_SUBTOPICS;
    }
    return [...ISLAMIC_SUBTOPICS, ...MOTIVATIONAL_SUBTOPICS];
  }, [categoryFilter]);

  useEffect(() => {
    if (!quickMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setQuickMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [quickMenuOpen]);

  useEffect(() => {
    if (!keywordMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      const inTrigger = searchAreaRef.current?.contains(target);
      const inPopover = keywordPopoverRef.current?.contains(target);
      if (!inTrigger && !inPopover) {
        setKeywordMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setKeywordMenuOpen(false);
        searchInputRef.current?.blur();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [keywordMenuOpen]);

  useEffect(() => {
    if (!categoryMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      const inTrigger = categoryAreaRef.current?.contains(target);
      const inPopover = categoryPopoverRef.current?.contains(target);
      if (!inTrigger && !inPopover) {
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

  // মোবাইল ভার্চুয়াল কি-বোর্ড ও পপওভারের সর্বোচ্চ উচ্চতা নিরাপদভাবে ট্র্যাক করা (কোনো লুপ নেই)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const vv = window.visualViewport;
    if (!vv) return;

    const updateViewportBounds = () => {
      const kbHeight = Math.max(0, window.innerHeight - vv.height);
      const isKbOpen = kbHeight > 120;
      setKeyboardOpen((prev) => (prev === isKbOpen ? prev : isKbOpen));

      const headerBottom = headerShellRef.current?.getBoundingClientRect().bottom ?? 160;
      const available = Math.max(160, Math.min(380, Math.floor(vv.height - headerBottom - 20)));
      setPopoverMaxHeight((prev) => (Math.abs(prev - available) < 4 ? prev : available));
    };

    updateViewportBounds();
    vv.addEventListener('resize', updateViewportBounds);
    window.addEventListener('resize', updateViewportBounds);
    return () => {
      vv.removeEventListener('resize', updateViewportBounds);
      window.removeEventListener('resize', updateViewportBounds);
    };
  }, []);

  useEffect(() => {
    const rail = chipRailRef.current;
    if (!rail) return;

    const updateRailScrollState = () => {
      const nextLeft = rail.scrollLeft > 4;
      const nextRight = rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 4;
      setCanScrollLeft((prev) => (prev === nextLeft ? prev : nextLeft));
      setCanScrollRight((prev) => (prev === nextRight ? prev : nextRight));
    };

    updateRailScrollState();
    rail.addEventListener('scroll', updateRailScrollState, { passive: true });
    window.addEventListener('resize', updateRailScrollState);

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateRailScrollState);
      observer.observe(rail);
    }

    return () => {
      rail.removeEventListener('scroll', updateRailScrollState);
      window.removeEventListener('resize', updateRailScrollState);
      observer?.disconnect();
    };
  }, [availableSubTopics, savedCount]);

  const handleScrollChipRail = (direction: 'left' | 'right') => {
    const rail = chipRailRef.current;
    if (!rail) return;
    const offset = direction === 'left' ? -220 : 220;
    rail.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const hideBottomNavForKeyboard = isSearchFocused || keyboardOpen;

  const handleSelectAndClose = (action: () => void) => {
    setQuickMenuOpen(false);
    setKeywordMenuOpen(false);
    setCategoryMenuOpen(false);
    action();
  };

  const getCategoryCountLabel = (id: CategoryFilter) => {
    if (id === 'all') return totalCaptionCount;
    if (id === 'saved') return savedCount;
    return categoryCounts[id];
  };

  const handlePickCategory = (nextCat: CategoryFilter) => {
    onChangeCategory(nextCat);
    setKeywordMenuOpen(false);
    setCategoryMenuOpen(false);
    if (activeTab !== 'captions') {
      onSelectTab('captions');
    }
  };

  const handlePickTopic = (topicId: CaptionSubTopic, toggleIfActive = false) => {
    const next = toggleIfActive && subTopic === topicId ? 'all' : topicId;
    onChangeSubTopic(next);
    if (searchQuery.trim()) {
      onChangeSearchQuery('');
    }
    setKeywordMenuOpen(false);
    setCategoryMenuOpen(false);
    if (activeTab !== 'captions') {
      onSelectTab('captions');
    }
  };

  return (
    <>
      {/* ফিক্সড টিল হেডার (shrink-0) ও নিচের নন-ক্লিপিং পপওভার লেয়ার */}
      <div className="relative shrink-0 z-40 pointer-events-none">
        <header
          ref={headerShellRef}
          className="relative pointer-events-auto w-full bg-header rounded-none overflow-x-clip transition-colors duration-200"
        >
          <div className="max-w-6xl mx-auto px-3 min-[390px]:px-4 sm:px-6">
          {/* সারি ১: ব্র্যান্ড লোগো (বামে) | ডেস্কটপ ন্যাভ (মাঝে) | থিম ও অ্যাকশন বাটন (ডানে) */}
          <div className="h-12 md:h-14 flex items-center justify-between gap-2 md:gap-4 lg:gap-8">
            <button
              type="button"
              onClick={() => handleSelectAndClose(() => onSelectTab('captions'))}
              aria-label="Ilhamify ইলহামিফাই"
              className="flex items-center gap-2 shrink-0 min-w-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/80 cursor-pointer"
            >
              <img
                src={`${import.meta.env.BASE_URL}logo.png`}
                alt="Ilhamify ইলহামিফাই"
                className="h-6.5 min-[390px]:h-7 md:h-8 w-auto object-contain brightness-0 invert opacity-95"
              />
              <span className="sr-only">Ilhamify ইলহামিফাই</span>
            </button>

            {/* ডেস্কটপ ওয়ার্কস্পেস নেভিগেশন */}
            <nav
              aria-label="মূল ওয়ার্কস্পেস"
              className="hidden md:flex items-center gap-5 lg:gap-8 min-w-0"
            >
              {DESKTOP_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectAndClose(() => onSelectTab(tab.id))}
                    className={`relative py-2 text-[13px] lg:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/80 ${
                      active
                        ? 'text-header-ink font-semibold'
                        : 'text-header-muted hover:text-header-ink'
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <motion.span
                        layoutId="desktop-nav-underline"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#F4EFE6] dark:bg-teal-300 rounded-full"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* ডান পাশের কন্ট্রোল ও অ্যাকশন */}
            <div className="flex items-center gap-1.5 lg:gap-2.5 shrink-0">
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={onToggleTheme}
                aria-label={
                  isDark ? 'লাইট (হোয়াইট) মোডে পরিবর্তন করুন' : 'ডার্ক মোডে পরিবর্তন করুন'
                }
                aria-pressed={isDark}
                title={isDark ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
                className="min-w-[36px] min-h-[36px] min-[390px]:min-w-[38px] min-[390px]:min-h-[38px] md:px-2.5 lg:px-3 py-1.5 text-xs font-medium rounded-full md:rounded-lg border border-white/25 bg-white/14 text-header-ink hover:bg-white/22 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80"
              >
                {isDark ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-200 shrink-0" />
                    <span className="hidden lg:inline">লাইট</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-[#F4EFE6] shrink-0" />
                    <span className="hidden lg:inline">ডার্ক</span>
                  </>
                )}
              </motion.button>

              {/* মোবাইল ও ডেস্কটপ অ্যাপ ইনস্টল বাটন */}
              <span className="md:hidden">
                <PWAInstallButton compact onDarkHeader />
              </span>
              <span className="hidden md:inline-flex">
                <PWAInstallButton responsiveLabel onDarkHeader />
              </span>

              {/* ডেস্কটপ কাস্টম ব্র্যান্ড কিট বাটন */}
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => handleSelectAndClose(onOpenBrandKit)}
                className="hidden md:inline-flex items-center min-h-[36px] px-3 lg:px-4 py-1.5 text-xs lg:text-sm font-semibold rounded-lg bg-[#FCF9F3] text-brand-deep hover:bg-[#F2ECE0] dark:bg-brand dark:text-white dark:hover:bg-brand-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80"
              >
                <span className="lg:hidden">নাম ও লোগো</span>
                <span className="hidden lg:inline">
                  {hasBrandSetup ? 'কাস্টম নাম ও লোগো' : 'নাম ও লোগো যোগ করুন'}
                </span>
              </motion.button>
            </div>
          </div>

          {/* সারি ২: পিল-আকৃতির সার্চ বার + ডান পাশে ফিল্টার/কিওয়ার্ড আইকন ও সাজেশন পপওভার */}
          <div className="pt-0.5 pb-2">
            <div ref={searchAreaRef} className="relative w-full md:max-w-3xl md:mx-auto">
              <div className="flex items-center h-[42px] md:h-11 rounded-full bg-[#FCF9F3] dark:bg-card border border-white/35 dark:border-line shadow-[0_2px_10px_rgba(34,48,48,0.14)] dark:shadow-[0_2px_12px_rgba(0,0,0,0.34)] transition-all focus-within:ring-2 focus-within:ring-[#F4EFE6]/85 dark:focus-within:ring-brand/55">
                <Search
                  className="w-4 h-4 text-ink-muted ml-3.5 shrink-0 pointer-events-none"
                  aria-hidden="true"
                />

                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => {
                    setIsSearchFocused(true);
                    setCategoryMenuOpen((open) => (open ? false : open));
                    setKeywordMenuOpen((open) => (open ? open : true));
                  }}
                  onBlur={() => {
                    setIsSearchFocused(false);
                  }}
                  onClick={() => {
                    setCategoryMenuOpen((open) => (open ? false : open));
                    setKeywordMenuOpen((open) => (open ? open : true));
                  }}
                  onChange={(e) => {
                    onChangeSearchQuery(e.target.value);
                    setCategoryMenuOpen((open) => (open ? false : open));
                    setKeywordMenuOpen((open) => (open ? open : true));
                    if (activeTab !== 'captions') {
                      onSelectTab('captions');
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (activeTab !== 'captions') {
                        onSelectTab('captions');
                      }
                      setKeywordMenuOpen(false);
                      searchInputRef.current?.blur();
                    }
                  }}
                  placeholder={`শব্দ বা বিষয় লিখে খুঁজুন (${toBanglaNumber(totalCaptionCount)}টি ক্যাপশন)...`}
                  aria-label="ক্যাপশন বা বিষয় খুঁজুন"
                  aria-expanded={keywordMenuOpen}
                  aria-controls="keyword-topics-panel"
                  className="flex-1 min-w-0 h-full px-2.5 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
                />

                {hasActiveSearchOrTopic && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onResetSearchFilters();
                        setKeywordMenuOpen(false);
                      }}
                      aria-label="সার্চ ও ফিল্টার মুছুন"
                      title="মুছুন"
                      className="w-7 h-7 mr-1 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-inset transition-colors shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-px h-5 bg-line shrink-0" aria-hidden="true" />
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setCategoryMenuOpen(false);
                    setKeywordMenuOpen((open) => !open);
                  }}
                  aria-label={
                    keywordMenuOpen ? 'কিওয়ার্ড ও ফিল্টার বন্ধ করুন' : 'বিষয় ও কিওয়ার্ড দেখুন'
                  }
                  aria-expanded={keywordMenuOpen}
                  aria-controls="keyword-topics-panel"
                  title="বিষয় ও কিওয়ার্ড"
                  className={`relative w-8.5 h-8.5 md:w-9 md:h-9 mx-1 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                    keywordMenuOpen || subTopic !== 'all'
                      ? 'bg-brand-soft text-brand-text'
                      : 'text-ink-secondary hover:bg-inset hover:text-ink'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4 shrink-0" />
                  {subTopic !== 'all' && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-brand ring-2 ring-[#FCF9F3] dark:ring-card"
                    />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* সারি ৩: বামে পিন্ড "সবগুলো" + "ক্যাটাগরি" ড্রপডাউন (ইসলামিক/মোটিভেশনাল) এবং ডানে হরাইজন্টাল স্ক্রলেবল চিপ রেইল */}
          <div ref={categoryAreaRef} className="relative pb-3.5 md:pb-3">
            <div className="flex items-center gap-1.5 min-w-0">
              {/* পিন্ড অংশ */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePickCategory('all')}
                  className={`h-8 px-3 rounded-full text-xs border transition-colors whitespace-nowrap shrink-0 flex items-center cursor-pointer ${
                    categoryFilter === 'all' && subTopic === 'all'
                      ? 'bg-[#FCF9F3] text-brand-deep border-[#FCF9F3] font-semibold shadow-xs dark:bg-brand dark:text-white dark:border-brand'
                      : 'bg-white/14 text-header-ink border-white/20 hover:bg-white/22 font-medium'
                  }`}
                >
                  সবগুলো
                </button>

                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={categoryMenuOpen}
                  aria-controls="header-category-menu"
                  onClick={() => {
                    setKeywordMenuOpen(false);
                    setCategoryMenuOpen((open) => !open);
                  }}
                  className={`h-8 px-3 rounded-full text-xs border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer ${
                    isSpecificCategory || categoryMenuOpen
                      ? 'bg-[#FCF9F3] text-brand-deep border-[#FCF9F3] font-semibold shadow-xs dark:bg-brand dark:text-white dark:border-brand'
                      : 'bg-white/14 text-header-ink border-white/20 hover:bg-white/22 font-medium'
                  }`}
                >
                  <span>
                    {isSpecificCategory
                      ? CATEGORY_LABELS[categoryFilter]
                      : 'ক্যাটাগরি'}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                      categoryMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>

              <span
                aria-hidden="true"
                className="w-px h-4 bg-white/28 shrink-0 mx-0.5"
              />

              {/* হরাইজন্টাল স্ক্রলেবল শর্টকাট চিপ রেইল */}
              <div className="relative flex-1 min-w-0">
                <div
                  ref={chipRailRef}
                  className={`overflow-x-auto no-scrollbar scroll-smooth transition-[padding] ${
                    canScrollRight ? 'pr-7 lg:pr-9' : 'pr-1'
                  } ${canScrollLeft ? 'lg:pl-9' : ''}`}
                >
                  <div
                    role="navigation"
                    aria-label="দ্রুত বিষয় শর্টকাট"
                    className="flex items-center gap-1.5 w-max"
                  >
                    <button
                      type="button"
                      onClick={() => handlePickCategory('saved')}
                      className={`h-8 px-2.5 lg:px-3 rounded-full text-xs border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                        categoryFilter === 'saved'
                          ? 'bg-[#FCF9F3] text-brand-deep border-[#FCF9F3] font-semibold shadow-xs dark:bg-brand dark:text-white dark:border-brand'
                          : 'bg-white/12 text-header-ink border-white/18 hover:bg-white/20 font-medium'
                      }`}
                    >
                      <Star
                        className={`w-3 h-3 shrink-0 ${
                          categoryFilter === 'saved'
                            ? 'text-amber-500 fill-amber-400 dark:text-amber-200 dark:fill-amber-200'
                            : 'text-amber-200 fill-amber-200/90'
                        }`}
                      />
                      <span>সেভ করা</span>
                      {savedCount > 0 && (
                        <span
                          className={`tabular-nums text-[11px] ${
                            categoryFilter === 'saved'
                              ? 'text-brand-deep/75 dark:text-white/85'
                              : 'text-header-muted'
                          }`}
                        >
                          ({toBanglaNumber(savedCount)})
                        </span>
                      )}
                    </button>

                    {availableSubTopics.map((topic) => {
                      const active = subTopic === topic.id;
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => handlePickTopic(topic.id, true)}
                          className={`h-8 px-2.5 lg:px-3 rounded-full text-xs border transition-colors whitespace-nowrap shrink-0 flex items-center cursor-pointer ${
                            active
                              ? 'bg-[#FCF9F3] text-brand-deep border-[#FCF9F3] font-semibold shadow-xs dark:bg-brand dark:text-white dark:border-brand'
                              : 'bg-white/12 text-header-ink/95 border-white/18 hover:bg-white/20 font-medium'
                          }`}
                        >
                          {topic.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* বাম পাশে ডেস্কটপ স্ক্রল কন্ট্রোল ও হালকা ফেড (শুধু স্ক্রলযোগ্য হলে দেখাবে) */}
                {canScrollLeft && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none hidden lg:block absolute top-0 bottom-0 left-0 w-10 bg-gradient-to-r from-header via-header/85 to-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => handleScrollChipRail('left')}
                      aria-label="বামের বিষয়গুলো দেখুন"
                      className="hidden lg:flex items-center justify-center absolute left-0 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/16 hover:bg-white/28 border border-white/22 text-header-ink transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4 shrink-0" />
                    </button>
                  </>
                )}

                {/* ডান পাশে হালকা ফেড ও ডেস্কটপ স্ক্রল কন্ট্রোল (শুধু আরও চিপ থাকলে দেখাবে) */}
                {canScrollRight && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 bottom-0 right-0 w-8 lg:w-10 bg-gradient-to-l from-header via-header/85 to-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => handleScrollChipRail('right')}
                      aria-label="ডানের বিষয়গুলো দেখুন"
                      className="hidden lg:flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/16 hover:bg-white/28 border border-white/22 text-header-ink transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4 shrink-0" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
          </div>
        </header>

        {/* নন-ক্লিপিং পপওভার লেয়ার — হেডারের রাউন্ড কোণার ঠিক নিচে পরিষ্কারভাবে ভাসে */}
        <div className="relative max-w-6xl mx-auto px-3 min-[390px]:px-4 sm:px-6 pointer-events-none">
          {/* সার্চ বক্সে ক্লিক বা ফিল্টার আইকনে চাপলে আসা কিওয়ার্ড সাজেশন পপওভার */}
          <AnimatePresence initial={false}>
            {keywordMenuOpen && (
              <div className="absolute left-3 right-3 min-[390px]:left-4 min-[390px]:right-4 sm:left-6 sm:right-6 top-2 z-50 pointer-events-none">
                <motion.div
                  ref={keywordPopoverRef}
                  id="keyword-topics-panel"
                  role="region"
                  aria-label="বিষয় ও কিওয়ার্ড তালিকা"
                  initial={{ opacity: 0, y: -6, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.99 }}
                  transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                  style={{ maxHeight: `${popoverMaxHeight}px` }}
                  className="pointer-events-auto w-full md:max-w-3xl md:mx-auto rounded-2xl bg-card border border-line shadow-[0_14px_38px_rgba(26,40,40,0.22)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.58)] p-3.5 space-y-3 overflow-y-auto overscroll-contain"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-line">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                      <span className="text-xs font-semibold text-ink">
                        জনপ্রিয় বিষয় ও কিওয়ার্ড
                      </span>
                      <span className="text-[11px] text-ink-muted tabular-nums">
                        {categoryFilter === 'saved'
                          ? `${toBanglaNumber(matchedCount)}টি সেভ করা`
                          : `${toBanglaNumber(matchedCount)}টি পাওয়া গেছে`}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setKeywordMenuOpen(false)}
                      className="shrink-0 min-h-[30px] px-2 rounded-lg text-[11px] font-medium text-ink-muted hover:text-ink hover:bg-inset flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      বন্ধ করুন
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* ক্যাটাগরি কুইক ফিল্টার (শুধু সবগুলো, ইসলামিক, মোটিভেশনাল ও সেভ করা) */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-ink-muted">ক্যাটাগরি</div>
                    <div className="flex flex-wrap gap-1.5">
                      {CATEGORY_QUICK_ITEMS.map((item) => {
                        const active = categoryFilter === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handlePickCategory(item.id)}
                            className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-medium border transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                              active
                                ? 'bg-brand text-white border-brand'
                                : 'bg-card-alt text-ink-secondary border-line hover:bg-brand-soft hover:border-brand-border hover:text-brand-text'
                            }`}
                          >
                            {item.id === 'saved' && (
                              <Star
                                className={`w-3 h-3 shrink-0 ${
                                  active
                                    ? 'text-amber-200 fill-amber-200'
                                    : 'text-amber-500 fill-amber-400'
                                }`}
                              />
                            )}
                            <span>{item.label}</span>
                            <span
                              className={`tabular-nums text-[11px] ${
                                active ? 'text-white/85' : 'text-ink-muted'
                              }`}
                            >
                              ({toBanglaNumber(getCategoryCountLabel(item.id))})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* বিষয় / কিওয়ার্ড চিপ তালিকা */}
                  <div className="space-y-1.5 pt-2 border-t border-line">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-ink-muted">
                        বিষয় নির্বাচন করুন
                      </span>
                      {hasActiveSearchOrTopic && (
                        <button
                          type="button"
                          onClick={() => {
                            onResetSearchFilters();
                            setKeywordMenuOpen(false);
                          }}
                          className="text-[11px] font-medium text-brand-text hover:underline cursor-pointer"
                        >
                          সবগুলো বিষয়
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handlePickTopic('all')}
                        className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                          subTopic === 'all'
                            ? 'bg-brand text-white border-brand'
                            : 'bg-card-alt text-ink-secondary border-line hover:bg-brand-soft hover:border-brand-border'
                        }`}
                      >
                        সবগুলো বিষয়
                      </button>
                      {availableSubTopics.map((topic) => {
                        const active = subTopic === topic.id;
                        return (
                          <button
                            key={topic.id}
                            type="button"
                            onClick={() => handlePickTopic(topic.id)}
                            className={`min-h-[34px] max-w-full px-3 py-1 rounded-full text-xs font-medium border transition-colors text-left leading-snug break-words cursor-pointer ${
                              active
                                ? 'bg-brand text-white border-brand'
                                : 'bg-card-alt text-ink-secondary border-line hover:bg-brand-soft hover:border-brand-border hover:text-brand-text'
                            }`}
                          >
                            {topic.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* "ক্যাটাগরি" ড্রপডাউন মেনু — কেবল ইসলামিক ও মোটিভেশনাল, হেডারের রাউন্ড কোণার নিচে ওভারল্যাপ ছাড়াই ভাসে */}
          <AnimatePresence>
            {categoryMenuOpen && (
              <motion.div
                ref={categoryPopoverRef}
                id="header-category-menu"
                role="menu"
                aria-label="ক্যাপশন ক্যাটাগরি নির্বাচন"
                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-auto absolute left-3 min-[390px]:left-4 sm:left-6 top-2 w-64 max-w-[calc(100vw-1.5rem)] z-50 rounded-2xl bg-card border border-line shadow-[0_14px_34px_rgba(26,40,40,0.22)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.58)] p-1.5 space-y-1"
              >
                {CATEGORY_ORDER.map((cat) => {
                  const selected = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => handlePickCategory(cat)}
                      className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-sm font-medium flex items-center justify-between gap-3 transition-colors whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'bg-brand-soft text-brand-text border border-brand-border'
                          : 'text-ink-secondary border border-transparent hover:bg-card-alt hover:text-ink'
                      }`}
                    >
                      <span>{CATEGORY_LABELS[cat]}</span>
                      <span className="flex items-center gap-1.5 text-xs tabular-nums shrink-0 text-ink-muted">
                        <span>{toBanglaNumber(categoryCounts[cat])}টি</span>
                        {selected && (
                          <Check className="w-3.5 h-3.5 text-brand-text" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ডেস্কটপ কুইক অ্যাকশন (+) বাটন */}
      <div className="hidden md:block fixed bottom-6 right-6 z-30">
        <motion.button
          whileTap={{ scale: 0.94 }}
          type="button"
          onClick={() => {
            setCategoryMenuOpen(false);
            setKeywordMenuOpen(false);
            setQuickMenuOpen((open) => !open);
          }}
          aria-label={quickMenuOpen ? 'কুইক মেনু বন্ধ করুন' : 'নতুন তৈরি করুন'}
          aria-expanded={quickMenuOpen}
          aria-controls="quick-create-menu"
          className="h-12 px-4 rounded-full bg-brand hover:bg-brand-hover text-white shadow-[0_8px_24px_rgba(34,48,48,0.22)] dark:shadow-[0_8px_26px_rgba(0,0,0,0.5)] border border-white/15 flex items-center gap-2 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus
            className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
              quickMenuOpen ? 'rotate-45' : ''
            }`}
          />
          <span>{quickMenuOpen ? 'বন্ধ' : 'নতুন তৈরি'}</span>
        </motion.button>
      </div>

      {/* মোবাইল বটম নেভিগেশন বার — কি-বোর্ড খুললে স্বয়ংক্রিয়ভাবে নিচে সরে যায় যাতে ওভারল্যাপ না হয় */}
      <nav
        aria-label="মোবাইল নেভিগেশন"
        aria-hidden={hideBottomNavForKeyboard}
        className={`md:hidden fixed bottom-0 left-0 right-0 z-40 bg-bottom-nav/96 backdrop-blur-md border-t border-line pb-[env(safe-area-inset-bottom)] overflow-x-clip surface-bottom-nav-shadow transition-all duration-200 ${
          hideBottomNavForKeyboard
            ? 'translate-y-full opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="grid grid-cols-[1fr_1fr_68px_1fr_1fr] items-end h-16 px-1.5">
          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => handleSelectAndClose(() => onSelectTab('captions'))}
            aria-label="ক্যাপশন জেনারেটর"
            className={`relative h-full flex flex-col items-center justify-end gap-1 pb-2 pt-2 min-h-[48px] px-1 min-w-0 transition-colors cursor-pointer ${
              activeTab === 'captions'
                ? 'text-brand-text font-semibold'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {activeTab === 'captions' && (
              <motion.span
                layoutId="mobile-nav-indicator"
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="absolute top-0 left-1/2 -translate-x-1/2 w-9 h-0.5 bg-brand rounded-full"
              />
            )}
            <Sparkles
              className="w-5 h-5 shrink-0"
              strokeWidth={activeTab === 'captions' ? 2.25 : 1.75}
            />
            <span className="text-[11px] font-medium leading-none tracking-tight text-center whitespace-nowrap">
              ক্যাপশন
            </span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => handleSelectAndClose(() => onSelectTab('card'))}
            aria-label="কার্ড মেকার"
            className={`relative h-full flex flex-col items-center justify-end gap-1 pb-2 pt-2 min-h-[48px] px-1 min-w-0 transition-colors cursor-pointer ${
              activeTab === 'card'
                ? 'text-brand-text font-semibold'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {activeTab === 'card' && (
              <motion.span
                layoutId="mobile-nav-indicator"
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="absolute top-0 left-1/2 -translate-x-1/2 w-9 h-0.5 bg-brand rounded-full"
              />
            )}
            <ImageIcon
              className="w-5 h-5 shrink-0"
              strokeWidth={activeTab === 'card' ? 2.25 : 1.75}
            />
            <span className="text-[11px] font-medium leading-none tracking-tight text-center whitespace-nowrap">
              কার্ড
            </span>
          </motion.button>

          {/* মাঝের প্রমিনেন্ট অ্যাকশন বাটন (+) — কোনো ওভারল্যাপ ছাড়াই উঁচুতে অবস্থান করে */}
          <div className="relative flex items-end justify-center h-full pb-2">
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={() => {
                setKeywordMenuOpen(false);
                setCategoryMenuOpen(false);
                setQuickMenuOpen((open) => !open);
              }}
              aria-label={quickMenuOpen ? 'কুইক মেনু বন্ধ করুন' : 'নতুন তৈরি করুন'}
              aria-expanded={quickMenuOpen}
              aria-controls="quick-create-menu"
              className="absolute -top-5 left-1/2 -translate-x-1/2 w-[52px] h-[52px] rounded-full bg-brand hover:bg-brand-hover text-white ring-4 ring-bottom-nav shadow-[0_6px_18px_rgba(53,79,79,0.34)] dark:shadow-[0_6px_20px_rgba(0,0,0,0.55)] flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <Plus
                className={`w-6 h-6 transition-transform duration-200 ${
                  quickMenuOpen ? 'rotate-45' : ''
                }`}
                strokeWidth={2.4}
              />
            </motion.button>
          </div>

          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => handleSelectAndClose(() => onSelectTab('reel'))}
            aria-label="রিল মেকার"
            className={`relative h-full flex flex-col items-center justify-end gap-1 pb-2 pt-2 min-h-[48px] px-1 min-w-0 transition-colors cursor-pointer ${
              activeTab === 'reel'
                ? 'text-brand-text font-semibold'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {activeTab === 'reel' && (
              <motion.span
                layoutId="mobile-nav-indicator"
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="absolute top-0 left-1/2 -translate-x-1/2 w-9 h-0.5 bg-brand rounded-full"
              />
            )}
            <Clapperboard
              className="w-5 h-5 shrink-0"
              strokeWidth={activeTab === 'reel' ? 2.25 : 1.75}
            />
            <span className="text-[11px] font-medium leading-none tracking-tight text-center whitespace-nowrap">
              রিল
            </span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => handleSelectAndClose(onOpenBrandKit)}
            aria-label="কাস্টম নাম ও লোগো"
            className={`relative h-full flex flex-col items-center justify-end gap-1 pb-2 pt-2 min-h-[48px] px-1 min-w-0 transition-colors cursor-pointer ${
              hasBrandSetup ? 'text-brand-text' : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Stamp className="w-5 h-5 shrink-0" strokeWidth={hasBrandSetup ? 2.15 : 1.75} />
            <span className="text-[11px] font-medium leading-none tracking-tight text-center whitespace-nowrap">
              ব্র্যান্ড
            </span>
          </motion.button>
        </div>
      </nav>

      {/* কুইক অ্যাকশন শিট / পপওভার (+) */}
      <AnimatePresence>
        {quickMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setQuickMenuOpen(false);
            }}
            className="fixed inset-0 z-[60] bg-slate-950/40 dark:bg-black/60 backdrop-blur-[2px] flex items-end justify-center md:justify-end p-0 md:p-6 md:pb-[5.25rem]"
          >
            <motion.div
              id="quick-create-menu"
              role="dialog"
              aria-modal="true"
              aria-labelledby="quick-create-title"
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="w-full md:w-80 bg-card border border-line rounded-t-3xl md:rounded-2xl shadow-2xl p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] md:p-4 space-y-2.5"
            >
              <div className="md:hidden flex justify-center pb-1">
                <div className="w-10 h-1.5 rounded-full bg-line-strong" />
              </div>

              <div className="flex items-center justify-between gap-2 pb-2 border-b border-line">
                <h2 id="quick-create-title" className="text-sm font-semibold text-ink">
                  নতুন তৈরি করুন
                </h2>
                <button
                  type="button"
                  onClick={() => setQuickMenuOpen(false)}
                  aria-label="বন্ধ করুন"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-muted hover:text-ink hover:bg-inset transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSelectAndClose(onQuickComposeCaption)}
                  className="w-full min-h-[48px] px-3 py-2.5 rounded-xl bg-card-alt hover:bg-brand-soft border border-line hover:border-brand-border flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-lg bg-brand text-white flex items-center justify-center shrink-0">
                    <PenLine className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink leading-tight">
                      কাস্টম ক্যাপশন লিখুন
                    </div>
                    <div className="text-xs text-ink-muted leading-snug">
                      নিজের লেখা যোগ বা সম্পাদনা করুন
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectAndClose(() => onSelectTab('card'))}
                  className="w-full min-h-[48px] px-3 py-2.5 rounded-xl bg-card-alt hover:bg-brand-soft border border-line hover:border-brand-border flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-lg bg-brand-soft border border-brand-border text-brand-text flex items-center justify-center shrink-0">
                    <ImageIcon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink leading-tight">
                      নতুন কোট কার্ড
                    </div>
                    <div className="text-xs text-ink-muted leading-snug">
                      পছন্দের ব্যাকগ্রাউন্ডে পিএনজি কার্ড বানান
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectAndClose(() => onSelectTab('reel'))}
                  className="w-full min-h-[48px] px-3 py-2.5 rounded-xl bg-card-alt hover:bg-brand-soft border border-line hover:border-brand-border flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-lg bg-brand-soft border border-brand-border text-brand-text flex items-center justify-center shrink-0">
                    <Clapperboard className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink leading-tight">
                      ৯:১৬ রিল ভিডিও
                    </div>
                    <div className="text-xs text-ink-muted leading-snug">
                      অডিও ও মোশনসহ শর্ট ভিডিও রেন্ডার করুন
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectAndClose(onOpenBrandKit)}
                  className="w-full min-h-[48px] px-3 py-2.5 rounded-xl bg-card-alt hover:bg-brand-soft border border-line hover:border-brand-border flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-lg bg-inset border border-line text-ink-secondary flex items-center justify-center shrink-0">
                    <Stamp className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink leading-tight">
                      কাস্টম নাম ও লোগো
                    </div>
                    <div className="text-xs text-ink-muted leading-snug">
                      ওয়াটারমার্ক ও স্বচ্ছ পিএনজি লোগো সেট করুন
                    </div>
                  </div>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
