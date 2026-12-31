import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { GEMINI_TTS_CONFIG } from '../config/ttsConfig';
import { maskGeminiApiKey, validateApiKeyInput } from '../utils/geminiTts';

interface VoiceApiKeyModalProps {
  open: boolean;
  hasApiKey: boolean;
  currentApiKey: string;
  onSave: (key: string) => void | Promise<void>;
  onRemove: () => void;
  onClose: () => void;
}

export function VoiceApiKeyModal({
  open,
  hasApiKey,
  currentApiKey,
  onSave,
  onRemove,
  onClose,
}: VoiceApiKeyModalProps) {
  const [inputKey, setInputKey] = useState<string>(currentApiKey);
  const [showKey, setShowKey] = useState<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [removedFeedback, setRemovedFeedback] = useState<boolean>(false);

  useEffect(() => {
    if (open) {
      setInputKey(currentApiKey);
      setShowKey(false);
      setValidationError(null);
      setRemovedFeedback(false);
    }
  }, [open, currentApiKey]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateApiKeyInput(inputKey);
    if (!check.valid) {
      setValidationError(check.error);
      return;
    }
    setValidationError(null);
    setRemovedFeedback(false);
    await onSave(check.trimmed);
  };

  const handleRemove = () => {
    onRemove();
    setInputKey('');
    setValidationError(null);
    setRemovedFeedback(true);
  };

  return (
    <AnimatePresence
      onExitComplete={() => {
        setShowGuide(false);
        setValidationError(null);
        setRemovedFeedback(false);
      }}
    >
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-950/55 dark:bg-black/70 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="voice-api-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-card rounded-t-3xl sm:rounded-2xl border border-line shadow-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-6 space-y-4"
          >
            {/* মোবাইল ড্র্যাগ হ্যান্ডেল */}
            <div className="sm:hidden flex justify-center -mt-1">
              <div className="w-10 h-1.5 rounded-full bg-line-strong" />
            </div>

            {/* হেডার */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-line">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-brand-soft border border-brand-border flex items-center justify-center shrink-0">
                  <KeyRound className="w-4 h-4 text-brand-text" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="voice-api-modal-title"
                    className="text-base font-bold text-ink leading-snug"
                  >
                    {hasApiKey
                      ? 'API কি পরিবর্তন বা মুছুন'
                      : 'Gemini API-কি সংযুক্ত করুন'}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {hasApiKey
                      ? 'চাইলে নতুন API-কি বসিয়ে পরিবর্তন করুন অথবা মুছে ফেলুন'
                      : 'বাংলা ভয়েসওভার তৈরির জন্য আপনার API-কি দিন'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="বন্ধ করুন"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-card-alt transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {hasApiKey && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  API কি কানেক্ট আছে
                </span>
                <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {maskGeminiApiKey(currentApiKey)}
                </span>
              </div>
            )}

            {removedFeedback && !hasApiKey && (
              <p
                role="status"
                className="text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3 py-2"
              >
                সংরক্ষিত API-কি মুছে ফেলা হয়েছে।
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="gemini-api-key-input"
                  className="block text-xs font-semibold text-ink-secondary"
                >
                  আপনার Gemini API-কি
                </label>
                <div className="relative flex items-center">
                  <input
                    id="gemini-api-key-input"
                    type={showKey ? 'text' : 'password'}
                    value={inputKey}
                    onChange={(e) => {
                      setInputKey(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="AIza..."
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full h-11 pl-3.5 pr-11 text-sm font-mono text-ink placeholder:text-ink-muted bg-inset border border-line rounded-xl focus:outline-none focus:bg-card focus:border-brand"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((prev) => !prev)}
                    aria-label={showKey ? 'API-কি লুকান' : 'API-কি দেখুন'}
                    className="absolute right-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-card-alt transition-colors"
                  >
                    {showKey ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {validationError && (
                  <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {validationError}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 min-w-[140px] min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-brand hover:bg-brand-hover rounded-xl transition-colors cursor-pointer"
                >
                  সংযুক্ত করুন
                </button>
                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={!hasApiKey && !inputKey.trim()}
                  className="min-h-[44px] px-4 py-2.5 text-sm font-semibold text-rose-700 dark:text-rose-300 bg-card border border-rose-200 dark:border-rose-800/70 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/50 disabled:opacity-45 disabled:pointer-events-none transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  API মুছুন
                </button>
              </div>
            </form>

            <p className="text-[11px] leading-relaxed text-ink-muted flex items-start gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-text shrink-0 mt-0.5" />
              <span>
                একবার সেভ করলে কি-টি শুধু আপনার ব্রাউজারেই থাকবে; চাইলে যেকোনো সময় পরিবর্তন বা মুছে ফেলতে পারবেন।
              </span>
            </p>

            {/* কীভাবে API কি সংগ্রহ করবেন গাইড */}
            <div className="pt-2 border-t border-line space-y-3">
              <button
                type="button"
                onClick={() => setShowGuide((prev) => !prev)}
                aria-expanded={showGuide}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-card-alt border border-line hover:border-line-strong text-xs sm:text-sm font-semibold text-ink-secondary flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-brand-text shrink-0" />
                কীভাবে API কি সংগ্রহ করবেন
              </button>

              <AnimatePresence initial={false}>
                {showGuide && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="p-3.5 rounded-xl bg-brand-soft border border-brand-border space-y-3 text-xs leading-relaxed text-ink-secondary">
                      <ol className="space-y-1.5">
                        <li>
                          <span className="font-semibold text-ink">১.</span>{' '}
                          Google AI Studio ওপেন করে নিজের Google অ্যাকাউন্টে ঢুকুন।
                        </li>
                        <li>
                          <span className="font-semibold text-ink">২.</span>{' '}
                          <span className="font-semibold text-ink">“Get API key” / “Create API key”</span> বাটনে ক্লিক করে কি-টি কপি করুন।
                        </li>
                        <li>
                          <span className="font-semibold text-ink">৩.</span>{' '}
                          এখানে পেস্ট করে <span className="font-semibold text-ink">“সংযুক্ত করুন”</span> চাপুন (একবার সেভ হলে ব্রাউজারে থাকবে)।
                        </li>
                      </ol>

                      <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 rounded-lg px-2.5 py-2">
                        সতর্কতা: নিজের ব্যক্তিগত ফোন বা ব্রাউজার না হলে কাজ শেষে কি মুছে ফেলুন।
                      </p>

                      <a
                        href={GEMINI_TTS_CONFIG.googleAiStudioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[40px] px-3.5 py-2 rounded-lg bg-brand text-white hover:bg-brand-hover font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        Google AI Studio খুলুন
                      </a>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
