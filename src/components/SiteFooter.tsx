import { Eye } from 'lucide-react';
import { CAPTIONS_LIBRARY } from '../data/captions';
import { useVisitorCount } from '../hooks/useVisitorCount';
import { toBanglaNumber } from '../utils/banglaDigits';
import { ScrollReveal } from './ScrollReveal';

const ROUNDED_CAPTION_COUNT =
  CAPTIONS_LIBRARY.length >= 50
    ? Math.floor(CAPTIONS_LIBRARY.length / 50) * 50
    : CAPTIONS_LIBRARY.length;
const FOOTER_CAPTION_COUNT_LABEL = `${toBanglaNumber(ROUNDED_CAPTION_COUNT)}+`;

const CREATOR_NAME = 'Motasim Billah Tamim';
const CREATOR_FACEBOOK_URL = 'https://www.facebook.com/pixelmbt';
const ILHAMIFY_FACEBOOK_PAGE_URL = 'https://www.facebook.com/Ilhamify.com.bd';

export function SiteFooter() {
  const { count, status } = useVisitorCount();

  return (
    <footer className="relative z-10 border-t border-line bg-card pb-[calc(6rem+env(safe-area-inset-bottom,0px))] md:pb-6 md:pr-32 lg:pr-6 pt-4 md:pt-5 transition-colors duration-200">
      <ScrollReveal>
        <div className="max-w-7xl mx-auto px-4 md:px-6 space-y-3">
        {/* উপরের লাইন: ব্র্যান্ড ও লাইভ ভিজিটর কাউন্টার */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-ink-muted">
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="Ilhamify ইলহামিফাই"
              className="h-5 md:h-6 w-auto object-contain transition-[filter] duration-200 dark:brightness-[1.85] dark:saturate-[0.7]"
            />
            <span className="font-semibold text-ink">
              Ilhamify ইলহামিফাই
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-line-strong">
              ·
            </span>
            <span className="hidden sm:inline">
              {FOOTER_CAPTION_COUNT_LABEL} বাংলা ক্যাপশন · কোট কার্ড · ৯:১৬ রিল ভিডিও
            </span>
          </div>

          <div
            aria-live="polite"
            className="inline-flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 rounded-lg bg-brand-soft border border-brand-border text-xs text-brand-text"
          >
            <span className="relative flex h-2 w-2 shrink-0">
              {status === 'loading' ? (
                <span className="h-2 w-2 rounded-full bg-teal-400 animate-pulse" />
              ) : status === 'ready' ? (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-600 dark:bg-teal-300 opacity-60" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-700 dark:bg-teal-400" />
                </>
              ) : (
                <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-500" />
              )}
            </span>
            <Eye className="w-3.5 h-3.5 text-brand-text shrink-0" />
            {status === 'loading' ? (
              <span className="text-ink-secondary">ভিজিটর গণনা হচ্ছে...</span>
            ) : status === 'ready' && count !== null ? (
              <span className="font-medium tabular-nums">
                মোট ভিজিটর:{' '}
                <strong className="font-semibold text-ink">
                  {toBanglaNumber(count)}
                </strong>{' '}
                জন
              </span>
            ) : (
              <span className="text-ink-secondary">
                ভিজিটর তথ্য এই মুহূর্তে অনুপলব্ধ
              </span>
            )}
          </div>
        </div>

        {/* নিচের ক্রেডিট ও ফেসবুক বাটনসমূহ */}
        <div className="pt-2.5 border-t border-line flex flex-wrap items-center justify-between gap-2.5 text-xs text-ink-muted">
          <p className="leading-snug">
            নির্মাতা:{' '}
            <span className="font-semibold text-ink">
              {CREATOR_NAME}
            </span>
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={ILHAMIFY_FACEBOOK_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Ilhamify-এর অফিশিয়াল ফেসবুক পেজ দেখুন"
              className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-medium transition-colors whitespace-nowrap shadow-2xs"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-3.5 h-3.5 shrink-0"
              >
                <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.5v3h2.8v8h3.2z" />
              </svg>
              <span>Ilhamify ফেসবুক পেজ</span>
            </a>

            <a
              href={CREATOR_FACEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Motasim Billah Tamim-এর ফেসবুক প্রোফাইল দেখুন"
              className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-lg bg-brand-soft hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-brand-border text-brand-text text-xs font-medium transition-colors whitespace-nowrap"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-3.5 h-3.5 shrink-0"
              >
                <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.5v3h2.8v8h3.2z" />
              </svg>
              <span>নির্মাতার ফেসবুক</span>
            </a>
          </div>
        </div>
      </div>
      </ScrollReveal>
    </footer>
  );
}
