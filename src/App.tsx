import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Check } from 'lucide-react';
import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BrandKitDrawer } from './components/BrandKitDrawer';
import { CaptionGeneratorView } from './components/CaptionGeneratorView';
import { CardStudioView } from './components/CardStudioView';
import { DateOccasionBanner } from './components/DateOccasionBanner';
import { FloatingCaptionsBackdrop } from './components/FloatingCaptionsBackdrop';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ReelMakerView } from './components/ReelMakerView';
import { SiteFooter } from './components/SiteFooter';
import { VoiceApiKeyModal } from './components/VoiceApiKeyModal';
import { WelcomeModal } from './components/WelcomeModal';
import { CAPTIONS_LIBRARY } from './data/captions';
import { ALL_SUBTOPIC_LABELS } from './data/themes';
import { useBanglaVoiceover } from './hooks/useBanglaVoiceover';
import { useBrandKit } from './hooks/useBrandKit';
import { useFavoriteCaptions } from './hooks/useFavoriteCaptions';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useTheme } from './hooks/useTheme';
import {
  CaptionCategory,
  CaptionItem,
  CaptionSubTopic,
  CategoryFilter,
  StudioTab,
} from './types/studio';
import { isRunningInInstalledAppOrWebView } from './utils/appEnvironment';
import {
  DayOccasion,
  getDayOccasion,
  getHijriDate,
  getRevisedBanglaDate,
  HijriOffset,
} from './utils/calendarDates';
import {
  buildCaptionSearchIndex,
  prepareSearchQuery,
  scoreIndexedCaption,
} from './utils/captionSearch';

const VIEW_TRANSITION = {
  duration: 0.18,
  ease: [0.16, 1, 0.3, 1] as const,
};

const DOWNLOAD_COUNT_KEY = 'ilhamify_download_count_v1';
const HIJRI_OFFSET_KEY = 'ilhamify_hijri_offset_v1';
const BANNER_DISMISSED_KEY = 'ilhamify_date_banner_dismissed_v1';
const SEARCH_DEBOUNCE_MS = 200;

const CATEGORY_LABELS: Record<CaptionCategory, string> = {
  islamic: 'ইসলামিক',
  motivational: 'মোটিভেশনাল',
};

// পুরো ক্যাপশন লাইব্রেরির জন্য মডিউল লেভেলে একবার প্রি-কম্পিউট করা সার্চ ইন্ডেক্স
const LIBRARY_SEARCH_INDEX = buildCaptionSearchIndex(
  CAPTIONS_LIBRARY,
  (item) => ALL_SUBTOPIC_LABELS[item.subTopic],
  (item) => CATEGORY_LABELS[item.category]
);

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

