import React, { useEffect, useState } from 'react';
import { Loader2, PenLine } from 'lucide-react';
import { PAPER_THEMES, WISH_LIMITS, type PaperTheme } from '../types/wish';

const DRAFT_KEY = 'noctuacrea_wish_draft_v1';
const VALID_THEMES: PaperTheme[] = ['cream', 'kraft', 'crimson', 'pine'];

function loadDraft(): { author: string; message: string; theme: PaperTheme } {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return { author: '', message: '', theme: 'cream' };
    const parsed = JSON.parse(raw) as Partial<{
      author: unknown;
      message: unknown;
      theme: unknown;
    }>;
    const author =
      typeof parsed.author === 'string'
        ? parsed.author.slice(0, WISH_LIMITS.AUTHOR_MAX)
        : '';
    const message =
      typeof parsed.message === 'string'
        ? parsed.message.slice(0, WISH_LIMITS.MESSAGE_MAX)
        : '';
    const theme =
      typeof parsed.theme === 'string' && VALID_THEMES.includes(parsed.theme as PaperTheme)
        ? (parsed.theme as PaperTheme)
        : 'cream';
    return { author, message, theme };
  } catch {
    return { author: '', message: '', theme: 'cream' };
  }
}

interface WishFormCardProps {
  isSubmitting: boolean;
  onSubmit: (payload: {
    author: string;
    message: string;
    theme: PaperTheme;
  }) => Promise<boolean>;
}

const PREVIEW_CLASS: Record<PaperTheme, string> = {
  cream: 'paper-surface-cream',
  kraft: 'paper-surface-kraft',
  crimson: 'paper-surface-crimson',
  pine: 'paper-surface-pine',
};

export function WishFormCard({ isSubmitting, onSubmit }: WishFormCardProps) {
  const [author, setAuthor] = useState(() => loadDraft().author);
  const [message, setMessage] = useState(() => loadDraft().message);
  const [theme, setTheme] = useState<PaperTheme>(() => loadDraft().theme);

  useEffect(() => {
    try {
      if (!author && !message && theme === 'cream') {
        window.sessionStorage.removeItem(DRAFT_KEY);
      } else {
        window.sessionStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({ author, message, theme }),
        );
      }
    } catch {
      // Ignore storage quota or private mode restrictions
    }
  }, [author, message, theme]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAuthor = author.trim().slice(0, WISH_LIMITS.AUTHOR_MAX);
    const cleanMessage = message.trim().slice(0, WISH_LIMITS.MESSAGE_MAX);
    if (!cleanAuthor || !cleanMessage) return;

    const ok = await onSubmit({
      author: cleanAuthor,
      message: cleanMessage,
      theme,
    });
    if (ok) {
      setAuthor('');
      setMessage('');
      try {
        window.sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  };

  return (
    <div className="rounded-2xl border border-[#1d8db1]/30 bg-[#0c2135]/95 p-6 sm:p-7 shadow-[0_24px_50px_rgba(0,0,0,0.48)] flex flex-col">
      <div className="flex items-center gap-2.5 text-[#5bc3e2] mb-1.5">
        <PenLine className="w-5 h-5 shrink-0" />
        <h3 className="text-xl font-semibold text-[#f6efe7]">Écrire un vœu sur le sapin</h3>
      </div>
      <p className="text-sm text-[#f6efe7]/75 leading-relaxed mb-6">
        Votre message apparaîtra sur une nouvelle note accrochée aux branches du sapin 3D, visible par tous vos proches.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4 flex-1 flex flex-col">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="friend-name"
              className="text-xs font-medium text-[#7ad1ec] tracking-wide"
            >
              Votre prénom ou surnom
            </label>
            <span className="text-xs text-[#f6efe7]/50 tabular-nums">
              {author.length}/{WISH_LIMITS.AUTHOR_MAX}
            </span>
          </div>
          <input
            type="text"
            id="friend-name"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            maxLength={WISH_LIMITS.AUTHOR_MAX}
            placeholder="Ex : Aminata, Moussa, Sarah..."
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-white/16 bg-[#071522] text-[#f6efe7] placeholder:text-[#f6efe7]/35 text-sm outline-none focus:border-[#2ca8cf] focus:ring-2 focus:ring-[#2ca8cf]/25 transition"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="friend-wish"
              className="text-xs font-medium text-[#7ad1ec] tracking-wide"
            >
              Votre vœu de Noël
            </label>
            <span className="text-xs text-[#f6efe7]/50 tabular-nums">
              {message.length}/{WISH_LIMITS.MESSAGE_MAX}
            </span>
          </div>
          <textarea
            id="friend-wish"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={WISH_LIMITS.MESSAGE_MAX}
            rows={3}
            placeholder="Je vous souhaite un Noël rempli de joie, de paix et de beaux souvenirs..."
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-white/16 bg-[#071522] text-[#f6efe7] placeholder:text-[#f6efe7]/35 text-sm outline-none focus:border-[#2ca8cf] focus:ring-2 focus:ring-[#2ca8cf]/25 transition resize-y min-h-[88px]"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-[#7ad1ec] tracking-wide mb-2">
            Style du bout de papier
          </span>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Style du papier">
            {PAPER_THEMES.map((option) => {
              const active = theme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTheme(option.id)}
                  className={`py-2 px-1.5 rounded-lg text-xs font-semibold transition-transform cursor-pointer border-2 ${option.swatchClass} ${option.textClass} ${
                    active
                      ? 'border-[#38b6dc] -translate-y-0.5 shadow-md ring-2 ring-[#38b6dc]/35'
                      : 'border-transparent opacity-82 hover:opacity-100'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {(author.trim() || message.trim()) && (
          <div className={`rounded-lg px-4 py-3 mt-1 transition-colors ${PREVIEW_CLASS[theme]}`}>
            <p className="font-hand text-xl leading-snug break-words">
              {message.trim() ? `« ${message.trim()} »` : '« Votre vœu apparaîtra ici... »'}
            </p>
            <p className="font-hand text-lg font-bold text-right mt-1">
              — {author.trim() || 'Votre prénom'}
            </p>
          </div>
        )}

        <div className="pt-2 mt-auto">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#b82c4b] to-[#961f3a] text-[#fff6f8] text-sm font-semibold shadow-[0_8px_24px_rgba(184,44,75,0.34)] hover:brightness-110 active:translate-y-px transition cursor-pointer disabled:opacity-60 disabled:cursor-wait inline-flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Accrochage sur le sapin...</span>
              </>
            ) : (
              <span>Accrocher mon vœu au sapin</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
