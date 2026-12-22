import { memo, useState } from 'react';
import { toBanglaNumber } from '../utils/banglaDigits';

interface HashtagChipsPreviewProps {
  hashtags: string[];
  initialVisible?: number;
  label?: string;
  defaultExpanded?: boolean;
  className?: string;
}

export const HashtagChipsPreview = memo(function HashtagChipsPreview({
  hashtags,
  initialVisible = 4,
  label,
  defaultExpanded = false,
  className = '',
}: HashtagChipsPreviewProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (hashtags.length === 0) return null;

  const canExpand = hashtags.length > initialVisible;
  const visibleTags = expanded || !canExpand ? hashtags : hashtags.slice(0, initialVisible);
  const hiddenCount = hashtags.length - initialVisible;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
          <span className="font-medium">{label}</span>
          <span className="tabular-nums">{toBanglaNumber(hashtags.length)}টি ট্যাগ</span>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        {visibleTags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center max-w-full px-2 py-0.5 rounded-md text-[11px] font-medium leading-tight bg-inset text-brand-text border border-line/80 break-words"
          >
            {tag}
          </span>
        ))}
        {canExpand && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium leading-tight text-ink-secondary bg-card-alt hover:bg-brand-soft hover:text-brand-text border border-line transition-colors cursor-pointer whitespace-nowrap"
          >
            {expanded ? 'কম দেখুন' : `+${toBanglaNumber(hiddenCount)}টি`}
          </button>
        )}
      </div>
    </div>
  );
});
