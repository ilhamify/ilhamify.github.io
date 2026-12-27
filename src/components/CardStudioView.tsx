import { motion, useAnimate } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  Check,
  Clapperboard,
  Download,
  Hash,
  Stamp,
  Type,
} from 'lucide-react';
import {
  ALL_SUBTOPIC_LABELS,
  ASPECT_RATIOS,
  BACKGROUND_THEMES,
  TYPOGRAPHY_PRESETS,
} from '../data/themes';
import { VoiceoverController } from '../hooks/useBanglaVoiceover';
import { useLoadedImage } from '../hooks/useLoadedImage';
import {
  BackgroundTheme,
  BrandKitState,
  CaptionCategory,
  CaptionSubTopic,
  CardSettings,
} from '../types/studio';
import { toBanglaNumber } from '../utils/banglaDigits';
import { renderQuoteCard } from '../utils/canvasRenderer';
import { copyTextToClipboard, getCaptionHashtags } from '../utils/hashtags';
import { getCachedVisualSceneEngine, loadVisualSceneEngine } from '../utils/sceneLoader';
import { HashtagChipsPreview } from './HashtagChipsPreview';
import { ScrollReveal } from './ScrollReveal';
import { ThemeSelectorGrid } from './ThemeSelectorGrid';
import { VoiceoverPanel } from './VoiceoverPanel';

interface CardStudioViewProps {
  caption: string;
  attribution: string;
  category?: CaptionCategory | null;
  subTopic?: Exclude<CaptionSubTopic, 'all'> | null;
  customHashtags?: string;
  onHashtagsCopied?: (tagsText: string) => void;
  onChangeCaption: (text: string) => void;
  onChangeAttribution: (text: string) => void;
  brandKit: BrandKitState;
  onUpdateBrandKit: (patch: Partial<BrandKitState>) => void;
  onOpenBrandKit: () => void;
  onSendToReel: () => void;
  onDownloadComplete?: () => void;
  voiceover: VoiceoverController;
}

