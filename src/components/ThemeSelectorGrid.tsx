import { Check, ImagePlus, Palette, Shuffle, Trash2 } from 'lucide-react';
import { ChangeEvent, RefObject, useEffect, useMemo, useRef, useState } from 'react';
import {
  BACKGROUND_CATEGORIES,
  BACKGROUND_THEMES,
  getInterleavedThemes,
  getThemeBackgroundCss,
} from '../data/themes';
import {
  BackgroundCategory,
  BackgroundTheme,
  OverlayMode,
  TextShadowStrength,
} from '../types/studio';
import { toBanglaNumber } from '../utils/banglaDigits';
import {
  downscaleGalleryImageFile,
  getCachedVisualSceneEngine,
  loadVisualSceneEngine,
} from '../utils/sceneLoader';

type ThemeFilter = 'all' | BackgroundCategory;

interface ThemeSelectorGridProps {
  selectedThemeId: string;
  activeTheme: BackgroundTheme;
  onSelectTheme: (theme: BackgroundTheme) => void;
  customBgUrl: string | null;
  onSelectCustomBg: (dataUrl: string | null) => void;
  overlayMode: OverlayMode;
  overlayOpacity: number;
  textShadow: TextShadowStrength;
  customTextColor: string | null;
  onChangeOverlayMode: (mode: OverlayMode) => void;
  onChangeOverlayOpacity: (opacity: number) => void;
  onChangeTextShadow: (shadow: TextShadowStrength) => void;
  onChangeCustomTextColor: (color: string | null) => void;
  isReelMode?: boolean;
}

function LazySceneThumbnail({
  theme,
  scrollRootRef,
}: {
  theme: BackgroundTheme;
  scrollRootRef: RefObject<HTMLDivElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !theme.scenePresetId) return;

    let cancelled = false;
    let observer: IntersectionObserver | null = null;

    const drawThumb = () => {
      if (cancelled || !theme.scenePresetId) return;
      const engine = getCachedVisualSceneEngine();
      if (!engine) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = 180;
      const h = 104;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);
      engine.renderVisualScene(ctx, w, h, theme.scenePresetId, 0.25, false);
      setRendered(true);
    };

    const startLoadAndDraw = () => {
      if (getCachedVisualSceneEngine()) {
        drawThumb();
        return;
      }
      loadVisualSceneEngine()
        .then(() => {
          if (!cancelled) drawThumb();
        })
        .catch(() => {
          // থাম্বনেইল লোড ব্যর্থ হলে গ্রেডিয়েন্ট ব্যাকআপ থাকবে
        });
    };

    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            startLoadAndDraw();
            observer?.disconnect();
          }
        },
        { root: scrollRootRef.current, rootMargin: '60px' }
      );
      observer.observe(canvas);
    } else {
      startLoadAndDraw();
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [theme.scenePresetId, scrollRootRef]);

  if (!theme.scenePresetId) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 pointer-events-none ${
        rendered ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}

const OVERLAY_MODE_OPTIONS: { id: OverlayMode; label: string }[] = [
  { id: 'auto', label: 'স্বয়ংক্রিয়' },
  { id: 'dark', label: 'ডার্ক' },
  { id: 'light', label: 'লাইট' },
  { id: 'none', label: 'বন্ধ' },
];

const SHADOW_OPTIONS: { id: TextShadowStrength; label: string }[] = [
  { id: 'none', label: 'বন্ধ' },
  { id: 'soft', label: 'হালকা' },
  { id: 'strong', label: 'গাঢ়' },
];

const TEXT_COLOR_OPTIONS: { id: string | null; label: string }[] = [
  { id: null, label: 'থিমের রঙ' },
  { id: '#FFFFFF', label: 'সাদা' },
  { id: '#111827', label: 'গাঢ় কালো' },
];

