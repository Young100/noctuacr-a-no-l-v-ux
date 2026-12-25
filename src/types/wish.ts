export type PaperTheme = 'cream' | 'kraft' | 'crimson' | 'pine';

export interface WishNote {
  id: string;
  author: string;
  message: string;
  theme: PaperTheme;
  isDefault?: boolean;
  createdAtMs?: number;
}

export const PAPER_THEMES: {
  id: PaperTheme;
  label: string;
  swatchClass: string;
  textClass: string;
}[] = [
  { id: 'cream', label: 'Crème', swatchClass: 'bg-[#f4e9dc]', textClass: 'text-[#162432]' },
  { id: 'kraft', label: 'Kraft', swatchClass: 'bg-[#d6ae7b]', textClass: 'text-[#2c1d0e]' },
  { id: 'crimson', label: 'Rouge', swatchClass: 'bg-[#b82c4b]', textClass: 'text-[#fff5f7]' },
  { id: 'pine', label: 'Noctua', swatchClass: 'bg-[#1d7b9b]', textClass: 'text-[#f4fafe]' },
];

export const WISH_LIMITS = {
  AUTHOR_MAX: 28,
  MESSAGE_MAX: 180,
} as const;

export const DEFAULT_WISHES: WishNote[] = [
  {
    id: 'default-abdoulaye',
    author: 'Abdoulaye OUATTARA',
    message:
      "Joyeux Noël à tous ! Que cette fête illumine vos cœurs de paix, de santé et de réussite pour la nouvelle année. Merci de faire partie de l'aventure.",
    theme: 'cream',
    isDefault: true,
  },
  {
    id: 'default-aminata',
    author: 'Aminata',
    message:
      "Joyeux Noël la team ! Que cette fin d'année nous apporte mille éclats de rire et de beaux projets ensemble.",
    theme: 'pine',
    isDefault: true,
  },
  {
    id: 'default-moussa',
    author: 'Moussa',
    message:
      "Paix, santé et réussite à chacun d'entre vous. Merci d'être des amis en or toute l'année !",
    theme: 'kraft',
    isDefault: true,
  },
  {
    id: 'default-chloe',
    author: 'Chloé',
    message:
      'Que la magie de Noël illumine vos foyers et réchauffe vos cœurs. Profitez bien de vos proches !',
    theme: 'crimson',
    isDefault: true,
  },
  {
    id: 'default-yacouba',
    author: 'Yacouba',
    message:
      "Un immense Joyeux Noël ! Hâte qu'on se retrouve bientôt pour fêter la nouvelle année comme il se doit.",
    theme: 'pine',
    isDefault: true,
  },
  {
    id: 'default-fatou',
    author: 'Fatou',
    message:
      'Douceur, lumière et bonheur infini sous le sapin pour vous tous mes ami(e)s chéri(e)s ✨',
    theme: 'cream',
    isDefault: true,
  },
];

export const COUNTRY_CODES = [
  { code: '226', label: 'BF (+226)' },
  { code: '225', label: 'CI (+225)' },
  { code: '221', label: 'SN (+221)' },
  { code: '223', label: 'ML (+223)' },
  { code: '228', label: 'TG (+228)' },
  { code: '229', label: 'BJ (+229)' },
  { code: '227', label: 'NE (+227)' },
  { code: '33', label: 'FR (+33)' },
  { code: '32', label: 'BE (+32)' },
  { code: '41', label: 'CH (+41)' },
  { code: '1', label: 'CA / US (+1)' },
  { code: '', label: 'Autre indicatif...' },
];
