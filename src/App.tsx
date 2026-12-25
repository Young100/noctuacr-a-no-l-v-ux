import { useCallback, useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { ChevronDown, Cloud, RotateCcw, RotateCw } from 'lucide-react';
import {
  FIRESTORE_COLLECTION,
  OperationType,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  testFirestoreConnection,
} from './firebase';
import {
  DEFAULT_WISHES,
  WISH_LIMITS,
  type PaperTheme,
  type WishNote,
} from './types/wish';
import {
  createChristmasScene,
  type ChristmasSceneController,
} from './three/createChristmasScene';
import { WishNoteCard } from './components/WishNoteCard';
import { WishFormCard } from './components/WishFormCard';
import { InviteFriendsCard } from './components/InviteFriendsCard';
import { HolidayTitle } from './components/HolidayTitle';

type SyncState = 'connecting' | 'live' | 'offline' | 'error' | 'unconfigured';

const ALLOWED_THEMES: PaperTheme[] = ['cream', 'kraft', 'crimson', 'pine'];

function normalizeTheme(value: unknown): PaperTheme {
  if (typeof value === 'string' && ALLOWED_THEMES.includes(value as PaperTheme)) {
    return value as PaperTheme;
  }
  return 'cream';
}

const SHARER_STORAGE_KEY = 'noctuacrea_last_author_v1';

function readInvitedByFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('de') ?? '';
    return raw.trim().slice(0, WISH_LIMITS.AUTHOR_MAX);
  } catch {
    return '';
  }
}

