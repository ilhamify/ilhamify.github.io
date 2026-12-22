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
  const { count, status, isOwnerExcluded } = useVisitorCount();

  return (
    <footer className="relative z-10 mt-4 border-t border-line bg-card pb-5 md:pb-6 md:pr-32 lg:pr-6 pt-4 md:pt-5 overflow-x-hidden transition-colors duration-200">
      <ScrollReveal>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-3.5">
          {/* উপরের লাইন: একক ব্র্যান্ড লোগো মার্ক ও এক-লাইনে সেন্টার্ড পেজ ভিউ পিল */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted min-w-0">
              <img
                src={`${import.meta.env.BASE_URL}logo.png`}
                alt="Ilhamify ইলহামিফাই"
                className="h-6 md:h-7 w-auto object-contain shrink-0 transition-[filter] duration-200 dark:brightness-[1.85] dark:saturate-[0.7]"
              />
              <span className="sr-only">Ilhamify ইলহামিফাই</span>
              <span aria-hidden="true" className="hidden sm:inline text-line-strong">
                ·
              </span>
              <span className="hidden sm:inline leading-snug">
                {FOOTER_CAPTION_COUNT_LABEL} বাংলা ক্যাপশন · কোট কার্ড · ৯:১৬ রিল ভিডিও
              </span>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-1 min-w-0">
              <div
                aria-live="polite"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-soft border border-brand-border text-xs text-brand-text leading-none whitespace-nowrap overflow-hidden shrink-0"
              >
                <span className="relative inline-flex items-center justify-center h-2 w-2 shrink-0">
                  {status === 'loading' ? (
                    <span className="h-2 w-2 rounded-full bg-teal-400 animate-pulse" />
                  ) : status === 'ready' ? (
                    <>
                      <span className="animate-ping absolute inset-0 rounded-full bg-teal-600 dark:bg-teal-300 opacity-55" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-700 dark:bg-teal-400" />
                    </>
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-500" />
                  )}
                </span>
                <Eye className="w-3.5 h-3.5 text-brand-text shrink-0" aria-hidden="true" />
                {status === 'loading' ? (
                  <span className="text-ink-secondary">পেজ ভিউ গণনা হচ্ছে...</span>
                ) : status === 'ready' && count !== null ? (
                  <span className="font-medium tabular-nums inline-flex items-center gap-1">
                    <span>পেজ ভিউ:</span>
                    <strong className="font-semibold text-ink">
                      {toBanglaNumber(count)}
                    </strong>
                  </span>
                ) : (
                  <span className="text-ink-secondary">
                    পেজ ভিউ তথ্য এই মুহূর্তে অনুপলব্ধ
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-ink-muted leading-snug">
                {isOwnerExcluded && (
                  <>
                    <span className="text-brand-text font-medium">
                      শুধু আপনার ডিভাইস বাদ আছে
                    </span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>দৈনিক ব্রাউজার-ডিডুপ কাউন্টার</span>
                <span aria-hidden="true">·</span>
                <a
                  href="https://analytics.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="বিস্তারিত রিয়েল-টাইম ও ইউনিক ভিজিটর বিশ্লেষণের জন্য Google Analytics (GA4)"
                  className="hover:text-brand-text underline decoration-dotted underline-offset-2 transition-colors"
                >
                  GA4 রিপোর্ট
                </a>
              </div>
            </div>
          </div>

          {/* নিচের ক্রেডিট ও সমান ২-কলাম ফেসবুক বাটনসমূহ */}
          <div className="pt-3 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-ink-muted">
            <p className="leading-snug flex flex-wrap items-center gap-1.5">
              <span>নির্মাতা:</span>
              <span className="font-semibold text-ink">{CREATOR_NAME}</span>
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full sm:w-auto">
              <a
                href={ILHAMIFY_FACEBOOK_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ilhamify-এর অফিশিয়াল ফেসবুক পেজ দেখুন"
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-medium transition-colors whitespace-nowrap shadow-2xs"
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
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-brand-soft hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-brand-border text-brand-text text-xs font-medium transition-colors whitespace-nowrap"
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
