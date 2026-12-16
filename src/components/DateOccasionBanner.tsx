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
    ? 'bg-white/95 dark:bg-[#142020]/95 border-slate-200 dark:border-slate-800'
    : occasion.tone === 'amber'
    ? 'bg-amber-50/55 dark:bg-[#1B1811] border-amber-200/90 dark:border-amber-800/60'
    : 'bg-teal-50/65 dark:bg-[#122424] border-teal-200/90 dark:border-teal-800/65';

  const kickerColorClass = !occasion.isSpecial
    ? 'text-teal-800 dark:text-teal-300'
    : occasion.tone === 'amber'
    ? 'text-amber-800 dark:text-amber-300'
    : 'text-teal-800 dark:text-teal-200';

  return (
    <section
      aria-label="বাংলা ও হিজরি তারিখ এবং আজকের বিশেষ উপলক্ষ"
      className="max-w-7xl mx-auto px-4 md:px-6 pt-3 md:pt-4"
    >
      <div
        className={`relative border rounded-2xl px-3.5 py-2.5 md:px-4 md:py-3 transition-colors duration-200 ${containerToneClass}`}
      >
        {/* উপরের সারি: তারিখ তথ্য, চাঁদ দেখা নোট, অফসেট কন্ট্রোল ও বন্ধ করার বাটন */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pr-8 md:pr-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-700 dark:text-slate-200 min-w-0">
            <Calendar
              className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300 shrink-0"
              aria-hidden="true"
            />
            <span className="font-medium tabular-nums">
              {banglaDate.weekdayName}, {banglaDate.formatted}
            </span>
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
              ·
            </span>
            <span className="font-medium tabular-nums text-teal-800 dark:text-teal-200">
              {hijriDate.formatted}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:gap-3">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
              চাঁদ দেখা সাপেক্ষে ১ দিন কমবেশি হতে পারে
            </span>

            <div
              role="group"
              aria-label="হিজরি তারিখ সমন্বয়"
              className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-[#0E1717] border border-slate-200/80 dark:border-slate-700/80 rounded-lg"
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
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-[#192828]'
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
              className="hidden md:inline-flex w-7 h-7 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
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
          className="md:hidden absolute top-2 right-2 w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* নিচের সারি: উপলক্ষ বার্তা ও ক্যাপশন সাজেশন বাটন */}
        <div className="mt-2 pt-2 border-t border-slate-200/75 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {occasion.isSpecial && (
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${kickerColorClass}`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{occasion.badgeLabel}</span>
                  <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
                    ·
                  </span>
                </span>
              )}
              <p className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {occasion.title}
              </p>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {occasion.subtitle}
            </p>
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => onViewOccasionCaptions(occasion)}
            className="self-start sm:self-center min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 dark:hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {occasion.buttonLabel}
          </motion.button>
        </div>
      </div>
    </section>
  );
}
