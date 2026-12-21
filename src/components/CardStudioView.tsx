import { motion, useAnimate } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  Check,
  Clapperboard,
  Download,
  Stamp,
  Type,
} from 'lucide-react';
import { ASPECT_RATIOS, BACKGROUND_THEMES, TYPOGRAPHY_PRESETS } from '../data/themes';
import { useLoadedImage } from '../hooks/useLoadedImage';
import {
  BackgroundTheme,
  BrandKitState,
  CardSettings,
} from '../types/studio';
import { toBanglaNumber } from '../utils/banglaDigits';
import { renderQuoteCard } from '../utils/canvasRenderer';
import { getCachedVisualSceneEngine, loadVisualSceneEngine } from '../utils/sceneLoader';
import { ScrollReveal } from './ScrollReveal';
import { ThemeSelectorGrid } from './ThemeSelectorGrid';

interface CardStudioViewProps {
  caption: string;
  attribution: string;
  onChangeCaption: (text: string) => void;
  onChangeAttribution: (text: string) => void;
  brandKit: BrandKitState;
  onUpdateBrandKit: (patch: Partial<BrandKitState>) => void;
  onOpenBrandKit: () => void;
  onSendToReel: () => void;
  onDownloadComplete?: () => void;
}

export function CardStudioView({
  caption,
  attribution,
  onChangeCaption,
  onChangeAttribution,
  brandKit,
  onUpdateBrandKit,
  onOpenBrandKit,
  onSendToReel,
  onDownloadComplete,
}: CardStudioViewProps) {
  const [settings, setSettings] = useState<CardSettings>({
    aspectRatio: '1:1',
    themeId: 'emerald-night',
    typographyId: 'anek',
    fontSize: 52,
    textAlign: 'center',
    showQuoteMark: true,
    showDivider: true,
    customTextColor: null,
    customBgUrl: null,
    overlayMode: 'auto',
    overlayOpacity: 0,
    textShadow: 'none',
  });

  const [downloaded, setDownloaded] = useState(false);
  const [sceneEngineTick, setSceneEngineTick] = useState(0);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const [stageScope, animateStage] = useAnimate();
  const isFirstRenderRef = useRef(true);
  const logoImage = useLoadedImage(brandKit.logoDataUrl);

  const aspectSpec = useMemo(
    () => ASPECT_RATIOS.find((a) => a.id === settings.aspectRatio) ?? ASPECT_RATIOS[0],
    [settings.aspectRatio]
  );

  const theme = useMemo(
    () => BACKGROUND_THEMES.find((t) => t.id === settings.themeId) ?? BACKGROUND_THEMES[0],
    [settings.themeId]
  );

  const backgroundImage = useLoadedImage(settings.customBgUrl || theme.assetUrl || null);

  const typography = useMemo(
    () => TYPOGRAPHY_PRESETS.find((t) => t.id === settings.typographyId) ?? TYPOGRAPHY_PRESETS[0],
    [settings.typographyId]
  );

  useEffect(() => {
    if (!theme.scenePresetId || getCachedVisualSceneEngine()) return;
    let cancelled = false;
    loadVisualSceneEngine()
      .then(() => {
        if (!cancelled) {
          setSceneEngineTick((n) => n + 1);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [theme.scenePresetId]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = aspectSpec.width;
    canvas.height = aspectSpec.height;

    const draw = () => {
      renderQuoteCard({
        ctx,
        width: aspectSpec.width,
        height: aspectSpec.height,
        caption,
        attribution,
        theme,
        typography,
        settings,
        brandKit,
        logoImage,
        backgroundImage,
      });
    };

    draw();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(draw);
    }
  }, [
    aspectSpec,
    caption,
    attribution,
    theme,
    typography,
    settings,
    brandKit,
    logoImage,
    backgroundImage,
    sceneEngineTick,
  ]);

  // অনুপাত, থিম বা ফন্ট বদলালে মসৃণ কম্পোজিটর অ্যানিমেশন
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    if (!stageScope.current) return;
    animateStage(
      stageScope.current,
      { opacity: [0.76, 1], scale: [0.975, 1] },
      { duration: 0.18, ease: [0.16, 1, 0.3, 1] }
    );
  }, [
    settings.aspectRatio,
    settings.themeId,
    settings.customBgUrl,
    settings.typographyId,
    settings.textAlign,
    animateStage,
    stageScope,
  ]);

  const handleSelectTheme = (nextTheme: BackgroundTheme) => {
    const isVisual = Boolean(nextTheme.scenePresetId || nextTheme.assetUrl);
    setSettings((s) => ({
      ...s,
      themeId: nextTheme.id,
      customBgUrl: null,
      customTextColor: null,
      overlayMode: 'auto',
      overlayOpacity: isVisual ? nextTheme.defaultOverlay?.opacity ?? 0.24 : 0,
      textShadow: isVisual ? 'soft' : 'none',
    }));
  };

  const handleSelectCustomBg = (dataUrl: string | null) => {
    setSettings((s) => {
      if (dataUrl) {
        return {
          ...s,
          customBgUrl: dataUrl,
          customTextColor: '#FFFFFF',
          overlayMode: 'dark',
          overlayOpacity: 0.35,
          textShadow: 'soft',
        };
      }
      const isVisual = Boolean(theme.scenePresetId || theme.assetUrl);
      return {
        ...s,
        customBgUrl: null,
        customTextColor: null,
        overlayMode: 'auto',
        overlayOpacity: isVisual ? theme.defaultOverlay?.opacity ?? 0.24 : 0,
        textShadow: isVisual ? 'soft' : 'none',
      };
    });
  };

  const handleDownloadPng = async () => {
    if (theme.scenePresetId && !getCachedVisualSceneEngine()) {
      await loadVisualSceneEngine().catch(() => {});
    }

    const offscreen = document.createElement('canvas');
    offscreen.width = aspectSpec.width;
    offscreen.height = aspectSpec.height;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    renderQuoteCard({
      ctx,
      width: aspectSpec.width,
      height: aspectSpec.height,
      caption,
      attribution,
      theme,
      typography,
      settings,
      brandKit,
      logoImage,
      backgroundImage,
    });

    offscreen.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ilhamify-card-${aspectSpec.id.replace(':', 'x')}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2200);
      setTimeout(() => onDownloadComplete?.(), 500);
    }, 'image/png');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* কার্ড প্রিভিউ স্টেজ */}
        <div className="lg:col-span-7 lg:order-2 lg:sticky lg:top-24 space-y-4">
          <ScrollReveal delayMs={50}>
            <div className="bg-white dark:bg-[#142020] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-6 transition-colors duration-200">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                <span className="font-semibold text-slate-900 dark:text-slate-100">কার্ড প্রিভিউ</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{aspectSpec.sublabel} পিক্সেল</span>
              </div>
              <button
                type="button"
                onClick={onSendToReel}
                className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#192828] border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-[#213333] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Clapperboard className="w-3.5 h-3.5 shrink-0" />
                রিল ভিডিও বানান
              </button>
            </div>

            <div className="py-4 sm:py-5 flex items-center justify-center bg-slate-100/80 dark:bg-[#0A1111] rounded-xl mt-4 px-2.5 sm:px-4 overflow-hidden">
              <div ref={stageScope} className="flex items-center justify-center max-w-full">
                <canvas
                  ref={previewCanvasRef}
                  className="max-w-full w-auto h-auto max-h-[460px] sm:max-h-[540px] rounded-xl shadow-md border border-slate-200/80 dark:border-slate-800"
                  style={{
                    aspectRatio: `${aspectSpec.width} / ${aspectSpec.height}`,
                  }}
                />
              </div>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ঝকঝকে বাংলা টাইপোগ্রাফি ও স্বচ্ছ পিএনজি লোগোসহ হাই-রেজোলিউশন কার্ড ডাউনলোড হবে।
              </p>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleDownloadPng}
                className="min-h-[46px] px-6 py-2.5 text-sm font-semibold text-white bg-teal-700 rounded-xl hover:bg-teal-800 dark:hover:bg-teal-500 transition-colors flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
              >
                {downloaded ? (
                  <>
                    <Check className="w-4 h-4" />
                    কার্ড ডাউনলোড হয়েছে
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    কার্ড ডাউনলোড করুন
                  </>
                )}
              </motion.button>
            </div>
          </div>
          </ScrollReveal>
        </div>

        {/* কন্ট্রোল কলাম */}
        <div className="lg:col-span-5 lg:order-1 space-y-5">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              কার্ড মেকার
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              কার্ডের অনুপাত, দৃশ্যপট বা রঙের ব্যাকগ্রাউন্ড, বাংলা ফন্ট ও আপনার কাস্টম লোগো সাজিয়ে নিন।
            </p>
          </div>

          {/* ক্যাপশন লেখা */}
          <ScrollReveal>
            <section className="bg-white dark:bg-[#142020] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3.5 transition-colors duration-200">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">কার্ডের লেখা</h2>
              <textarea
                rows={3}
                value={caption}
                onChange={(e) => onChangeCaption(e.target.value)}
                placeholder="এখানে বাংলা ক্যাপশন লিখুন..."
                className="w-full p-3 text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-slate-50 dark:bg-[#0E1717] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:bg-white dark:focus:bg-[#121D1D] focus:border-teal-700 dark:focus:border-teal-400 resize-y"
              />
              <input
                type="text"
                value={attribution}
                onChange={(e) => onChangeAttribution(e.target.value)}
                placeholder="ঐচ্ছিক ছোট শিরোনাম বা সূত্র"
                className="w-full h-10 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-slate-50 dark:bg-[#0E1717] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:bg-white dark:focus:bg-[#121D1D] focus:border-teal-700 dark:focus:border-teal-400"
              />
            </section>
          </ScrollReveal>

          {/* অনুপাত নির্বাচন */}
          <ScrollReveal delayMs={50}>
            <section className="bg-white dark:bg-[#142020] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3 transition-colors duration-200">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                কার্ডের মাপ (অনুপাত)
              </h2>
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {ASPECT_RATIOS.map((ratio) => {
                  const active = settings.aspectRatio === ratio.id;
                  return (
                    <button
                      key={ratio.id}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, aspectRatio: ratio.id }))}
                      className={`min-h-[54px] min-w-0 px-2 sm:px-3 py-2 rounded-xl border text-center sm:text-left transition-colors ${
                        active
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-white dark:bg-[#192828] text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[11px] sm:text-xs font-semibold leading-tight">
                        {ratio.label}
                      </div>
                      <div
                        className={`text-[10px] sm:text-[11px] tabular-nums mt-0.5 leading-tight ${
                          active ? 'text-teal-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {ratio.sublabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </ScrollReveal>

          {/* ব্যাকগ্রাউন্ড ও দৃশ্যপট */}
          <ScrollReveal delayMs={70}>
            <ThemeSelectorGrid
              selectedThemeId={settings.themeId}
              activeTheme={theme}
              onSelectTheme={handleSelectTheme}
              customBgUrl={settings.customBgUrl}
              onSelectCustomBg={handleSelectCustomBg}
              overlayMode={settings.overlayMode}
              overlayOpacity={settings.overlayOpacity}
              textShadow={settings.textShadow}
              customTextColor={settings.customTextColor}
              onChangeOverlayMode={(overlayMode) => setSettings((s) => ({ ...s, overlayMode }))}
              onChangeOverlayOpacity={(overlayOpacity) =>
                setSettings((s) => ({ ...s, overlayOpacity }))
              }
              onChangeTextShadow={(textShadow) => setSettings((s) => ({ ...s, textShadow }))}
              onChangeCustomTextColor={(customTextColor) =>
                setSettings((s) => ({ ...s, customTextColor }))
              }
            />
          </ScrollReveal>

          {/* বাংলা টাইপোগ্রাফি */}
          <ScrollReveal delayMs={50}>
            <section className="bg-white dark:bg-[#142020] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 transition-colors duration-200">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Type className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              বাংলা ফন্ট ও বিন্যাস
            </h2>

            <div className="grid grid-cols-2 gap-2">
              {TYPOGRAPHY_PRESETS.map((preset) => {
                const active = settings.typographyId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, typographyId: preset.id }))}
                    className={`min-h-[42px] px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-medium rounded-xl border transition-colors text-left leading-snug ${
                      active
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white dark:bg-[#192828] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-4 items-center">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700 dark:text-slate-300">ফন্টের আকার</span>
                  <span className="tabular-nums text-slate-500 dark:text-slate-400">
                    {toBanglaNumber(settings.fontSize)}
                  </span>
                </div>
                <input
                  type="range"
                  min={34}
                  max={74}
                  step={2}
                  value={settings.fontSize}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, fontSize: parseInt(e.target.value, 10) }))
                  }
                  className="w-full accent-teal-700 dark:accent-teal-400 cursor-pointer"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  সাজানো
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, textAlign: 'center' }))}
                    className={`min-h-[38px] rounded-lg border flex items-center justify-center gap-1.5 text-xs font-medium transition-colors ${
                      settings.textAlign === 'center'
                        ? 'bg-slate-900 dark:bg-teal-700 text-white border-slate-900 dark:border-teal-700'
                        : 'bg-white dark:bg-[#192828] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <AlignCenter className="w-3.5 h-3.5" />
                    মাঝে
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, textAlign: 'left' }))}
                    className={`min-h-[38px] rounded-lg border flex items-center justify-center gap-1.5 text-xs font-medium transition-colors ${
                      settings.textAlign === 'left'
                        ? 'bg-slate-900 dark:bg-teal-700 text-white border-slate-900 dark:border-teal-700'
                        : 'bg-white dark:bg-[#192828] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <AlignLeft className="w-3.5 h-3.5" />
                    বামে
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSettings((s) => ({ ...s, showQuoteMark: !s.showQuoteMark }))}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  settings.showQuoteMark
                    ? 'bg-teal-50 dark:bg-teal-900/50 text-teal-800 dark:text-teal-100 border-teal-200 dark:border-teal-700/60'
                    : 'bg-white dark:bg-[#192828] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                উদ্ধৃতি চিহ্ন
              </button>
              <button
                type="button"
                onClick={() => setSettings((s) => ({ ...s, showDivider: !s.showDivider }))}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  settings.showDivider
                    ? 'bg-teal-50 dark:bg-teal-900/50 text-teal-800 dark:text-teal-100 border-teal-200 dark:border-teal-700/60'
                    : 'bg-white dark:bg-[#192828] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                বিভাজক রেখা
              </button>
            </div>
          </section>
          </ScrollReveal>

          {/* কাস্টম নাম ও লোগো */}
          <ScrollReveal delayMs={50}>
            <section className="bg-white dark:bg-[#142020] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3 transition-colors duration-200">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Stamp className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                কাস্টম নাম ও লোগো
              </h2>
              <button
                type="button"
                onClick={onOpenBrandKit}
                className="text-xs font-semibold text-teal-700 dark:text-teal-300 hover:text-teal-800 dark:hover:text-teal-200 transition-colors whitespace-nowrap"
              >
                পরিবর্তন করুন
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdateBrandKit({ showHandle: !brandKit.showHandle })}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  brandKit.showHandle
                    ? 'bg-teal-50 dark:bg-teal-900/50 text-teal-800 dark:text-teal-100 border-teal-200 dark:border-teal-700/60'
                    : 'bg-white dark:bg-[#192828] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {brandKit.showHandle ? 'নাম: চালু' : 'নাম: বন্ধ'}
              </button>

              <button
                type="button"
                onClick={() => onUpdateBrandKit({ showLogo: !brandKit.showLogo })}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  brandKit.showLogo && brandKit.logoDataUrl
                    ? 'bg-teal-50 dark:bg-teal-900/50 text-teal-800 dark:text-teal-100 border-teal-200 dark:border-teal-700/60'
                    : 'bg-white dark:bg-[#192828] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {brandKit.logoDataUrl
                  ? brandKit.showLogo
                    ? 'পিএনজি লোগো: চালু'
                    : 'পিএনজি লোগো: বন্ধ'
                  : 'কোনো লোগো নেই'}
              </button>
            </div>
          </section>
          </ScrollReveal>
        </div>
      </div>
    </div>
  );
}
