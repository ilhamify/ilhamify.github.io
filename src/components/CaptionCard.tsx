import { Check, Clapperboard, Copy, Hash, Image as ImageIcon, Star } from 'lucide-react';
import { memo, useMemo } from 'react';
import { ALL_SUBTOPIC_LABELS } from '../data/themes';
import { CaptionCategory, CaptionItem } from '../types/studio';
import { toBanglaNumber } from '../utils/banglaDigits';
import { getCaptionHashtags } from '../utils/hashtags';
import { HashtagChipsPreview } from './HashtagChipsPreview';

const CATEGORY_LABELS: Record<CaptionCategory, string> = {
  islamic: 'ইসলামিক',
  motivational: 'মোটিভেশনাল',
};

interface CaptionCardProps {
  item: CaptionItem;
  customHashtags?: string;
  isCopied: boolean;
  isHashtagCopied: boolean;
  isSelected: boolean;
  isNewlyGenerated: boolean;
  starred: boolean;
  onCopy: (text: string, id: string) => void;
  onCopyHashtags: (item: CaptionItem, tags: string[]) => void;
  onToggleFavorite: (id: string) => void;
  onEdit: (item: CaptionItem) => void;
  onSendToCard: (caption: string, attribution: string, item?: CaptionItem) => void;
  onSendToReel: (caption: string, attribution: string, item?: CaptionItem) => void;
}

export const CaptionCard = memo(function CaptionCard({
  item,
  customHashtags,
  isCopied,
  isHashtagCopied,
  isSelected,
  isNewlyGenerated,
  starred,
  onCopy,
  onCopyHashtags,
  onToggleFavorite,
  onEdit,
  onSendToCard,
  onSendToReel,
}: CaptionCardProps) {
  const hashtags = useMemo(
    () =>
      getCaptionHashtags({
        text: item.text,
        attribution: item.attribution,
        category: item.category,
        subTopic: item.subTopic,
        topic: ALL_SUBTOPIC_LABELS[item.subTopic],
        hashtags: item.hashtags,
        customHashtags,
      }),
    [item, customHashtags]
  );

  return (
    <article
      className={`border rounded-2xl p-4 sm:p-5 surface-card-shadow transition-colors duration-200 ${
        isNewlyGenerated
          ? 'bg-brand-soft border-brand ring-2 ring-brand/20'
          : isSelected
          ? 'bg-card border-brand ring-1 ring-brand/20'
          : 'bg-card border-line'
      }`}
    >
      {/* মেটাডেটা লাইন ও প্রিয় বাটন */}
      <div className="flex items-start sm:items-center justify-between gap-2 text-xs text-ink-muted mb-2">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
          <span className="font-semibold text-brand-text">
            {CATEGORY_LABELS[item.category]}
          </span>
          <span aria-hidden="true">·</span>
          <span>{ALL_SUBTOPIC_LABELS[item.subTopic]}</span>
          {item.attribution && (
            <>
              <span aria-hidden="true">·</span>
              <span>{item.attribution}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="tabular-nums text-ink-muted">
            {toBanglaNumber(item.text.length)} অক্ষর
          </span>
          <button
            type="button"
            onClick={() => onToggleFavorite(item.id)}
            aria-label={starred ? 'সেভ তালিকা থেকে সরান' : 'প্রিয় তালিকায় সেভ করুন'}
            aria-pressed={starred}
            title={starred ? 'সেভ তালিকা থেকে সরান' : 'সেভ করুন'}
            className={`min-w-[38px] min-h-[38px] -mr-1.5 flex items-center justify-center rounded-lg transition-all active:scale-90 cursor-pointer ${
              starred
                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                : 'text-ink-muted hover:text-amber-500 hover:bg-inset'
            }`}
          >
            <Star
              className={`w-4 h-4 ${starred ? 'fill-amber-400 text-amber-500' : ''}`}
            />
          </button>
        </div>
      </div>

      <p className="text-base md:text-[17px] leading-relaxed text-ink font-medium">
        {item.text}
      </p>

      {/* প্রতি ক্যাপশনের আলাদা ও ডাইনামিক হ্যাশট্যাগ চিপ প্রিভিউ */}
      <HashtagChipsPreview
        hashtags={hashtags}
        initialVisible={4}
        className="mt-3"
      />

      <div className="mt-3.5 pt-3 border-t border-line flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => onCopy(item.text, item.id)}
            className={`min-h-[40px] px-2.5 sm:px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors active:scale-[0.98] flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              isCopied
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
                : 'bg-card-alt text-ink-secondary border-line hover:bg-inset'
            }`}
          >
            {isCopied ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" />
                কপি হয়েছে
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" />
                কপি করুন
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onCopyHashtags(item, hashtags)}
            aria-label="প্রাসঙ্গিক হ্যাশট্যাগ কপি করুন"
            className={`min-h-[40px] px-2.5 sm:px-3 py-2 text-xs font-medium rounded-lg border transition-colors active:scale-[0.98] flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
              isHashtagCopied
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
                : 'bg-card-alt text-ink-secondary border-line hover:bg-inset'
            }`}
          >
            {isHashtagCopied ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>কপি হয়েছে</span>
              </>
            ) : (
              <>
                <Hash className="w-3.5 h-3.5 shrink-0" />
                <span>হ্যাশট্যাগ কপি</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onEdit(item)}
            className="col-span-2 sm:col-span-1 min-h-[40px] px-2.5 sm:px-3.5 py-2 text-xs font-medium text-ink-secondary bg-card-alt border border-line rounded-lg hover:bg-inset transition-colors active:scale-[0.98] flex items-center justify-center whitespace-nowrap cursor-pointer"
          >
            সম্পাদনা করুন
          </button>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => onSendToCard(item.text, item.attribution, item)}
            className="min-h-[40px] px-2.5 sm:px-3 py-2 text-xs font-medium text-brand-text bg-brand-soft border border-brand-border rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-all active:scale-[0.97] flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
            কার্ড তৈরি
          </button>
          <button
            type="button"
            onClick={() => onSendToReel(item.text, item.attribution, item)}
            className="min-h-[40px] px-2.5 sm:px-3 py-2 text-xs font-medium text-ink bg-inset border border-line rounded-lg hover:bg-line/70 transition-all active:scale-[0.97] flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Clapperboard className="w-3.5 h-3.5 shrink-0" />
            রিল তৈরি
          </button>
        </div>
      </div>
    </article>
  );
});
