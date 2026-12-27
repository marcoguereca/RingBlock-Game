// Las formas de entrar de fuera y los navegadores donde Google no deja.
export type Provider = 'google' | 'github';

/** El navegador que abre una aplicación por dentro (Instagram, Facebook, TikTok). */
export const inAppBrowser = (agent: string): boolean => /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview/i.test(agent);