export default function App() {
  const { isInstalled } = usePWAInstall();
  const isInApp = isInstalled || isRunningInInstalledAppOrWebView();
  const [activeTab, setActiveTab] = useState<StudioTab>('captions');
  const [activeCaption, setActiveCaption] = useState<string>(CAPTIONS_LIBRARY[0].text);
  const [activeAttribution, setActiveAttribution] = useState<string>(
    CAPTIONS_LIBRARY[0].attribution
  );
  const [activeCategory, setActiveCategory] = useState<CaptionCategory | null>(
    CAPTIONS_LIBRARY[0].category
  );
  const [activeSubTopic, setActiveSubTopic] = useState<Exclude<CaptionSubTopic, 'all'> | null>(
    CAPTIONS_LIBRARY[0].subTopic
  );
  const [customHashtags, setCustomHashtags] = useState<string>('');
  const [hashtagToast, setHashtagToast] = useState<string | null>(null);
  const hashtagToastTimerRef = useRef<number | null>(null);
  const [brandDrawerOpen, setBrandDrawerOpen] = useState<boolean>(false);
  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(() => !isInApp);
  const [welcomeContext, setWelcomeContext] = useState<'startup' | 'download'>('startup');

  useEffect(() => {
    return () => {
      if (hashtagToastTimerRef.current !== null) {
        window.clearTimeout(hashtagToastTimerRef.current);
      }
    };
  }, []);

  // হেডার ও ক্যাপশন জেনারেটরের জন্য একক ফিল্টার ও ডিবাউন্সড সার্চ স্টেট
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [subTopic, setSubTopic] = useState<CaptionSubTopic>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState<string>('');
  const [filterSelectionTick, setFilterSelectionTick] = useState<number>(0);

  // ২০০ms ডিবাউন্স — খালি হলে তাৎক্ষণিক রিসেট, যাতে কি-স্ট্রোকে ফ্রিজ না হয়
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setDebouncedSearchQuery('');
      return;
    }

    const timer = window.setTimeout(() => {
      startTransition(() => {
        setDebouncedSearchQuery(trimmed);
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchQuery]);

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

  const savedSearchIndex = useMemo(
    () =>
      buildCaptionSearchIndex(
        savedPool,
        (item) => ALL_SUBTOPIC_LABELS[item.subTopic],
        (item) => CATEGORY_LABELS[item.category]
      ),
    [savedPool]
  );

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

  const filteredPool = useMemo(() => {
    const prepared = prepareSearchQuery(debouncedSearchQuery);
    const source =
      categoryFilter === 'saved' ? savedSearchIndex : LIBRARY_SEARCH_INDEX;

    if (!prepared) {
      const matched: CaptionItem[] = [];
      for (let i = 0; i < source.length; i++) {
        const entry = source[i];
        if (
          categoryFilter !== 'saved' &&
          categoryFilter !== 'all' &&
          entry.item.category !== categoryFilter
        ) {
          continue;
        }
        if (subTopic !== 'all' && entry.item.subTopic !== subTopic) continue;
        matched.push(entry.item);
      }
      return categoryFilter === 'all' ? interleaveCaptions(matched) : matched;
    }

    const scored: { item: CaptionItem; score: number }[] = [];
    for (let i = 0; i < source.length; i++) {
      const entry = source[i];
      if (
        categoryFilter !== 'saved' &&
        categoryFilter !== 'all' &&
        entry.item.category !== categoryFilter
      ) {
        continue;
      }
      if (subTopic !== 'all' && entry.item.subTopic !== subTopic) continue;

      const score = scoreIndexedCaption(entry, prepared);
      if (score > 0) {
        scored.push({ item: entry.item, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.map((entry) => entry.item);
  }, [categoryFilter, savedSearchIndex, subTopic, debouncedSearchQuery]);

  const downloadCountRef = useRef<number>((() => {
    try {
      const raw = localStorage.getItem(DOWNLOAD_COUNT_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch {
      return 0;
    }
  })());

  const handleDownloadComplete = () => {
    if (isInApp || isRunningInInstalledAppOrWebView() || welcomeOpen) return;
    const nextCount = downloadCountRef.current + 1;
    downloadCountRef.current = nextCount;
    try {
      localStorage.setItem(DOWNLOAD_COUNT_KEY, String(nextCount));
    } catch {
      // স্টোরেজ ত্রুটি উপেক্ষা করুন
    }

    // প্রথম ডাউনলোডে এবং এরপর প্রতি ৩ বার ডাউনলোডের পর পপআপ দেখান
    if (nextCount === 1 || nextCount % 3 === 0) {
      setWelcomeContext('download');
      setWelcomeOpen(true);
    }
  };

  const [hijriOffset, setHijriOffset] = useState<HijriOffset>(() => {
    try {
      const raw = localStorage.getItem(HIJRI_OFFSET_KEY);
      if (raw === '-1' || raw === '0' || raw === '1') {
        return Number(raw) as HijriOffset;
      }
    } catch {
      // স্টোরেজ ত্রুটি উপেক্ষা করুন
    }
    return 0;
  });

  const [bannerDismissed, setBannerDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(BANNER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [activeOccasionFilter, setActiveOccasionFilter] = useState<DayOccasion | null>(null);
  const [occasionTrigger, setOccasionTrigger] = useState<number>(0);

  const todayDate = useMemo(() => new Date(), []);
  const banglaDate = useMemo(() => getRevisedBanglaDate(todayDate), [todayDate]);
  const hijriDate = useMemo(() => getHijriDate(todayDate, hijriOffset), [todayDate, hijriOffset]);
  const dayOccasion = useMemo(
    () => getDayOccasion(todayDate, banglaDate, hijriDate),
    [todayDate, banglaDate, hijriDate]
  );

  const handleChangeHijriOffset = (nextOffset: HijriOffset) => {
    setHijriOffset(nextOffset);
    try {
      localStorage.setItem(HIJRI_OFFSET_KEY, String(nextOffset));
    } catch {
      // স্টোরেজ ত্রুটি উপেক্ষা করুন
    }
  };

  const handleDismissBanner = () => {
    setBannerDismissed(true);
    try {
      sessionStorage.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // স্টোরেজ ত্রুটি উপেক্ষা করুন
    }
  };

  const handleCategoryChange = useCallback((nextCategory: CategoryFilter) => {
    setActiveOccasionFilter(null);
    setCategoryFilter(nextCategory);
    setSubTopic('all');
    setFilterSelectionTick((t) => t + 1);
  }, []);

  const handleSubTopicChange = useCallback((nextSubTopic: CaptionSubTopic) => {
    setActiveOccasionFilter(null);
    setSubTopic(nextSubTopic);
    setFilterSelectionTick((t) => t + 1);
  }, []);

  const handleResetSearchFilters = useCallback(() => {
    setActiveOccasionFilter(null);
    setSearchQuery('');
    setDebouncedSearchQuery('');
    setSubTopic('all');
    setFilterSelectionTick((t) => t + 1);
  }, []);

  const handleChangeSearchQuery = useCallback((nextQuery: string) => {
    setSearchQuery(nextQuery);
    if (!nextQuery.trim()) {
      setDebouncedSearchQuery('');
    }
  }, []);

  const handleViewOccasionCaptions = (occasion: DayOccasion) => {
    setCategoryFilter(occasion.category);
    setSubTopic('all');
    setSearchQuery('');
    setDebouncedSearchQuery('');
    setActiveOccasionFilter(occasion);
    setOccasionTrigger((n) => n + 1);
    setActiveTab('captions');
  };

  const { brandKit, updateBrandKit, resetBrandKit } = useBrandKit();
  const { isDark, toggleTheme } = useTheme();
  const voiceover = useBanglaVoiceover();

  const mainScrollRef = useRef<HTMLElement>(null);

  const scrollSheetToTop = useCallback(() => {
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleChangeActiveMeta = useCallback(
    (
      category: CaptionCategory | null,
      nextSubTopic: Exclude<CaptionSubTopic, 'all'> | null
    ) => {
      setActiveCategory(category);
      setActiveSubTopic(nextSubTopic);
    },
    []
  );

  const handleHashtagsCopied = useCallback((tagsText: string) => {
    setHashtagToast(tagsText);
    if (hashtagToastTimerRef.current !== null) {
      window.clearTimeout(hashtagToastTimerRef.current);
    }
    hashtagToastTimerRef.current = window.setTimeout(() => {
      setHashtagToast(null);
    }, 2400);
  }, []);

  const handleSendToCard = useCallback(
    (caption: string, attribution: string, item?: CaptionItem) => {
      setActiveCaption(caption);
      setActiveAttribution(attribution);
      if (item) {
        setActiveCategory(item.category);
        setActiveSubTopic(item.subTopic);
      }
      setActiveTab('card');
      scrollSheetToTop();
    },
    [scrollSheetToTop]
  );

  const handleSendToReel = useCallback(
    (caption: string, attribution: string, item?: CaptionItem) => {
      setActiveCaption(caption);
      setActiveAttribution(attribution);
      if (item) {
        setActiveCategory(item.category);
        setActiveSubTopic(item.subTopic);
      }
      setActiveTab('reel');
      scrollSheetToTop();
    },
    [scrollSheetToTop]
  );

  const handleQuickComposeCaption = useCallback(() => {
    setActiveTab('captions');
    window.setTimeout(() => {
      const textarea = document.getElementById('custom-caption-textarea') as HTMLTextAreaElement | null;
      if (textarea) {
        textarea.scrollIntoView({ behavior: 'smooth', block: 'center' });
        textarea.focus();
      }
    }, 240);
  }, []);

  const handleSelectTab = useCallback(
    (tab: StudioTab) => {
      setActiveTab(tab);
      scrollSheetToTop();
    },
    [scrollSheetToTop]
  );

  const handleOpenBrandKit = useCallback(() => {
    setBrandDrawerOpen(true);
  }, []);

  const handleClearOccasionFilter = useCallback(() => {
    setActiveOccasionFilter(null);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative h-[100dvh] w-full flex flex-col bg-canvas text-ink transition-colors duration-200 overflow-hidden">
        <FloatingCaptionsBackdrop />
        <Header
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onOpenBrandKit={handleOpenBrandKit}
          onQuickComposeCaption={handleQuickComposeCaption}
          brandKit={brandKit}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          categoryFilter={categoryFilter}
          subTopic={subTopic}
          searchQuery={searchQuery}
          totalCaptionCount={totalCaptionCount}
          categoryCounts={categoryCounts}
          savedCount={savedPool.length}
          matchedCount={filteredPool.length}
          onChangeCategory={handleCategoryChange}
          onChangeSubTopic={handleSubTopicChange}
          onChangeSearchQuery={handleChangeSearchQuery}
          onResetSearchFilters={handleResetSearchFilters}
        />

        {/* স্থির রাউন্ডেড ক্রিম/আইভরি শিট: শুধু ভেতরের ক্যাপশন/কন্টেন্ট স্ক্রল হবে */}
        <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
          <div
            aria-hidden="true"
            className="w-full h-6 bg-header shrink-0 -mb-6 transition-colors duration-200"
          />
          <div className="relative z-10 flex-1 min-h-0 w-full bg-canvas rounded-t-3xl shadow-[0_-6px_22px_rgba(34,48,48,0.12)] dark:shadow-[0_-8px_26px_rgba(0,0,0,0.42)] overflow-hidden flex flex-col transition-colors duration-200">
            <main
              ref={mainScrollRef}
              className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain sheet-scrollbar scroll-smooth pt-2 md:pt-3 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] md:pb-8"
            >
              {/* তারিখ ও উপলক্ষ কার্ড শুধুমাত্র প্রথম ট্যাব ("ক্যাপশন")-এ দেখানো হবে */}
              {activeTab === 'captions' && !bannerDismissed && (
                <DateOccasionBanner
                  banglaDate={banglaDate}
                  hijriDate={hijriDate}
                  hijriOffset={hijriOffset}
                  onChangeHijriOffset={handleChangeHijriOffset}
                  occasion={dayOccasion}
                  onViewOccasionCaptions={handleViewOccasionCaptions}
                  onDismiss={handleDismissBanner}
                />
              )}

              <AnimatePresence mode="wait" initial={false}>
                {activeTab === 'captions' && (
                  <motion.div
                    key="captions"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={VIEW_TRANSITION}
                  >
                    <CaptionGeneratorView
                      activeCaption={activeCaption}
                      activeAttribution={activeAttribution}
                      activeCategory={activeCategory}
                      activeSubTopic={activeSubTopic}
                      customHashtags={customHashtags}
                      onChangeCaption={setActiveCaption}
                      onChangeAttribution={setActiveAttribution}
                      onChangeActiveMeta={handleChangeActiveMeta}
                      onChangeCustomHashtags={setCustomHashtags}
                      onHashtagsCopied={handleHashtagsCopied}
                      onSendToCard={handleSendToCard}
                      onSendToReel={handleSendToReel}
                      occasionFilter={activeOccasionFilter}
                      occasionTrigger={occasionTrigger}
                      onClearOccasionFilter={handleClearOccasionFilter}
                      categoryFilter={categoryFilter}
                      subTopic={subTopic}
                      searchQuery={debouncedSearchQuery}
                      filteredPool={filteredPool}
                      totalCaptionCount={totalCaptionCount}
                      savedPoolCount={savedPool.length}
                      customSaved={customSaved}
                      filterSelectionTick={filterSelectionTick}
                      isFavorite={isFavorite}
                      toggleFavoriteId={toggleFavoriteId}
                      saveCustomCaption={saveCustomCaption}
                      onChangeCategory={handleCategoryChange}
                      onChangeSubTopic={handleSubTopicChange}
                      onChangeSearchQuery={handleChangeSearchQuery}
                      onResetSearchFilters={handleResetSearchFilters}
                    />
                  </motion.div>
                )}

                {activeTab === 'card' && (
                  <motion.div
                    key="card"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={VIEW_TRANSITION}
                  >
                    <CardStudioView
                      caption={activeCaption}
                      attribution={activeAttribution}
                      category={activeCategory}
                      subTopic={activeSubTopic}
                      customHashtags={customHashtags}
                      onHashtagsCopied={handleHashtagsCopied}
                      onChangeCaption={setActiveCaption}
                      onChangeAttribution={setActiveAttribution}
                      brandKit={brandKit}
                      onUpdateBrandKit={updateBrandKit}
                      onOpenBrandKit={handleOpenBrandKit}
                      onSendToReel={() => {
                        setActiveTab('reel');
                        scrollSheetToTop();
                      }}
                      onDownloadComplete={handleDownloadComplete}
                      voiceover={voiceover}
                    />
                  </motion.div>
                )}

                {activeTab === 'reel' && (
                  <motion.div
                    key="reel"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={VIEW_TRANSITION}
                  >
                    <ReelMakerView
                      caption={activeCaption}
                      attribution={activeAttribution}
                      category={activeCategory}
                      subTopic={activeSubTopic}
                      customHashtags={customHashtags}
                      onHashtagsCopied={handleHashtagsCopied}
                      onChangeCaption={setActiveCaption}
                      onChangeAttribution={setActiveAttribution}
                      brandKit={brandKit}
                      onUpdateBrandKit={updateBrandKit}
                      onOpenBrandKit={handleOpenBrandKit}
                      onDownloadComplete={handleDownloadComplete}
                      voiceover={voiceover}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <SiteFooter />
            </main>
          </div>
        </div>

        <AnimatePresence>
          {hashtagToast && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-2rem)] px-4 py-2.5 rounded-2xl bg-brand-deep text-white border border-white/15 shadow-[0_10px_28px_rgba(26,40,40,0.28)] dark:bg-card dark:text-ink dark:border-brand/50 pointer-events-none"
            >
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                <Check className="w-4 h-4 text-emerald-300 dark:text-emerald-400 shrink-0" />
                <span>হ্যাশট্যাগ কপি হয়েছে</span>
              </div>
              <p className="text-[11px] text-white/80 dark:text-ink-muted truncate mt-0.5 max-w-[calc(100vw-4rem)] sm:max-w-md">
                {hashtagToast}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <OfflineIndicator />

        {!isInApp && (
          <WelcomeModal
            open={welcomeOpen}
            triggerContext={welcomeContext}
            onClose={() => setWelcomeOpen(false)}
          />
        )}

        <BrandKitDrawer
          open={brandDrawerOpen}
          onClose={() => setBrandDrawerOpen(false)}
          brandKit={brandKit}
          onUpdate={updateBrandKit}
          onReset={resetBrandKit}
        />

        <VoiceApiKeyModal
          open={voiceover.apiModalOpen}
          hasApiKey={voiceover.hasApiKey}
          currentApiKey={voiceover.apiKey}
          onSave={(key) => voiceover.saveApiKey(key, activeCaption)}
          onRemove={voiceover.removeApiKey}
          onClose={voiceover.closeApiModal}
        />
      </div>
    </MotionConfig>
  );
}
