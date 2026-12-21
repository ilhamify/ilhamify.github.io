import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { BrandKitDrawer } from './components/BrandKitDrawer';
import { CaptionGeneratorView } from './components/CaptionGeneratorView';
import { CardStudioView } from './components/CardStudioView';
import { DateOccasionBanner } from './components/DateOccasionBanner';
import { FloatingCaptionsBackdrop } from './components/FloatingCaptionsBackdrop';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ReelMakerView } from './components/ReelMakerView';
import { SiteFooter } from './components/SiteFooter';
import { WelcomeModal } from './components/WelcomeModal';
import { CAPTIONS_LIBRARY } from './data/captions';
import { ALL_SUBTOPIC_LABELS } from './data/themes';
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
import { matchAndScoreCaption } from './utils/captionSearch';

const VIEW_TRANSITION = {
  duration: 0.18,
  ease: [0.16, 1, 0.3, 1] as const,
};

const DOWNLOAD_COUNT_KEY = 'ilhamify_download_count_v1';
const HIJRI_OFFSET_KEY = 'ilhamify_hijri_offset_v1';
const BANNER_DISMISSED_KEY = 'ilhamify_date_banner_dismissed_v1';

const CATEGORY_LABELS: Record<CaptionCategory, string> = {
  islamic: 'ইসলামিক',
  motivational: 'মোটিভেশনাল',
};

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
  const [brandDrawerOpen, setBrandDrawerOpen] = useState<boolean>(false);
  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(() => !isInApp);
  const [welcomeContext, setWelcomeContext] = useState<'startup' | 'download'>('startup');

  // হেডার ও ক্যাপশন জেনারেটরের জন্য একক ফিল্টার ও সার্চ স্টেট
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [subTopic, setSubTopic] = useState<CaptionSubTopic>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterSelectionTick, setFilterSelectionTick] = useState<number>(0);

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

  const handleCategoryChange = (nextCategory: CategoryFilter) => {
    setActiveOccasionFilter(null);
    setCategoryFilter(nextCategory);
    setSubTopic('all');
    setFilterSelectionTick((t) => t + 1);
  };

  const handleSubTopicChange = (nextSubTopic: CaptionSubTopic) => {
    setActiveOccasionFilter(null);
    setSubTopic(nextSubTopic);
    setFilterSelectionTick((t) => t + 1);
  };

  const handleResetSearchFilters = () => {
    setActiveOccasionFilter(null);
    setSearchQuery('');
    setSubTopic('all');
    setFilterSelectionTick((t) => t + 1);
  };

  const handleViewOccasionCaptions = (occasion: DayOccasion) => {
    setCategoryFilter(occasion.category);
    setSubTopic('all');
    setSearchQuery('');
    setActiveOccasionFilter(occasion);
    setOccasionTrigger((n) => n + 1);
    setActiveTab('captions');
  };

  const { brandKit, updateBrandKit, resetBrandKit } = useBrandKit();
  const { isDark, toggleTheme } = useTheme();

  const handleSendToCard = (caption: string, attribution: string) => {
    setActiveCaption(caption);
    setActiveAttribution(attribution);
    setActiveTab('card');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendToReel = (caption: string, attribution: string) => {
    setActiveCaption(caption);
    setActiveAttribution(attribution);
    setActiveTab('reel');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickComposeCaption = () => {
    setActiveTab('captions');
    window.setTimeout(() => {
      const textarea = document.getElementById('custom-caption-textarea') as HTMLTextAreaElement | null;
      if (textarea) {
        textarea.scrollIntoView({ behavior: 'smooth', block: 'center' });
        textarea.focus();
      }
    }, 240);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen flex flex-col bg-canvas text-ink transition-colors duration-200 overflow-x-clip">
        <FloatingCaptionsBackdrop />
        <Header
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenBrandKit={() => setBrandDrawerOpen(true)}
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
          onChangeSearchQuery={setSearchQuery}
          onResetSearchFilters={handleResetSearchFilters}
        />

        <main className="relative z-10 flex-1 pb-4 md:pb-8">
          {!bannerDismissed && (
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
                  onChangeCaption={setActiveCaption}
                  onChangeAttribution={setActiveAttribution}
                  onSendToCard={handleSendToCard}
                  onSendToReel={handleSendToReel}
                  occasionFilter={activeOccasionFilter}
                  occasionTrigger={occasionTrigger}
                  onClearOccasionFilter={() => setActiveOccasionFilter(null)}
                  categoryFilter={categoryFilter}
                  subTopic={subTopic}
                  searchQuery={searchQuery}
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
                  onChangeSearchQuery={setSearchQuery}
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
                  onChangeCaption={setActiveCaption}
                  onChangeAttribution={setActiveAttribution}
                  brandKit={brandKit}
                  onUpdateBrandKit={updateBrandKit}
                  onOpenBrandKit={() => setBrandDrawerOpen(true)}
                  onSendToReel={() => {
                    setActiveTab('reel');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onDownloadComplete={handleDownloadComplete}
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
                  onChangeCaption={setActiveCaption}
                  onChangeAttribution={setActiveAttribution}
                  brandKit={brandKit}
                  onUpdateBrandKit={updateBrandKit}
                  onOpenBrandKit={() => setBrandDrawerOpen(true)}
                  onDownloadComplete={handleDownloadComplete}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <SiteFooter />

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
      </div>
    </MotionConfig>
  );
}