export function ThemeSelectorGrid({
  selectedThemeId,
  activeTheme,
  onSelectTheme,
  customBgUrl,
  onSelectCustomBg,
  overlayMode,
  overlayOpacity,
  textShadow,
  customTextColor,
  onChangeOverlayMode,
  onChangeOverlayOpacity,
  onChangeTextShadow,
  onChangeCustomTextColor,
  isReelMode = false,
}: ThemeSelectorGridProps) {
  const [filter, setFilter] = useState<ThemeFilter>('all');
  const [mixSeed, setMixSeed] = useState<number>(0);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const filteredThemes = useMemo(() => {
    if (filter === 'all') {
      return getInterleavedThemes(BACKGROUND_THEMES, mixSeed);
    }
    return BACKGROUND_THEMES.filter((t) => t.category === filter);
  }, [filter, mixSeed]);

  const handleGalleryFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setGalleryError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setGalleryError('অনুগ্রহ করে JPG, PNG বা WebP ফরম্যাটের ছবি নির্বাচন করুন।');
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      setGalleryError('ছবিটি ১২ মেগাবাইটের বেশি বড়। অনুগ্রহ করে অপেক্ষাকৃত ছোট ছবি দিন।');
      return;
    }

    setGalleryLoading(true);
    try {
      const optimizedDataUrl = await downscaleGalleryImageFile(file, 1920);
      onSelectCustomBg(optimizedDataUrl);
    } catch {
      setGalleryError('নির্বাচিত ছবিটি লোড করা যায়নি। অন্য একটি ছবি দিয়ে চেষ্টা করুন।');
    } finally {
      setGalleryLoading(false);
    }
  };

  const activeDisplayName = customBgUrl ? 'নিজস্ব গ্যালারি ছবি' : activeTheme.name;
  const overlayPercent = Math.round(overlayOpacity * 100);

  return (
    <section className="bg-white dark:bg-[#142020] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 transition-colors duration-200">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 whitespace-nowrap">
          <Palette className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0" />
          ব্যাকগ্রাউন্ড ও দৃশ্যপট
        </h2>
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
          {activeDisplayName}
        </span>
      </div>

      {/* ক্যাটাগরি ফিল্টার */}
      <div
        role="tablist"
        aria-label="ব্যাকগ্রাউন্ড ক্যাটাগরি"
        className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-[#0E1717] rounded-xl"
      >
        {BACKGROUND_CATEGORIES.map((cat) => {
          const isCurrent = filter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              onClick={() => setFilter(cat.id)}
              className={`min-h-[38px] px-1.5 py-1.5 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap truncate ${
                isCurrent
                  ? 'bg-white dark:bg-[#1E2E2E] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* "সবগুলো" ট্যাবে মিশ্র সাজানোর বার */}
      {filter === 'all' && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>সব ক্যাটাগরি থেকে পালাক্রমে মিশ্রিত</span>
          <button
            type="button"
            onClick={() => {
              setMixSeed((s) => s + 1);
              scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[34px] rounded-lg text-xs font-medium text-teal-700 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-950/40 hover:bg-teal-100/70 dark:hover:bg-teal-900/50 transition-colors whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5" />
            এলোমেলো সাজান
          </button>
        </div>
      )}

      {/* ভিজ্যুয়াল ও রঙের প্রিসেট গ্রিড */}
      <div ref={scrollContainerRef} className="max-h-[296px] overflow-y-auto p-1 -m-1">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {filteredThemes.map((t) => {
            const active = !customBgUrl && selectedThemeId === t.id;
            const bgStyle = getThemeBackgroundCss(t);

            return (
              <button
                key={t.id}
                type="button"
                title={t.name}
                aria-label={t.name}
                aria-pressed={active}
                onClick={() => onSelectTheme(t)}
                className={`group rounded-xl border overflow-hidden text-left transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                  active
                    ? 'ring-2 ring-teal-700 dark:ring-teal-400 ring-offset-2 dark:ring-offset-[#142020] border-teal-700 dark:border-teal-400'
                    : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div
                  className="h-14 w-full px-2.5 flex items-center justify-between relative overflow-hidden"
                  style={{ background: bgStyle }}
                >
                  <LazySceneThumbnail theme={t} scrollRootRef={scrollContainerRef} />
                  <div className="relative z-10 flex flex-col gap-0.5">
                    <span
                      className="text-xs font-semibold leading-none tracking-tight"
                      style={{ color: t.textColor }}
                    >
                      অ আ
                    </span>
                    <span
                      className="block w-4 h-0.5 rounded-full opacity-90"
                      style={{ backgroundColor: t.accentColor }}
                    />
                  </div>
                  {active && (
                    <span
                      className={`relative z-10 w-5 h-5 rounded-full flex items-center justify-center ${
                        t.isDark ? 'bg-black/35 text-white' : 'bg-white/80 text-slate-900'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
                <div className="px-2 py-1.5 bg-white dark:bg-[#192828] border-t border-slate-100 dark:border-slate-800">
                  <div
                    className={`text-[11px] font-medium truncate leading-snug ${
                      active
                        ? 'text-teal-800 dark:text-teal-200 font-semibold'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {t.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* নিজস্ব গ্যালারি ছবি যোগ করার সেকশন */}
      <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleGalleryFileChange}
          className="hidden"
        />

        {customBgUrl ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={customBgUrl}
                alt="নির্বাচিত ব্যাকগ্রাউন্ড ছবি"
                className="w-11 h-11 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  নিজস্ব গ্যালারি ছবি চালু রয়েছে
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {isReelMode ? 'মৃদু জুম লুপসহ রেন্ডার হবে' : 'সম্পূর্ণ অফলাইনে প্রিভিউ ও ডাউনলোড'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={galleryLoading}
                className="min-h-[38px] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#192828] border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-[#213333] transition-colors whitespace-nowrap"
              >
                বদলান
              </button>
              <button
                type="button"
                onClick={() => onSelectCustomBg(null)}
                aria-label="নিজস্ব ছবি সরান"
                className="min-h-[38px] px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 bg-white dark:bg-[#192828] border border-rose-200 dark:border-rose-800/70 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors flex items-center gap-1 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                সরান
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={galleryLoading}
            className="w-full min-h-[42px] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#0E1717] border border-dashed border-slate-300 dark:border-slate-700 rounded-xl hover:border-teal-700 dark:hover:border-teal-400 hover:bg-teal-50/40 dark:hover:bg-teal-950/30 transition-colors flex items-center justify-center gap-2"
          >
            <ImagePlus className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0" />
            <span>
              {galleryLoading
                ? 'ছবি প্রস্তুত হচ্ছে...'
                : 'গ্যালারি থেকে নিজস্ব ছবি যোগ করুন'}
            </span>
          </button>
        )}

        {galleryError && (
          <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
            {galleryError}
          </p>
        )}
      </div>

      {/* টেক্সট স্পষ্টতা ও ওভারলে / স্ক্রিম নিয়ন্ত্রণ */}
      <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            টেক্সট স্পষ্টতা ও ওভারলে
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {overlayMode === 'none'
              ? 'ওভারলে বন্ধ'
              : `স্ক্রিম ${toBanglaNumber(overlayPercent)}%`}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1 sm:gap-1.5">
          {OVERLAY_MODE_OPTIONS.map((opt) => {
            const active = overlayMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeOverlayMode(opt.id)}
                className={`min-h-[38px] px-1 sm:px-2 py-1.5 text-[11px] sm:text-xs font-medium rounded-lg border transition-colors whitespace-nowrap truncate ${
                  active
                    ? 'bg-slate-900 dark:bg-teal-700 text-white border-slate-900 dark:border-teal-700'
                    : 'bg-white dark:bg-[#192828] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#213333]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div>
          <input
            type="range"
            aria-label="ওভারলে ঘনত্ব"
            min={0}
            max={0.75}
            step={0.05}
            disabled={overlayMode === 'none'}
            value={overlayOpacity}
            onChange={(e) => onChangeOverlayOpacity(parseFloat(e.target.value))}
            className="w-full accent-teal-700 dark:accent-teal-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              টেক্সট শ্যাডো
            </span>
            <div className="grid grid-cols-3 gap-1">
              {SHADOW_OPTIONS.map((opt) => {
                const active = textShadow === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTextShadow(opt.id)}
                    className={`min-h-[36px] px-1.5 py-1 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-teal-50 dark:bg-teal-900/50 text-teal-800 dark:text-teal-100 border-teal-300 dark:border-teal-700/70'
                        : 'bg-white dark:bg-[#192828] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              লেখার রঙ
            </span>
            <div className="grid grid-cols-3 gap-1">
              {TEXT_COLOR_OPTIONS.map((opt) => {
                const active = customTextColor === opt.id;
                return (
                  <button
                    key={opt.id ?? 'theme'}
                    type="button"
                    onClick={() => onChangeCustomTextColor(opt.id)}
                    className={`min-h-[36px] px-1.5 py-1 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap truncate ${
                      active
                        ? 'bg-teal-50 dark:bg-teal-900/50 text-teal-800 dark:text-teal-100 border-teal-300 dark:border-teal-700/70'
                        : 'bg-white dark:bg-[#192828] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
