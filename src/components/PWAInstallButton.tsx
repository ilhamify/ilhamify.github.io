import { Download, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { PWAInstallGuideContent } from './PWAInstallGuideContent';

interface PWAInstallButtonProps {
  compact?: boolean;
  responsiveLabel?: boolean;
  onDarkHeader?: boolean;
}

export function PWAInstallButton({
  compact = false,
  responsiveLabel = false,
  onDarkHeader = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isChrome, browserKind, install } = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  // অ্যাপ ইতিমধ্যে standalone মোডে বা WebView-তে চললে ইনস্টল বাটন দেখাবেন না
  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const result = await install();
      if (result === 'unavailable') {
        setShowInstallGuide(true);
      }
      return;
    }
    setShowInstallGuide(true);
  };

  const buttonClassName = onDarkHeader
    ? compact
      ? 'px-2.5 py-2 min-h-[38px] min-[390px]:min-h-[40px] text-xs font-medium text-header-ink bg-white/12 hover:bg-white/20 border border-white/20 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70'
      : 'min-h-[38px] px-2.5 lg:px-3.5 py-2 text-xs lg:text-sm font-medium text-header-ink bg-white/12 hover:bg-white/20 border border-white/20 rounded-lg transition-colors flex items-center gap-1.5 lg:gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70'
    : compact
      ? 'px-2 min-[390px]:px-2.5 py-2 min-h-[38px] min-[390px]:min-h-[40px] text-[11px] min-[390px]:text-xs font-semibold text-brand-text bg-card border border-brand-border rounded-lg hover:bg-brand-soft transition-colors flex items-center gap-1 min-[390px]:gap-1.5 whitespace-nowrap shrink-0'
      : 'min-h-[38px] px-2.5 lg:px-3.5 py-2 text-xs lg:text-sm font-medium text-brand-text bg-brand-soft border border-brand-border rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-colors flex items-center gap-1.5 lg:gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

  return (
    <>
      <motion.button
        whileTap={{ scale: 0.96 }}
        type="button"
        onClick={handleInstallClick}
        className={buttonClassName}
        aria-label="অ্যাপ ইনস্টল করুন"
      >
        <Download className="w-4 h-4 shrink-0" />
        {compact ? (
          <span className="hidden min-[360px]:inline">ইনস্টল</span>
        ) : responsiveLabel ? (
          <>
            <span className="lg:hidden">ইনস্টল</span>
            <span className="hidden lg:inline">অ্যাপ ইনস্টল করুন</span>
          </>
        ) : (
          <span>অ্যাপ ইনস্টল করুন</span>
        )}
      </motion.button>

      <AnimatePresence>
        {showInstallGuide && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-950/55 dark:bg-black/70 backdrop-blur-xs p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-guide-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-6 shadow-xl border border-line"
            >
              <div className="sm:hidden flex justify-center mb-3">
                <div className="w-10 h-1.5 rounded-full bg-line-strong" />
              </div>

              <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-line">
                <div className="flex items-center gap-3">
                  <img
                    src={`${import.meta.env.BASE_URL}apple-touch-icon.png`}
                    alt="Ilhamify"
                    className="w-11 h-11 rounded-xl border border-line shrink-0"
                  />
                  <div>
                    <h3
                      id="pwa-install-guide-title"
                      className="text-base font-semibold text-ink"
                    >
                      {isChrome
                        ? 'Chrome-এ Ilhamify অ্যাপ ইনস্টল করুন'
                        : 'Ilhamify অ্যাপ ইনস্টল করুন'}
                    </h3>
                    <p className="text-xs text-ink-muted">
                      Ilhamify ওয়েব অ্যাপ নির্দেশিকা
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInstallGuide(false)}
                  aria-label="বন্ধ করুন"
                  className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-inset"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-4">
                <PWAInstallGuideContent
                  isChrome={isChrome}
                  isIOS={isIOS}
                  browserKind={browserKind}
                />
              </div>

              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="mt-4 w-full min-h-[44px] rounded-xl bg-brand text-sm font-semibold text-white hover:bg-brand-hover transition-colors"
              >
                ঠিক আছে
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
