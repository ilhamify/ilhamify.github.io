import { motion } from 'motion/react';
import {
  KeyRound,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { VoiceoverController } from '../hooks/useBanglaVoiceover';
import { ReelDuration } from '../types/studio';
import { toBanglaNumber } from '../utils/banglaDigits';

interface VoiceoverPanelProps {
  mode: 'reel' | 'card';
  caption: string;
  voiceover: VoiceoverController;
  reelDuration?: ReelDuration;
  onChangeReelDuration?: (duration: ReelDuration) => void;
  onAudioElementChange?: (el: HTMLAudioElement | null) => void;
}

function formatAudioTime(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${toBanglaNumber(String(mins).padStart(2, '0'))}:${toBanglaNumber(
    String(secs).padStart(2, '0')
  )}`;
}

export function VoiceoverPanel({
  mode,
  caption,
  voiceover,
  reelDuration,
  onChangeReelDuration,
  onAudioElementChange,
}: VoiceoverPanelProps) {
  const audioElementRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [elementDuration, setElementDuration] = useState<number>(0);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  useEffect(() => {
    onAudioElementChange?.(audioElementRef.current);
    return () => {
      onAudioElementChange?.(null);
    };
  }, [onAudioElementChange, voiceover.audioUrl]);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setElementDuration(0);
    setPlaybackError(null);
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
    }
  }, [voiceover.audioUrl]);

  const effectiveDuration =
    elementDuration > 0 ? elementDuration : voiceover.audioDuration;
  const isStale = voiceover.isStaleForCaption(caption);
  const isGenerating = voiceover.status === 'generating';
  const showDurationHint =
    mode === 'reel' &&
    typeof reelDuration === 'number' &&
    effectiveDuration > reelDuration + 0.5 &&
    reelDuration < 15 &&
    Boolean(onChangeReelDuration);

  const handleGenerateClick = () => {
    if (!voiceover.hasApiKey) {
      voiceover.openApiModal(true);
      return;
    }
    void voiceover.generateVoiceover(caption);
  };

  const handleTogglePlay = async () => {
    const el = audioElementRef.current;
    if (!el) return;
    setPlaybackError(null);

    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      try {
        await el.play();
        setIsPlaying(true);
      } catch {
        setPlaybackError('ভয়েসওভারটি ব্রাউজারে চালানো সম্ভব হচ্ছে না।');
        setIsPlaying(false);
      }
    }
  };

  return (
    <section className="bg-card border border-line rounded-2xl p-4 sm:p-5 space-y-3.5 surface-card-shadow transition-colors duration-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-brand-text shrink-0" />
          বাংলা ভয়েসওভার
        </h2>
      </div>

      {isGenerating ? (
        <div className="p-3.5 rounded-xl bg-brand-soft border border-brand-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Loader2 className="w-4 h-4 text-brand-text animate-spin shrink-0" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-ink">
                ভয়েসওভার তৈরি হচ্ছে...
              </p>
              <p className="text-[11px] text-ink-secondary truncate">
                প্রমিত বাংলায় ভয়েস জেনারেট করা হচ্ছে
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={voiceover.cancelGeneration}
            className="min-h-[34px] px-2.5 py-1 text-xs font-medium text-rose-700 dark:text-rose-300 bg-card border border-rose-200 dark:border-rose-800/70 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            বাতিল
          </button>
        </div>
      ) : voiceover.audioUrl ? (
        <div className="p-3.5 bg-brand-soft border border-brand-border rounded-xl space-y-3">
          <audio
            ref={audioElementRef}
            src={voiceover.audioUrl}
            preload="metadata"
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration;
              if (Number.isFinite(dur) && dur > 0) {
                setElementDuration(dur);
              }
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onEnded={() => {
              setIsPlaying(false);
              setCurrentTime(0);
            }}
            onPause={() => setIsPlaying(false)}
            onPlay={() => setIsPlaying(true)}
            onError={() => {
              setIsPlaying(false);
              setPlaybackError('ভয়েসওভার ফাইলটি চালানো যায়নি। আবার তৈরি করুন।');
            }}
            className="hidden"
          />

          <div className="flex items-center gap-3 min-w-0">
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'ভয়েসওভার থামান' : 'ভয়েসওভার শুনুন'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-brand text-white hover:bg-brand-hover transition-colors shrink-0 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
            </motion.button>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-semibold text-ink truncate">
                  বাংলা ভয়েসওভার
                </p>
                <span className="text-[11px] font-medium text-brand-text shrink-0">
                  প্রস্তুত
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="range"
                  aria-label="ভয়েসওভার টাইমলাইন"
                  min={0}
                  max={effectiveDuration > 0 ? effectiveDuration : 1}
                  step={0.05}
                  value={Math.min(
                    currentTime,
                    effectiveDuration > 0 ? effectiveDuration : 1
                  )}
                  onChange={(e) => {
                    const nextTime = parseFloat(e.target.value);
                    setCurrentTime(nextTime);
                    if (audioElementRef.current) {
                      audioElementRef.current.currentTime = nextTime;
                    }
                  }}
                  className="flex-1 min-w-0 accent-brand cursor-pointer"
                />
                <span className="text-[11px] tabular-nums text-ink-secondary shrink-0">
                  {formatAudioTime(currentTime)} /{' '}
                  {formatAudioTime(effectiveDuration)}
                </span>
              </div>
            </div>
          </div>

          {isStale && (
            <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-[11px] font-medium text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2">
              <span>ক্যাপশনের লেখা বদলেছে — নতুন ভয়েস জেনারেট করতে পারেন।</span>
            </div>
          )}

          {showDurationHint && (
            <div className="px-2.5 py-1.5 rounded-lg bg-card border border-line text-[11px] text-ink-secondary flex flex-wrap items-center justify-between gap-2">
              <span>
                ভয়েসওভার {toBanglaNumber(Math.ceil(effectiveDuration))} সেকেন্ড — পুরো কথা রাখতে রিলের সময় বাড়ান।
              </span>
              <button
                type="button"
                onClick={() => onChangeReelDuration?.(15)}
                className="px-2 py-0.5 rounded-md bg-brand text-white text-[11px] font-semibold hover:bg-brand-hover transition-colors cursor-pointer"
              >
                ১৫ সেকেন্ড করুন
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-brand-border/70">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleGenerateClick}
                disabled={!caption.trim()}
                className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-white bg-brand rounded-lg hover:bg-brand-hover disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                ভয়েস জেনারেট
              </button>

              {voiceover.hasApiKey ? (
                <button
                  type="button"
                  onClick={() => voiceover.openApiModal(false)}
                  title="API কি পরিবর্তন বা মুছে ফেলুন"
                  className="min-h-[36px] px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  API কি কানেক্ট আছে
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => voiceover.openApiModal(false)}
                  className="min-h-[36px] px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold bg-card text-ink-secondary border-line hover:border-line-strong inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  API কি সেট করুন
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => voiceover.clearVoiceover(caption)}
              aria-label="ভয়েসওভার মুছুন"
              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 bg-card border border-rose-200 dark:border-rose-800/70 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              মুছুন
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="p-3.5 border border-dashed border-brand-border rounded-xl bg-brand-soft flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleGenerateClick}
                disabled={!caption.trim()}
                className="min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-brand hover:bg-brand-hover disabled:opacity-50 rounded-xl inline-flex items-center gap-2 shrink-0 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                ভয়েস জেনারেট
              </motion.button>

              {voiceover.hasApiKey && (
                <button
                  type="button"
                  onClick={() => voiceover.openApiModal(false)}
                  title="API কি পরিবর্তন বা মুছে ফেলুন"
                  className="min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  API কি কানেক্ট আছে
                </button>
              )}
            </div>

            {!voiceover.hasApiKey && (
              <button
                type="button"
                onClick={() => voiceover.openApiModal(false)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-line bg-card text-xs font-medium text-ink-secondary hover:border-line-strong inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                API কি যুক্ত করুন
              </button>
            )}
          </div>

          <p className="text-[11px] text-ink-muted">
            {mode === 'reel'
              ? voiceover.hasApiKey
                ? 'ভিডিও ডাউনলোডের আগে ভয়েস জেনারেট না করা থাকলে ডাউনলোডের সময় স্বয়ংক্রিয়ভাবে তৈরি হয়ে যুক্ত হবে।'
                : 'ভয়েস জেনারেটে চাপ দিয়ে নিজের Gemini API কি যুক্ত করে বাংলা ভয়েসওভার তৈরি করুন।'
              : 'কার্ডের লেখার বাংলা ভয়েসওভার প্রিভিউ শুনুন; রিল মেকারে গেলে অডিওটি অটো যুক্ত থাকবে।'}
          </p>
        </div>
      )}

      {(voiceover.error || playbackError) && (
        <div
          role="alert"
          className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 rounded-xl px-3 py-2 flex items-center justify-between gap-2"
        >
          <span>{playbackError || voiceover.error}</span>
          {voiceover.error && !voiceover.hasApiKey && (
            <button
              type="button"
              onClick={() => voiceover.openApiModal(true)}
              className="text-xs font-semibold underline shrink-0 cursor-pointer"
            >
              API সেট করুন
            </button>
          )}
        </div>
      )}
    </section>
  );
}
