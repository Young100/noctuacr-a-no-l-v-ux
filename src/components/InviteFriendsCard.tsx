import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Image as ImageIcon,
  MessageCircle,
  Send,
  Share2,
} from 'lucide-react';
import { WISH_LIMITS } from '../types/wish';

const SHARE_IMAGE_PATH = '/assets/noel-share-preview.jpg';

interface InviteFriendsCardProps {
  sharerName: string;
  onSharerNameChange: (name: string) => void;
  onNotify: (message: string) => void;
}

async function buildPersonalizedShareImage(sharerName: string): Promise<File | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('image load failed'));
      img.src = SHARE_IMAGE_PATH;
    });

    const width = 1200;
    const height = 675;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Cover crop image cleanly
    const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    ctx.drawImage(img, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);

    // Subtle dark gradient scrim at bottom for crisp legibility
    const scrim = ctx.createLinearGradient(0, height * 0.42, 0, height);
    scrim.addColorStop(0, 'rgba(7, 19, 30, 0)');
    scrim.addColorStop(0.55, 'rgba(7, 19, 30, 0.72)');
    scrim.addColorStop(1, 'rgba(7, 19, 30, 0.94)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);

    // Accent bar in noctuacréa crimson -> teal
    const barGrad = ctx.createLinearGradient(80, 0, width - 80, 0);
    barGrad.addColorStop(0, '#b82c4b');
    barGrad.addColorStop(0.5, '#884e7d');
    barGrad.addColorStop(1, '#2ca8cf');
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, height - 10, width, 10);

    // Headline
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8f3ec';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText('Joyeux Noël', width / 2, height - 138);

    // Personalized invite subtitle
    ctx.fillStyle = '#bfe7f4';
    ctx.font = '500 28px sans-serif';
    const subtitle = sharerName
      ? `${sharerName} vous invite à découvrir son vœu et à accrocher le vôtre`
      : 'Tournez le sapin 3D, lisez les vœux et accrochez le vôtre';
    ctx.fillText(subtitle.slice(0, 76), width / 2, height - 86);

    // Subtle studio signature
    ctx.fillStyle = 'rgba(246, 239, 231, 0.72)';
    ctx.font = '600 18px sans-serif';
    ctx.fillText('noctuacréa  ·  Le Sapin des Vœux 3D', width / 2, height - 40);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9),
    );
    if (!blob) return null;

    return new File([blob], 'joyeux-noel-sapin-voeux.jpg', {
      type: 'image/jpeg',
    });
  } catch {
    try {
      const resp = await fetch(SHARE_IMAGE_PATH);
      if (!resp.ok) return null;
      const blob = await resp.blob();
      return new File([blob], 'joyeux-noel-sapin-voeux.jpg', {
        type: blob.type || 'image/jpeg',
      });
    } catch {
      return null;
    }
  }
}

