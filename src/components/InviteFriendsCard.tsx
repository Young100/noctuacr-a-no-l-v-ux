import React, { useMemo, useState } from 'react';
import { Check, Copy, MessageCircle, Send, Share2 } from 'lucide-react';
import { COUNTRY_CODES } from '../types/wish';

interface InviteFriendsCardProps {
  onNotify: (message: string) => void;
}

export function InviteFriendsCard({ onNotify }: InviteFriendsCardProps) {
  const [countryCode, setCountryCode] = useState('226');
  const [customCode, setCustomCode] = useState('');
  const [phone, setPhone] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return window.location.href.split('#')[0];
  }, []);

  const inviteText = `Joyeux Noël ! Je t'invite à faire tourner notre sapin 3D noctuacréa pour lire nos vœux et accrocher le tien sur un petit bout de papier : ${shareUrl}`;

  const effectiveCode = (countryCode || customCode).replace(/\D/g, '');
  const cleanPhone = phone.replace(/\D/g, '').replace(/^0+/, '');
  const isPhoneValid = effectiveCode.length >= 1 && cleanPhone.length >= 6;
  const whatsappUrl = isPhoneValid
    ? `https://wa.me/${effectiveCode}${cleanPhone}?text=${encodeURIComponent(inviteText)}`
    : '#';

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteText);
      setCopiedLink(true);
      onNotify("Message d'invitation copié dans le presse-papiers.");
      window.setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      onNotify('Copiez le lien depuis la barre d’adresse pour le partager.');
    }
  };

  const handleWhatsAppClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isPhoneValid) {
      e.preventDefault();
      onNotify("Vérifiez l'indicatif pays et le numéro WhatsApp.");
    }
  };

  const handleMessengerClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile) {
      e.preventDefault();
      window.location.href = `fb-messenger://share/?link=${encodeURIComponent(shareUrl)}`;
      window.setTimeout(() => {
        if (navigator.share) {
          navigator
            .share({
              title: 'Joyeux Noël — Le Sapin des Vœux',
              text: inviteText,
              url: shareUrl,
            })
            .catch(() => {});
        }
      }, 1100);
      return;
    }

    try {
      await navigator.clipboard.writeText(inviteText);
      onNotify('Message copié ! Choisissez votre ami(e) dans Messenger et collez-le.');
    } catch {
      onNotify('Choisissez votre contact dans Messenger et partagez le lien.');
    }
  };

  return (
    <div className="rounded-2xl border border-[#1d8db1]/30 bg-[#0c2135]/95 p-6 sm:p-7 shadow-[0_24px_50px_rgba(0,0,0,0.48)] flex flex-col">
      <div className="flex items-center gap-2.5 text-[#5bc3e2] mb-1.5">
        <Share2 className="w-5 h-5 shrink-0" />
        <h3 className="text-xl font-semibold text-[#f6efe7]">Inviter d'autres ami(e)s</h3>
      </div>
      <p className="text-sm text-[#f6efe7]/75 leading-relaxed mb-6">
        Partagez ce sapin interactif pour que vos proches viennent y déposer leur propre vœu de Noël.
      </p>

      <div className="space-y-4">
        <div>
          <label
            htmlFor="wa-country"
            className="block text-xs font-medium text-[#7ad1ec] tracking-wide mb-1.5"
          >
            WhatsApp — Indicatif pays et numéro
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-[146px_1fr] gap-2.5">
            <select
              id="wa-country"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-white/16 bg-[#071522] text-[#f6efe7] text-sm outline-none focus:border-[#2ca8cf] focus:ring-2 focus:ring-[#2ca8cf]/25 transition"
            >
              {COUNTRY_CODES.map((c) => (
                <option key={c.label} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              type="tel"
              id="wa-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ex : 70 12 34 56"
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/16 bg-[#071522] text-[#f6efe7] placeholder:text-[#f6efe7]/35 text-sm outline-none focus:border-[#2ca8cf] focus:ring-2 focus:ring-[#2ca8cf]/25 transition tabular-nums"
            />
          </div>
        </div>

        {countryCode === '' && (
          <div>
            <label
              htmlFor="wa-custom-code"
              className="block text-xs font-medium text-[#7ad1ec] tracking-wide mb-1.5"
            >
              Indicatif personnalisé (sans le +)
            </label>
            <input
              type="text"
              id="wa-custom-code"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
              placeholder="Ex : 237, 212..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/16 bg-[#071522] text-[#f6efe7] placeholder:text-[#f6efe7]/35 text-sm outline-none focus:border-[#2ca8cf] focus:ring-2 focus:ring-[#2ca8cf]/25 transition tabular-nums"
            />
          </div>
        )}

        <a
          href={whatsappUrl}
          target={isPhoneValid ? '_blank' : undefined}
          rel={isPhoneValid ? 'noopener noreferrer' : undefined}
          onClick={handleWhatsAppClick}
          className={`w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#1d8db1] to-[#146c8a] text-white text-sm font-semibold shadow-[0_8px_24px_rgba(29,141,177,0.3)] hover:brightness-110 transition inline-flex items-center justify-center gap-2 ${
            !isPhoneValid ? 'opacity-82' : ''
          }`}
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>Inviter sur WhatsApp</span>
        </a>
      </div>

      <div className="flex items-center gap-3 my-5 text-[11px] uppercase tracking-[0.16em] text-[#f6efe7]/45">
        <span className="flex-1 h-px bg-white/12" />
        <span>ou</span>
        <span className="flex-1 h-px bg-white/12" />
      </div>

      <div className="space-y-3 mt-auto">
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

        <button
          type="button"
          onClick={handleCopyInvite}
          className="w-full py-2.5 px-4 rounded-xl border border-[#2ca8cf]/40 bg-transparent text-[#7ad1ec] text-sm font-medium hover:bg-[#1d8db1]/15 transition cursor-pointer inline-flex items-center justify-center gap-2"
        >
          {copiedLink ? (
            <>
              <Check className="w-4 h-4 shrink-0" />
              <span>Invitation copiée</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 shrink-0" />
              <span>Copier le lien d'invitation</span>
            </>
          )}
        </button>

        <p className="text-xs text-[#f6efe7]/55 text-center leading-relaxed pt-1">
          Sur mobile, Messenger s'ouvre sur vos amis. Sur ordinateur, l'invitation est copiée avant l'ouverture.
        </p>
      </div>
    </div>
  );
}
