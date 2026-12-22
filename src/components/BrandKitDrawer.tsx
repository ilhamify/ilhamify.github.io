import { Trash2, Upload, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import React, { useEffect, useRef, useState } from 'react';
import {
  OWNER_EXCLUDE_STORAGE_KEY,
  readOwnerExcludedFlag,
  writeOwnerExcludedFlag,
} from '../hooks/useVisitorCount';
import { BrandKitState, WatermarkPosition } from '../types/studio';
import { toBanglaNumber } from '../utils/banglaDigits';

interface BrandKitDrawerProps {
  open: boolean;
  onClose: () => void;
  brandKit: BrandKitState;
  onUpdate: (patch: Partial<BrandKitState>) => void;
  onReset: () => void;
}

const POSITION_OPTIONS: { id: WatermarkPosition; label: string }[] = [
  { id: 'top-left', label: 'উপরে বামে' },
  { id: 'top-center', label: 'উপরে মাঝে' },
  { id: 'top-right', label: 'উপরে ডানে' },
  { id: 'bottom-left', label: 'নিচে বামে' },
  { id: 'bottom-center', label: 'নিচে মাঝে' },
  { id: 'bottom-right', label: 'নিচে ডানে' },
];

export function BrandKitDrawer({
  open,
  onClose,
  brandKit,
  onUpdate,
  onReset,
}: BrandKitDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [ownerExcluded, setOwnerExcluded] = useState<boolean>(() =>
    readOwnerExcludedFlag()
  );

  useEffect(() => {
    if (!open) return;
    setOwnerExcluded(readOwnerExcludedFlag());

    const handleStorage = (e: StorageEvent) => {
      if (e.key === OWNER_EXCLUDE_STORAGE_KEY) {
        setOwnerExcluded(e.newValue === '1');
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [open]);

  const handleToggleOwnerExclude = () => {
    const next = !ownerExcluded;
    writeOwnerExcludedFlag(next);
    setOwnerExcluded(next);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('অনুগ্রহ করে সঠিক পিএনজি, ওয়েবপি বা এসভিজি ছবি নির্বাচন করুন।');
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setUploadError('লোগো ফাইলটি অনেক বড়। ৪ মেগাবাইটের কম আকারের ছবি দিন।');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdate({ logoDataUrl: reader.result, showLogo: true });
      }
    };
    reader.onerror = () => {
      setUploadError('নির্বাচিত ছবিটি পড়া সম্ভব হয়নি।');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[60] flex items-end md:items-center justify-end bg-slate-950/45 dark:bg-black/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="brand-kit-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, x: 24, y: 16 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 24, y: 16 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full md:w-[440px] max-h-[90vh] md:h-full md:max-h-none bg-card rounded-t-3xl md:rounded-none border-t md:border-l border-line flex flex-col overflow-hidden"
          >
        {/* মোবাইল ড্র্যাগ হ্যান্ডেল */}
        <div className="md:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 bg-line-strong rounded-full" />
        </div>

        {/* ড্রয়ার হেডার */}
        <div className="px-4 sm:px-6 py-4 border-b border-line flex items-center justify-between gap-3">
          <div>
            <h2
              id="brand-kit-title"
              className="text-lg font-semibold text-ink"
            >
              কাস্টম নাম ও লোগো ওয়াটারমার্ক
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              কার্ড মেকার ও রিল মেকারে স্বয়ংক্রিয়ভাবে যুক্ত হবে
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="সেটিংস বন্ধ করুন"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-inset transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* স্ক্রলযোগ্য কন্টেন্ট */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-7">
          {/* কাস্টম নাম / হ্যান্ডেল */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  কাস্টম নাম বা হ্যান্ডেল
                </h3>
                <p className="text-xs text-ink-muted">
                  কার্ড ও রিলে পরিচ্ছন্নভাবে দেখাবে
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={brandKit.showHandle}
                aria-label="কাস্টম নাম চালু বা বন্ধ করুন"
                onClick={() => onUpdate({ showHandle: !brandKit.showHandle })}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                  brandKit.showHandle ? 'bg-brand' : 'bg-line-strong'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                    brandKit.showHandle ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div>
              <label
                htmlFor="brand-handle-input"
                className="block text-xs font-medium text-ink-secondary mb-1.5"
              >
                প্রদর্শনের নাম
              </label>
              <input
                id="brand-handle-input"
                type="text"
                value={brandKit.handleText}
                onChange={(e) => onUpdate({ handleText: e.target.value })}
                placeholder="@Ilhamify অথবা পেজের নাম"
                maxLength={48}
                className="w-full h-11 px-3.5 text-sm text-ink bg-inset border border-line rounded-lg focus:outline-none focus:bg-card focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                অবস্থান
              </label>
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {POSITION_OPTIONS.map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => onUpdate({ handlePosition: pos.id })}
                    className={`min-h-[40px] px-1.5 sm:px-2.5 py-2 text-[11px] sm:text-xs font-medium rounded-lg border transition-colors leading-tight ${
                      brandKit.handlePosition === pos.id
                        ? 'bg-brand text-white border-brand'
                        : 'bg-card-alt text-ink-secondary border-line hover:border-line-strong'
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-ink-secondary">লেখার স্বচ্ছতা</span>
                <span className="tabular-nums text-ink-muted">
                  {toBanglaNumber(Math.round(brandKit.handleOpacity * 100))}%
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={brandKit.handleOpacity}
                onChange={(e) => onUpdate({ handleOpacity: parseFloat(e.target.value) })}
                className="w-full accent-brand cursor-pointer"
              />
            </div>
          </section>

          <hr className="border-line" />

          {/* পিএনজি লোগো ওয়াটারমার্ক */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  পিএনজি লোগো ওয়াটারমার্ক
                </h3>
                <p className="text-xs text-ink-muted">
                  স্বচ্ছ ব্যাকগ্রাউন্ডযুক্ত পিএনজি সমর্থিত
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={brandKit.showLogo}
                aria-label="লোগো চালু বা বন্ধ করুন"
                onClick={() => onUpdate({ showLogo: !brandKit.showLogo })}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                  brandKit.showLogo ? 'bg-brand' : 'bg-line-strong'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                    brandKit.showLogo ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/webp,image/svg+xml,image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {brandKit.logoDataUrl ? (
              <div className="p-3.5 sm:p-4 border border-line rounded-xl bg-card-alt flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-14 h-14 rounded-lg border border-line flex items-center justify-center p-1.5 shrink-0"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
                      backgroundSize: '12px 12px',
                      backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <img
                      src={brandKit.logoDataUrl}
                      alt="আপলোড করা লোগোর প্রিভিউ"
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">
                      লোগো প্রস্তুত
                    </p>
                    <p className="text-xs text-ink-muted">স্বচ্ছ পিএনজি সমর্থিত</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-2 min-h-[40px] text-xs font-medium text-ink-secondary bg-card border border-line rounded-lg hover:bg-inset transition-colors"
                  >
                    পরিবর্তন
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdate({ logoDataUrl: null })}
                    aria-label="লোগো মুছুন"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center text-rose-600 dark:text-rose-400 bg-card border border-line rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-6 px-4 border border-dashed border-line-strong rounded-xl bg-inset/75 hover:bg-brand-soft hover:border-brand transition-colors flex flex-col items-center justify-center gap-2 text-center"
              >
                <Upload className="w-5 h-5 text-brand-text" />
                <span className="text-sm font-medium text-ink">
                  পিএনজি লোগো আপলোড করুন
                </span>
                <span className="text-xs text-ink-muted">
                  স্বচ্ছ ব্যাকগ্রাউন্ডযুক্ত পিএনজি ভালো দেখায় · সর্বোচ্চ ৪ মেগাবাইট
                </span>
              </button>
            )}

            {uploadError && (
              <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{uploadError}</p>
            )}

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                লোগোর অবস্থান
              </label>
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {POSITION_OPTIONS.map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => onUpdate({ logoPosition: pos.id })}
                    className={`min-h-[40px] px-1.5 sm:px-2.5 py-2 text-[11px] sm:text-xs font-medium rounded-lg border transition-colors leading-tight ${
                      brandKit.logoPosition === pos.id
                        ? 'bg-brand text-white border-brand'
                        : 'bg-card-alt text-ink-secondary border-line hover:border-line-strong'
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-ink-secondary">লোগোর আকার</span>
                  <span className="tabular-nums text-ink-muted">
                    {toBanglaNumber(brandKit.logoSize)} পিক্সেল
                  </span>
                </div>
                <input
                  type="range"
                  min={44}
                  max={180}
                  step={4}
                  value={brandKit.logoSize}
                  onChange={(e) => onUpdate({ logoSize: parseInt(e.target.value, 10) })}
                  className="w-full accent-brand cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-ink-secondary">স্বচ্ছতা</span>
                  <span className="tabular-nums text-ink-muted">
                    {toBanglaNumber(Math.round(brandKit.logoOpacity * 100))}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={brandKit.logoOpacity}
                  onChange={(e) => onUpdate({ logoOpacity: parseFloat(e.target.value) })}
                  className="w-full accent-brand cursor-pointer"
                />
              </div>
            </div>
          </section>

          <hr className="border-line" />

          {/* নিজের ডিভাইস ভিজিটর/পেজ ভিউ কাউন্টার থেকে বাদ রাখার সেটিংস */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  নিজের ডিভাইস কাউন্টার থেকে বাদ দিন
                </h3>
                <p className="text-xs text-ink-muted leading-relaxed mt-0.5">
                  চালু থাকলে (অথবা URL-এ <span className="font-medium text-brand-text">#owner</span> ব্যবহার করলে) এই ব্রাউজারে পেজ ভিউ যোগ হবে না
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={ownerExcluded}
                aria-label="নিজের ডিভাইস পেজ ভিউ কাউন্টার থেকে বাদ দিন"
                onClick={handleToggleOwnerExclude}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  ownerExcluded ? 'bg-brand' : 'bg-line-strong'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                    ownerExcluded ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </section>
        </div>

        {/* ফুটার অ্যাকশন */}
        <div className="px-4 sm:px-6 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] border-t border-line bg-inset/80 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onReset}
            className="px-3.5 py-2 min-h-[44px] text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
          >
            পূর্বের অবস্থায় ফিরুন
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-brand rounded-lg hover:bg-brand-hover transition-colors"
          >
            সম্পন্ন
          </button>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
