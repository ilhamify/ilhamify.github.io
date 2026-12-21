import { Calendar, Sparkles, X } from 'lucide-react';
import { motion } from 'motion/react';
import { toBanglaNumber } from '../utils/banglaDigits';
import {
  BanglaDateInfo,
  DayOccasion,
  HijriDateInfo,
  HijriOffset,
} from '../utils/calendarDates';

interface DateOccasionBannerProps {
  banglaDate: BanglaDateInfo;
  hijriDate: HijriDateInfo;
  hijriOffset: HijriOffset;
  onChangeHijriOffset: (offset: HijriOffset) => void;
  occasion: DayOccasion;
  onViewOccasionCaptions: (occasion: DayOccasion) => void;
  onDismiss: () => void;
}

const OFFSET_OPTIONS: { value: HijriOffset; label: string }[] = [
  { value: -1, label: '-১' },
  { value: 0, label: '০' },
  { value: 1, label: '+১' },
];

export function DateOccasionBanner({
  banglaDate,
  hijriDate,
  hijriOffset,
  onChangeHijriOffset,
  occasion,
  onViewOccasionCaptions,
  onDismiss,
}: DateOccasionBannerProps) {
  const containerToneClass = !occasion.isSpecial
    ? 'bg-card border-line surface-card-shadow'
    : occasion.tone === 'amber'
    ? 'bg-[#FBF3E2] dark:bg-[#1C1A13] border-[#E4CFA3] dark:border-amber-800/60 surface-card-shadow'
    : 'bg-brand-soft/90 dark:bg-[#142727] border-brand-border dark:border-teal-800/65 surface-card-shadow';

  const kickerColorClass = !occasion.isSpecial
    ? 'text-brand-text'
    : occasion.tone === 'amber'
    ? 'text-amber-800 dark:text-amber-300'
    : 'text-brand-text';

  return (
    <section
      aria-label="বাংলা ও হিজরি তারিখ এবং আজকের বিশেষ উপলক্ষ"
      className="max-w-6xl mx-auto px-4 sm:px-6 pt-3 md:pt-4"
    >
      <div
        className={`relative border rounded-2xl px-3.5 py-2.5 md:px-4 md:py-3 transition-colors duration-200 ${containerToneClass}`}
      >
        {/* উপরের সারি: তারিখ তথ্য, চাঁদ দেখা নোট, অফসেট কন্ট্রোল ও বন্ধ করার বাটন */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pr-8 md:pr-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-secondary min-w-0">
            <Calendar
              className="w-3.5 h-3.5 text-brand-text shrink-0"
              aria-hidden="true"
            />
            <span className="font-medium tabular-nums text-ink">
              {banglaDate.weekdayName}, {banglaDate.formatted}
            </span>
            <span aria-hidden="true" className="text-ink-muted">
              ·
            </span>
            <span className="font-medium tabular-nums text-brand-text">
              {hijriDate.formatted}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:gap-3">
            <span className="text-[11px] text-ink-muted leading-snug">
              চাঁদ দেখা সাপেক্ষে ১ দিন কমবেশি হতে পারে
            </span>

            <div
              role="group"
              aria-label="হিজরি তারিখ সমন্বয়"
              className="inline-flex items-center gap-0.5 p-0.5 bg-inset border border-line rounded-lg"
            >
              {OFFSET_OPTIONS.map((opt) => {
                const active = hijriOffset === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeHijriOffset(opt.value)}
                    aria-pressed={active}
                    aria-label={`হিজরি তারিখ ${opt.label} দিন সমন্বয়`}
                    title={`হিজরি তারিখ ${toBanglaNumber(opt.label)} দিন`}
                    className={`min-w-[28px] h-7 px-1.5 text-[11px] font-medium rounded-md transition-colors tabular-nums cursor-pointer ${
                      active
                        ? 'bg-brand text-white'
                        : 'text-ink-secondary hover:bg-card'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="তারিখ ব্যানার সাময়িকভাবে লুকান"
              title="সাময়িকভাবে লুকান"
              className="hidden md:inline-flex w-7 h-7 items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-inset transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* মোবাইল ক্লোজ বাটন (শীর্ষ ডান কোণায় সহজ টাচ টার্গেট) */}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="তারিখ ব্যানার সাময়িকভাবে লুকান"
          title="সাময়িকভাবে লুকান"
          className="md:hidden absolute top-2 right-2 w-8 h-8 flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-inset transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* নিচের সারি: উপলক্ষ বার্তা ও ক্যাপশন সাজেশন বাটন */}
        <div className="mt-2 pt-2 border-t border-line/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {occasion.isSpecial && (
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${kickerColorClass}`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{occasion.badgeLabel}</span>
                  <span aria-hidden="true" className="text-ink-muted">
                    ·
                  </span>
                </span>
              )}
              <p className="text-xs sm:text-[13px] font-semibold text-ink leading-snug">
                {occasion.title}
              </p>
            </div>
            <p className="text-[11px] sm:text-xs text-ink-secondary leading-relaxed">
              {occasion.subtitle}
            </p>
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => onViewOccasionCaptions(occasion)}
            className="self-start sm:self-center min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-white bg-brand hover:bg-brand-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {occasion.buttonLabel}
          </motion.button>
        </div>
      </div>
    </section>
  );
}