export function CardStudioView({
  caption,
  attribution,
  category,
  subTopic,
  customHashtags,
  onHashtagsCopied,
  onChangeCaption,
  onChangeAttribution,
  brandKit,
  onUpdateBrandKit,
  onOpenBrandKit,
  onSendToReel,
  onDownloadComplete,
  voiceover,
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

  const [hashtagsCopied, setHashtagsCopied] = useState(false);
  const hashtagTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hashtagTimerRef.current !== null) {
        window.clearTimeout(hashtagTimerRef.current);
      }
    };
  }, []);

  const cardHashtags = useMemo(() => {
    if (!caption.trim()) return [];
    return getCaptionHashtags({
      text: caption,
      attribution,
      category,
      subTopic,
      topic: subTopic ? ALL_SUBTOPIC_LABELS[subTopic] : null,
      customHashtags,
    });
  }, [caption, attribution, category, subTopic, customHashtags]);

  const handleCopyHashtags = async () => {
    if (cardHashtags.length === 0) return;
    const tagsText = cardHashtags.join(' ');
    await copyTextToClipboard(tagsText);
    setHashtagsCopied(true);
    onHashtagsCopied?.(tagsText);
    if (hashtagTimerRef.current !== null) {
      window.clearTimeout(hashtagTimerRef.current);
    }
    hashtagTimerRef.current = window.setTimeout(() => {
      setHashtagsCopied(false);
    }, 2200);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 md:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* কার্ড প্রিভিউ স্টেজ */}
        <div className="lg:col-span-7 lg:order-2 lg:sticky lg:top-6 space-y-4">
          <ScrollReveal delayMs={50}>
            <div className="bg-card border border-line rounded-2xl p-4 md:p-6 surface-card-shadow transition-colors duration-200">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-line">
              <div className="text-xs text-ink-muted flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                <span className="font-semibold text-ink">কার্ড প্রিভিউ</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{aspectSpec.sublabel} পিক্সেল</span>
              </div>
              <button
                type="button"
                onClick={onSendToReel}
                className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-ink-secondary bg-card-alt border border-line rounded-lg hover:bg-inset transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Clapperboard className="w-3.5 h-3.5 shrink-0" />
                রিল ভিডিও বানান
              </button>
            </div>

            <div className="py-4 sm:py-5 flex items-center justify-center bg-inset rounded-xl mt-4 px-2.5 sm:px-4 overflow-hidden">
              <div ref={stageScope} className="flex items-center justify-center max-w-full">
                <canvas
                  ref={previewCanvasRef}
                  className="max-w-full w-auto h-auto max-h-[460px] sm:max-h-[540px] rounded-xl shadow-md border border-line"
                  style={{
                    aspectRatio: `${aspectSpec.width} / ${aspectSpec.height}`,
                  }}
                />
              </div>
            </div>

            {cardHashtags.length > 0 && (
              <HashtagChipsPreview
                hashtags={cardHashtags}
                initialVisible={5}
                label="এই কার্ডের হ্যাশট্যাগ"
                className="mt-4 pt-3 border-t border-line"
              />
            )}

            <div className="mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <p className="text-xs text-ink-muted">
                ঝকঝকে বাংলা টাইপোগ্রাফি ও স্বচ্ছ পিএনজি লোগোসহ হাই-রেজোলিউশন কার্ড ডাউনলোড হবে।
              </p>
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyHashtags}
                  disabled={!caption.trim()}
                  aria-label="প্রাসঙ্গিক হ্যাশট্যাগ কপি করুন"
                  className={`min-h-[46px] px-4 py-2.5 text-sm font-semibold rounded-xl border transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                    hashtagsCopied
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
                      : 'bg-card-alt text-ink-secondary border-line hover:bg-inset'
                  }`}
                >
                  {hashtagsCopied ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" />
                      <span>হ্যাশট্যাগ কপি হয়েছে</span>
                    </>
                  ) : (
                    <>
                      <Hash className="w-4 h-4 shrink-0" />
                      <span>হ্যাশট্যাগ কপি</span>
                    </>
                  )}
                </button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={handleDownloadPng}
                  className="min-h-[46px] px-6 py-2.5 text-sm font-semibold text-white bg-brand rounded-xl hover:bg-brand-hover transition-colors flex items-center justify-center gap-2 shrink-0 whitespace-nowrap cursor-pointer"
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
          </div>
          </ScrollReveal>
        </div>

        {/* কন্ট্রোল কলাম */}
        <div className="lg:col-span-5 lg:order-1 space-y-5">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              কার্ড মেকার
            </h1>
            <p className="text-sm text-ink-secondary">
              কার্ডের অনুপাত, দৃশ্যপট বা রঙের ব্যাকগ্রাউন্ড, বাংলা ফন্ট ও আপনার কাস্টম লোগো সাজিয়ে নিন।
            </p>
          </div>

          {/* ক্যাপশন লেখা */}
          <ScrollReveal>
            <section className="bg-card border border-line rounded-2xl p-4 sm:p-5 space-y-3.5 surface-card-shadow transition-colors duration-200">
              <h2 className="text-sm font-semibold text-ink">কার্ডের লেখা</h2>
              <textarea
                rows={3}
                value={caption}
                onChange={(e) => onChangeCaption(e.target.value)}
                placeholder="এখানে বাংলা ক্যাপশন লিখুন..."
                className="w-full p-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted bg-inset border border-line rounded-xl focus:outline-none focus:bg-card focus:border-brand resize-y"
              />
              <input
                type="text"
                value={attribution}
                onChange={(e) => onChangeAttribution(e.target.value)}
                placeholder="ঐচ্ছিক ছোট শিরোনাম বা সূত্র"
                className="w-full h-10 px-3 text-sm text-ink placeholder:text-ink-muted bg-inset border border-line rounded-xl focus:outline-none focus:bg-card focus:border-brand"
              />
            </section>
          </ScrollReveal>

          {/* বাংলা ভয়েসওভার (AI TTS) */}
          <ScrollReveal delayMs={50}>
            <VoiceoverPanel mode="card" caption={caption} voiceover={voiceover} />
          </ScrollReveal>

          {/* অনুপাত নির্বাচন */}
          <ScrollReveal delayMs={50}>
            <section className="bg-card border border-line rounded-2xl p-4 sm:p-5 space-y-3 surface-card-shadow transition-colors duration-200">
              <h2 className="text-sm font-semibold text-ink">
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
                          ? 'bg-brand text-white border-brand'
                          : 'bg-card-alt text-ink border-line hover:border-line-strong'
                      }`}
                    >
                      <div className="text-[11px] sm:text-xs font-semibold leading-tight">
                        {ratio.label}
                      </div>
                      <div
                        className={`text-[10px] sm:text-[11px] tabular-nums mt-0.5 leading-tight ${
                          active ? 'text-teal-100' : 'text-ink-muted'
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
            <section className="bg-card border border-line rounded-2xl p-4 sm:p-5 space-y-4 surface-card-shadow transition-colors duration-200">
            <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Type className="w-4 h-4 text-ink-muted" />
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
                        ? 'bg-brand text-white border-brand'
                        : 'bg-card-alt text-ink-secondary border-line hover:border-line-strong'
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
                  <span className="font-medium text-ink-secondary">ফন্টের আকার</span>
                  <span className="tabular-nums text-ink-muted">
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
                  className="w-full accent-brand cursor-pointer"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-ink-secondary mb-1.5">
                  সাজানো
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, textAlign: 'center' }))}
                    className={`min-h-[38px] rounded-lg border flex items-center justify-center gap-1.5 text-xs font-medium transition-colors ${
                      settings.textAlign === 'center'
                        ? 'bg-brand text-white border-brand'
                        : 'bg-card-alt text-ink-secondary border-line'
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
                        ? 'bg-brand text-white border-brand'
                        : 'bg-card-alt text-ink-secondary border-line'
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
                    ? 'bg-brand-soft text-brand-text border-brand-border'
                    : 'bg-card-alt text-ink-secondary border-line'
                }`}
              >
                উদ্ধৃতি চিহ্ন
              </button>
              <button
                type="button"
                onClick={() => setSettings((s) => ({ ...s, showDivider: !s.showDivider }))}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  settings.showDivider
                    ? 'bg-brand-soft text-brand-text border-brand-border'
                    : 'bg-card-alt text-ink-secondary border-line'
                }`}
              >
                বিভাজক রেখা
              </button>
            </div>
          </section>
          </ScrollReveal>

          {/* কাস্টম নাম ও লোগো */}
          <ScrollReveal delayMs={50}>
            <section className="bg-card border border-line rounded-2xl p-4 sm:p-5 space-y-3 surface-card-shadow transition-colors duration-200">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Stamp className="w-4 h-4 text-ink-muted" />
                কাস্টম নাম ও লোগো
              </h2>
              <button
                type="button"
                onClick={onOpenBrandKit}
                className="text-xs font-semibold text-brand-text hover:underline transition-colors whitespace-nowrap"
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
                    ? 'bg-brand-soft text-brand-text border-brand-border'
                    : 'bg-card-alt text-ink-secondary border-line'
                }`}
              >
                {brandKit.showHandle ? 'নাম: চালু' : 'নাম: বন্ধ'}
              </button>

              <button
                type="button"
                onClick={() => onUpdateBrandKit({ showLogo: !brandKit.showLogo })}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  brandKit.showLogo && brandKit.logoDataUrl
                    ? 'bg-brand-soft text-brand-text border-brand-border'
                    : 'bg-card-alt text-ink-secondary border-line'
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
