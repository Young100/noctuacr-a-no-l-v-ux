import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaperTheme, WishNote } from '../types/wish';

interface WishNoteCardProps {
  wish: WishNote;
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}

const PAPER_CLASS: Record<PaperTheme, string> = {
  cream: 'paper-surface-cream',
  kraft: 'paper-surface-kraft',
  crimson: 'paper-surface-crimson',
  pine: 'paper-surface-pine',
};

export function WishNoteCard({
  wish,
  index,
  total,
  onPrev,
  onNext,
}: WishNoteCardProps) {
  const themeClass = PAPER_CLASS[wish.theme] ?? PAPER_CLASS.cream;

  return (
    <div className="w-[min(360px,92vw)]">
      <article
        className={`relative rounded-[6px_14px_8px_12px] px-7 pt-9 pb-6 -rotate-1 transition-transform duration-300 ease-out hover:rotate-0 paper-shadow ${themeClass}`}
      >
        <div className="paper-tape absolute -top-3 left-1/2 -translate-x-1/2 rotate-2 w-20 h-6" />
        <div className="paper-pin absolute -top-2.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full" />

        <div className="flex items-center justify-between text-xs font-semibold tracking-wide opacity-70 mb-3 tabular-nums">
          <span>
            Vœu {index + 1} sur {total}
          </span>
          <span>Accroché au sapin</span>
        </div>

        <p className="font-hand text-[1.65rem] leading-[1.24] mb-4 break-words">
          « {wish.message} »
        </p>

        <div className="font-hand text-[1.45rem] font-bold text-right">
          — {wish.author}
        </div>
      </article>

      <div className="flex items-center gap-2.5 mt-4">
        <button
          type="button"
          onClick={onPrev}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#2ca8cf]/40 bg-[#0b2033]/94 text-[#6ed0ee] text-sm font-medium hover:bg-[#143552] hover:border-[#2ca8cf] transition-colors cursor-pointer whitespace-nowrap"
        >
          <ChevronLeft className="w-4 h-4 shrink-0" />
          <span>Précédent</span>
        </button>
        <button
          type="button"
          onClick={onNext}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#2ca8cf]/40 bg-[#0b2033]/94 text-[#6ed0ee] text-sm font-medium hover:bg-[#143552] hover:border-[#2ca8cf] transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>Suivant</span>
          <ChevronRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </div>
  );
}