export function InviteFriendsCard({
  sharerName,
  onSharerNameChange,
  onNotify,
}: InviteFriendsCardProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSharingImage, setIsSharingImage] = useState(false);

  const cleanName = sharerName.trim().slice(0, WISH_LIMITS.AUTHOR_MAX);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const base = `${window.location.origin}${window.location.pathname}`;
    if (!cleanName) return base;
    const url = new URL(base);
    url.searchParams.set('de', cleanName);
    return url.toString();
  }, [cleanName]);

  const inviteTitle = cleanName
    ? `${cleanName} vous invite sur le Sapin de Noël 3D`
    : 'Joyeux Noël — Le Sapin des Vœux 3D';

  const inviteText = cleanName
    ? `✨ ${cleanName} vient d'accrocher son vœu sur notre sapin de Noël 3D !\nFais tourner le sapin pour découvrir son message et dépose le tien à côté du sien :\n${shareUrl}`
    : `✨ Fais tourner notre sapin de Noël 3D interactif !\nDécouvre les vœux accrochés aux branches et dépose le tien pour vos proches :\n${shareUrl}`;

  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(inviteText)}`;

  const copyTextSilently = async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };

  const handleCopyInvite = async () => {
    const copied = await copyTextSilently(inviteText);
    if (copied) {
      setCopiedLink(true);
      onNotify("Invitation personnalisée copiée ! Il ne reste qu'à la coller.");
      window.setTimeout(() => setCopiedLink(false), 2600);
    } else {
      onNotify('Copiez le lien depuis la barre d’adresse pour le partager.');
    }
  };

  const handleWhatsAppClick = async () => {
    await copyTextSilently(inviteText);
    onNotify('Ouverture de WhatsApp : choisissez vos contacts pour envoyer le vœu.');
  };

  const handleMessengerClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile) {
      e.preventDefault();
      await copyTextSilently(inviteText);
      window.location.href = `fb-messenger://share/?link=${encodeURIComponent(shareUrl)}`;
      window.setTimeout(() => {
        if (navigator.share) {
          navigator
            .share({
              title: inviteTitle,
              text: inviteText,
              url: shareUrl,
            })
            .catch(() => {});
        }
      }, 1100);
      return;
    }

    const copied = await copyTextSilently(inviteText);
    if (copied) {
      onNotify('Message copié ! Choisissez votre ami(e) dans Messenger et collez-le.');
    } else {
      onNotify('Choisissez votre contact dans Messenger et partagez le lien.');
    }
  };

  const handleShareWithImage = async () => {
    setIsSharingImage(true);
    try {
      const imageFile = await buildPersonalizedShareImage(cleanName);
      const nav = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };

      if (
        imageFile &&
        typeof nav.share === 'function' &&
        typeof nav.canShare === 'function' &&
        nav.canShare({ files: [imageFile] })
      ) {
        await nav.share({
          files: [imageFile],
          title: inviteTitle,
          text: inviteText,
        });
        return;
      }

      if (typeof nav.share === 'function') {
        await nav.share({
          title: inviteTitle,
          text: inviteText,
          url: shareUrl,
        });
        return;
      }

      // Desktop fallback: download personalized card image + copy invite message
      await copyTextSilently(inviteText);
      if (imageFile) {
        const objectUrl = URL.createObjectURL(imageFile);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = 'joyeux-noel-sapin-voeux.jpg';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        onNotify(
          "Carte personnalisée téléchargée et message copié ! Joignez l'image sur WhatsApp ou Messenger.",
        );
      } else {
        onNotify("Invitation copiée dans le presse-papiers.");
      }
    } catch (error) {
      const errName = error instanceof Error ? error.name : '';
      if (errName !== 'AbortError') {
        onNotify("Partage direct indisponible sur cet appareil. Utilisez WhatsApp ou Copier.");
      }
    } finally {
      setIsSharingImage(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#1d8db1]/30 bg-[#0c2135]/95 p-6 sm:p-7 shadow-[0_24px_50px_rgba(0,0,0,0.48)] flex flex-col">
      <div className="flex items-center gap-2.5 text-[#5bc3e2] mb-1.5">
        <Share2 className="w-5 h-5 shrink-0" />
        <h3 className="text-xl font-semibold text-[#f6efe7]">Inviter vos proches</h3>
      </div>
      <p className="text-sm text-[#f6efe7]/75 leading-relaxed mb-4">
        Partagez votre lien personnalisé sur WhatsApp ou Messenger pour inviter vos ami(e)s à lire votre vœu et accrocher le leur.
      </p>

      {/* Personalized sharer name */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="sharer-name"
            className="text-xs font-medium text-[#7ad1ec] tracking-wide"
          >
            Votre prénom sur l'invitation
          </label>
          <span className="text-xs text-[#f6efe7]/45 tabular-nums">
            {cleanName.length}/{WISH_LIMITS.AUTHOR_MAX}
          </span>
        </div>
        <input
          type="text"
          id="sharer-name"
          value={sharerName}
          onChange={(e) => onSharerNameChange(e.target.value)}
          maxLength={WISH_LIMITS.AUTHOR_MAX}
          placeholder="Rempli automatiquement après votre vœu..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-white/16 bg-[#071522] text-[#f6efe7] placeholder:text-[#f6efe7]/35 text-sm outline-none focus:border-[#2ca8cf] focus:ring-2 focus:ring-[#2ca8cf]/25 transition"
        />
      </div>

      {/* Live visual preview of the shared card */}
      <div className="rounded-xl overflow-hidden border border-[#1d8db1]/28 bg-[#071522] mb-5">
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          <img
            src={SHARE_IMAGE_PATH}
            alt="Aperçu de la carte de vœux partagée"
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#071522] via-[#071522]/30 to-transparent"
          />
          <div className="absolute bottom-2.5 inset-x-3.5 text-left">
            <p className="font-editorial font-semibold text-base text-[#f8f3ec] leading-tight drop-shadow">
              Joyeux Noël
            </p>
            <p className="text-xs text-[#bfe7f4] leading-snug mt-0.5 line-clamp-1">
              {cleanName
                ? `${cleanName} vous invite à découvrir son vœu`
                : 'Faites tourner le sapin 3D et accrochez votre vœu'}
            </p>
          </div>
        </div>
        <div className="px-3.5 py-2.5 border-t border-white/10">
          <p className="text-[11px] text-[#f6efe7]/65 line-clamp-2 leading-relaxed">
            {cleanName
              ? `${cleanName} vient d'accrocher son vœu sur notre sapin 3D ! Cliquez pour le lire et déposer le vôtre.`
              : "Faites tourner le sapin 3D pour lire les vœux accrochés et déposer le tien."}
          </p>
        </div>
      </div>

      {/* Contact-picker share buttons (same effortless flow for WhatsApp & Messenger) */}
      <div className="space-y-2.5 mt-auto">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleWhatsAppClick}
          className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#1d8db1] to-[#146c8a] text-white text-sm font-semibold shadow-[0_8px_24px_rgba(29,141,177,0.3)] hover:brightness-110 transition inline-flex items-center justify-center gap-2"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>Choisir un contact sur WhatsApp</span>
        </a>

        <a
          href="https://www.facebook.com/messages/"
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleMessengerClick}
          className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#b82c4b] via-[#775280] to-[#1d8db1] text-white text-sm font-semibold shadow-[0_8px_24px_rgba(184,44,75,0.26)] hover:brightness-110 transition inline-flex items-center justify-center gap-2"
        >
          <Send className="w-4 h-4 shrink-0" />
          <span>Choisir un contact sur Messenger</span>
        </a>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            disabled={isSharingImage}
            onClick={handleShareWithImage}
            className="py-2.5 px-3.5 rounded-xl border border-[#d94667]/45 bg-[#b82c4b]/14 text-[#ffdbe3] text-xs sm:text-sm font-medium hover:bg-[#b82c4b]/25 transition cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <ImageIcon className="w-4 h-4 shrink-0" />
            <span>{isSharingImage ? 'Préparation...' : "Partager avec l'image"}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyInvite}
            className="py-2.5 px-3.5 rounded-xl border border-[#2ca8cf]/40 bg-transparent text-[#7ad1ec] text-xs sm:text-sm font-medium hover:bg-[#1d8db1]/15 transition cursor-pointer inline-flex items-center justify-center gap-2"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 shrink-0" />
                <span>Lien copié</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 shrink-0" />
                <span>Copier l'invitation</span>
              </>
            )}
          </button>
        </div>

        <p className="text-[11px] text-[#f6efe7]/52 text-center leading-relaxed pt-1">
          Sur mobile, « Partager avec l'image » joint votre carte personnalisée. Sur ordinateur, elle est téléchargée avec le message copié.
        </p>
      </div>
    </div>
  );
}