function loadStoredSharerName(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(SHARER_STORAGE_KEY) ?? '')
      .trim()
      .slice(0, WISH_LIMITS.AUTHOR_MAX);
  } catch {
    return '';
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneCtrlRef = useRef<ChristmasSceneController | null>(null);
  const tourSectionRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [wishes, setWishes] = useState<WishNote[]>(DEFAULT_WISHES);
  const [activeWishIndex, setActiveWishIndex] = useState(0);
  const [rotationDegrees, setRotationDegrees] = useState(0);
  const [inTourZone, setInTourZone] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>('connecting');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [invitedBy] = useState<string>(() => readInvitedByFromUrl());
  const [sharerName, setSharerName] = useState<string>(() => loadStoredSharerName());

  const handleSharerNameChange = useCallback((nextName: string) => {
    const trimmed = nextName.slice(0, WISH_LIMITS.AUTHOR_MAX);
    setSharerName(trimmed);
    try {
      const clean = trimmed.trim();
      if (clean) {
        window.localStorage.setItem(SHARER_STORAGE_KEY, clean);
      } else {
        window.localStorage.removeItem(SHARER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (invitedBy) {
      document.title = `Joyeux Noël — Vœu de ${invitedBy} | noctuacréa`;
    }
  }, [invitedBy]);

  const wishesRef = useRef(wishes);
  wishesRef.current = wishes;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 4200);
  }, []);

  const scrollToWish = useCallback((idx: number) => {
    const section = tourSectionRef.current;
    const total = wishesRef.current.length;
    if (!section || total === 0) return;

    const normalized = ((idx % total) + total) % total;
    const rect = section.getBoundingClientRect();
    const tourTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
    const ratio = normalized / total;

    setActiveWishIndex(normalized);
    sceneCtrlRef.current?.setActiveWishIndex(normalized);

    window.scrollTo({
      top: tourTop + scrollable * Math.min(0.98, ratio + 0.02),
      behavior: 'smooth',
    });
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const ctrl = createChristmasScene({
      container,
      initialWishes: wishesRef.current,
      onSelectWish: (idx) => scrollToWish(idx),
    });
    sceneCtrlRef.current = ctrl;

    return () => {
      ctrl.dispose();
      sceneCtrlRef.current = null;
    };
  }, [scrollToWish]);

  const hasMountedWishesRef = useRef(false);
  const wishesSignatureRef = useRef(wishes.map((w) => w.id).join('|'));

  useEffect(() => {
    if (!hasMountedWishesRef.current) {
      hasMountedWishesRef.current = true;
      return;
    }
    sceneCtrlRef.current?.setWishes(wishes);
  }, [wishes]);

  useEffect(() => {
    sceneCtrlRef.current?.setActiveWishIndex(activeWishIndex);
  }, [activeWishIndex]);

  useEffect(() => {
    if (!db || !isFirebaseConfigured) {
      setSyncState('unconfigured');
      return;
    }

    let active = true;

    testFirestoreConnection().then((status) => {
      if (!active) return;
      if (status === 'offline') {
        setSyncState('offline');
      }
    });

    const wishesQuery = query(
      collection(db, FIRESTORE_COLLECTION),
      where('theme', 'in', ALLOWED_THEMES),
      limit(60),
    );

    const unsubscribe = onSnapshot(
      wishesQuery,
      (snapshot) => {
        if (!active) return;
        const cloudWishes: WishNote[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && typeof data.author === 'string' && typeof data.message === 'string') {
            const createdAtVal = data.createdAt;
            const createdAtMs =
              createdAtVal && typeof createdAtVal.toMillis === 'function'
                ? createdAtVal.toMillis()
                : 0;
            cloudWishes.push({
              id: docSnap.id,
              author: data.author,
              message: data.message,
              theme: normalizeTheme(data.theme),
              createdAtMs,
            });
          }
        });

        cloudWishes.sort((a, b) => (a.createdAtMs ?? 0) - (b.createdAtMs ?? 0));

        const combined = [...DEFAULT_WISHES, ...cloudWishes];
        const nextSignature = combined.map((w) => w.id).join('|');
        if (nextSignature !== wishesSignatureRef.current) {
          wishesSignatureRef.current = nextSignature;
          setWishes(combined);
          setActiveWishIndex((prev) => Math.min(prev, Math.max(0, combined.length - 1)));
        }
        setSyncState((prev) => (prev === 'live' ? prev : 'live'));
      },
      (error) => {
        if (!active) return;
        setSyncState('error');
        try {
          handleFirestoreError(error, OperationType.LIST, FIRESTORE_COLLECTION);
        } catch {
          // Structured error logged in handleFirestoreError; keep UI functional with default wishes
        }
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let scrollRaf = 0;

    const updateScroll = () => {
      scrollRaf = 0;
      const section = tourSectionRef.current;
      if (!section) return;

      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      const rawProgress = -rect.top / scrollable;
      const progress = Math.max(0, Math.min(1, rawProgress));
      const isInTour =
        rect.top < window.innerHeight * 0.45 && rect.bottom > window.innerHeight * 0.35;
      const isPastTour = rawProgress > 1;
      const nextDegrees = Math.round(progress * 360);

      setInTourZone((prev) => (prev === isInTour ? prev : isInTour));
      setRotationDegrees((prev) => (prev === nextDegrees ? prev : nextDegrees));
      sceneCtrlRef.current?.setScrollState(progress, isInTour, isPastTour);

      const list = wishesRef.current;
      if (isInTour && list.length > 0) {
        const idx = Math.min(list.length - 1, Math.floor(progress * list.length));
        setActiveWishIndex((prev) => (prev === idx ? prev : idx));
      }
    };

    const handleScroll = () => {
      if (!scrollRaf) {
        scrollRaf = window.requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleAddWish = async (payload: {
    author: string;
    message: string;
    theme: PaperTheme;
  }): Promise<boolean> => {
    const author = payload.author.trim().slice(0, WISH_LIMITS.AUTHOR_MAX);
    const message = payload.message.trim().slice(0, WISH_LIMITS.MESSAGE_MAX);
    if (!author || !message) return false;

    if (!db || !isFirebaseConfigured) {
      showToast(
        'Base de données non configurée sur cet hébergement. Ajoutez vos variables VITE_FIREBASE_*.',
      );
      return false;
    }

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, FIRESTORE_COLLECTION), {
        author,
        message,
        theme: payload.theme,
        createdAt: serverTimestamp(),
      });
      handleSharerNameChange(author);
      showToast(
        `Vœu de ${author} accroché au sapin ! Votre lien d'invitation est maintenant personnalisé.`,
      );
      window.setTimeout(() => {
        scrollToWish(wishesRef.current.length - 1);
      }, 450);
      return true;
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, FIRESTORE_COLLECTION);
      } catch {
        showToast("Impossible d'enregistrer le vœu pour le moment. Réessayez.");
      }
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeWish = wishes[activeWishIndex] ?? wishes[0];

  const syncLabel =
    syncState === 'live'
      ? `Synchronisé en direct · ${wishes.length} vœux accrochés`
      : syncState === 'unconfigured'
        ? 'Mode aperçu · configurez Firebase pour la synchronisation en direct'
        : syncState === 'offline'
          ? 'Connexion hors ligne · affichage des vœux enregistrés'
          : syncState === 'error'
            ? 'Synchronisation interrompue · réessayez plus tard'
            : 'Connexion au sapin partagé...';

  return (
    <div className="relative min-h-screen text-[#f6efe7]">
      {/* Isolated WebGL 3D Canvas */}
      <div
        ref={mountRef}
        className="fixed inset-0 z-[1] w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Ambient radial vignette matched to noctuacréa midnight navy */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[2] pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 45%, rgba(4, 12, 22, 0.64) 100%)',
        }}
      />

      {/* Clean 3-Zone Top Bar using the official typographic noctuacréa PNG */}
      <header className="fixed top-0 inset-x-0 z-30 h-14 px-5 sm:px-8 flex items-center justify-between gap-8 bg-[#071522]/90 border-b border-[#1d8db1]/22">
        <a
          href="#accueil"
          aria-label="noctuacréa — Accueil"
          className="inline-flex items-center justify-center overflow-hidden h-6 w-[92px] shrink-0 hover:opacity-90 transition"
        >
          <img
            src="/assets/aistudio/1798228783219_c309651f.png"
            alt="noctuacréa"
            className="w-[106px] h-auto max-w-none shrink-0"
          />
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#f6efe7]/82">
          <a
            href="#accueil"
            className="hover:text-[#4fc0e0] transition-colors whitespace-nowrap shrink-0"
          >
            Accueil
          </a>
          <a
            href="#tree-tour"
            className="hover:text-[#4fc0e0] transition-colors whitespace-nowrap shrink-0"
          >
            Le Sapin
          </a>
          <a
            href="#participer"
            className="hover:text-[#4fc0e0] transition-colors whitespace-nowrap shrink-0"
          >
            Inviter
          </a>
        </nav>

        <a
          href="#participer"
          className="px-4 py-1.5 rounded-lg bg-[#b82c4b] text-[#fff6f8] text-xs font-semibold hover:bg-[#cf3759] transition whitespace-nowrap shrink-0"
        >
          Déposer un vœu
        </a>
      </header>

      <main className="relative z-[5] pointer-events-none">
        {/* 1. HERO */}
        <section
          id="accueil"
          className="min-h-screen flex flex-col justify-between items-center text-center px-6 pt-[4.5rem] pb-7"
        >
          <div className="max-w-2xl flex flex-col items-center">
            <HolidayTitle />
            <p className="-mt-2 text-[clamp(0.88rem,1.45vw,1.02rem)] font-light text-[#f6efe7]/88 max-w-md mx-auto leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
              {invitedBy
                ? `${invitedBy} vous invite à découvrir son vœu accroché au sapin et à déposer le vôtre.`
                : 'Faites tourner le sapin pour lire les vœux accrochés aux branches, et déposez le vôtre pour vos ami(e)s.'}
            </p>
          </div>

          <a
            href="#tree-tour"
            className="pointer-events-auto inline-flex flex-col items-center gap-1 px-6 py-2.5 rounded-xl bg-[#091c2e]/88 border border-[#2ca8cf]/40 text-[#7ad1ec] text-xs font-medium tracking-[0.12em] uppercase hover:border-[#3fc1e8] hover:bg-[#102c46] transition-colors"
          >
            <span>Découvrir les vœux</span>
            <ChevronDown className="w-4 h-4 animate-gentle-bounce" />
          </a>
        </section>

        {/* 2. 360° SCROLL TOUR */}
        <section ref={tourSectionRef} id="tree-tour" className="relative h-[340vh]">
          <div className="sticky top-0 h-screen w-full flex items-end md:items-center justify-center md:justify-end px-4 sm:px-8 lg:px-16 pb-6 md:pb-0 pt-16 pointer-events-none">
            <div className="pointer-events-auto absolute top-[4.5rem] left-4 sm:left-8 flex items-center gap-2 rounded-xl bg-[#091c2e]/92 border border-[#2ca8cf]/30 px-3.5 py-2 text-xs text-[#f6efe7]/90">
              <span>Rotation</span>
              <span className="font-semibold text-[#5bc3e2] tabular-nums min-w-[36px] text-right">
                {rotationDegrees}°
              </span>
              <span aria-hidden="true" className="text-white/25 mx-0.5">
                ·
              </span>
              <button
                type="button"
                aria-label="Tourner le sapin vers la gauche"
                onClick={() => sceneCtrlRef.current?.setManualOffset(-Math.PI / 5)}
                className="p-1 rounded-md hover:bg-white/10 text-[#5bc3e2] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Tourner le sapin vers la droite"
                onClick={() => sceneCtrlRef.current?.setManualOffset(Math.PI / 5)}
                className="p-1 rounded-md hover:bg-white/10 text-[#5bc3e2] transition-colors cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div
              className={`transition-all duration-300 ease-out ${
                inTourZone
                  ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
                  : 'opacity-0 translate-y-6 scale-95 pointer-events-none'
              }`}
            >
              {activeWish && (
                <WishNoteCard
                  wish={activeWish}
                  index={activeWishIndex}
                  total={wishes.length}
                  onPrev={() => scrollToWish(activeWishIndex - 1)}
                  onNext={() => scrollToWish(activeWishIndex + 1)}
                />
              )}
            </div>
          </div>
        </section>

        {/* 3. PARTICIPATE, INVITE & ALL WISHES */}
        <section
          id="participer"
          className="pointer-events-auto relative px-5 sm:px-8 pt-24 pb-16 bg-gradient-to-b from-transparent via-[#091b2b]/94 to-[#07131e]"
        >
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="font-editorial font-semibold text-[clamp(2.2rem,4.6vw,3.4rem)] leading-[1.1] tracking-[-0.02em] hero-brand-gradient">
                Accrochez votre vœu
              </h2>
              <p className="text-sm sm:text-base font-light text-[#f6efe7]/80 max-w-xl mx-auto mt-2">
                Ajoutez votre mot doux sur un bout de papier accroché au sapin, puis invitez d'autres ami(e)s à faire de même.
              </p>
              <div className="inline-flex items-center gap-2 mt-4 text-xs text-[#f6efe7]/72">
                <Cloud className="w-3.5 h-3.5 text-[#38b6dc] shrink-0" />
                <span>{syncLabel}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              <WishFormCard
                isSubmitting={isSubmitting}
                onSubmit={handleAddWish}
              />
              <InviteFriendsCard
                sharerName={sharerName}
                onSharerNameChange={handleSharerNameChange}
                onNotify={showToast}
              />
            </div>

            {/* Clean, professional studio footer without field labels */}
            <footer className="mt-16 pt-10 border-t border-[#1d8db1]/22">
              <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-8 text-center md:text-left">
                <div className="flex flex-col items-center md:items-start">
                  <div className="inline-flex items-center justify-center overflow-hidden h-8 w-[136px]">
                    <img
                      src="/assets/aistudio/1798228783219_c309651f.png"
                      alt="noctuacréa"
                      className="w-[158px] h-auto max-w-none shrink-0"
                    />
                  </div>
                  <p className="font-brand mt-2 text-[11px] font-medium tracking-[0.14em] text-[#f6efe7]/70">
                    L'HISTOIRE DE VOTRE MARQUE COMMENCE ICI
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center md:items-start gap-6 sm:gap-10 text-xs sm:text-sm text-[#f6efe7]/82">
                  <div className="space-y-1 text-center sm:text-left">
                    <p className="font-medium text-[#f6efe7]">Abdoulaye OUATTARA</p>
                    <p className="text-[#f6efe7]/65">Burkina Faso — Bobo Dioulasso</p>
                  </div>

                  <div className="space-y-1 text-center sm:text-left tabular-nums">
                    <p>
                      <a
                        href="tel:+22675842387"
                        className="hover:text-[#5bc3e2] transition-colors"
                      >
                        +226 75842387
                      </a>
                      <span className="text-white/25 mx-1.5">/</span>
                      <a
                        href="tel:+22662297799"
                        className="hover:text-[#5bc3e2] transition-colors"
                      >
                        62297799
                      </a>
                    </p>
                    <p>
                      <a
                        href="https://abdoulayegraphic.onrender.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#7ad1ec] hover:text-[#e55675] transition-colors"
                      >
                        abdoulayegraphic.onrender.com
                      </a>
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#f6efe7]/45">
                <span>Joyeux Noël à tous</span>
                <span>© 2026 noctuacréa</span>
              </div>
            </footer>
          </div>
        </section>
      </main>

      {/* Non-blocking Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] px-5 py-3 rounded-xl bg-[#0e2438] border border-[#2ca8cf]/70 text-[#f6efe7] text-sm shadow-[0_14px_34px_rgba(0,0,0,0.55)] transition-all duration-300 text-center ${
          toastMessage
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-6 pointer-events-none'
        }`}
      >
        {toastMessage}
      </div>
    </div>
  );
}
