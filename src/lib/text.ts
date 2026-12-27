export type Lang = 'en' | 'pt';
export type Text = Record<Lang, string>;
/** Both languages side by side where they are used: `t('Copy', 'Copiar')`. */
export const translator = (lang: Lang) => (en: string, pt: string) => (lang === 'pt' ? pt : en);

export const DEVICE_NAMES: Record<string, Text> = {
  watch: { en: 'Watch', pt: 'Relógio' },
  phone: { en: 'Phone', pt: 'Celular' },
  fold: { en: 'Foldable', pt: 'Dobrável' },
  tablet: { en: 'Tablet', pt: 'Tablet' },
  laptop: { en: 'Laptop', pt: 'Notebook' },
  tv: { en: 'TV', pt: 'TV' },
};

/** An address inside the site. */
export const link = (path = '') => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path}`;
export const home = (lang: Lang) => link(lang === 'pt' ? 'pt/' : '');
