// What a shared link shows: one picture per page worth sharing, in every language; every other page
// shows the home page's. site/share/pictures.ts draws them.
import { ASK } from './ask.ts';
import { PLACES_COPY } from './communes.ts';
import { BASE_URL, copy, type Lang } from './content.ts';
import { DEMO } from './demo.ts';
import { MARRIED } from './married.ts';
import { PAYOUT_COPY } from './payout.ts';
import { THREE_A } from './three-a.ts';

export const SHARE_PAGES = [
  'home',
  '3a',
  'married',
  'communes',
  'payout',
  'source-tax',
  'demo',
] as const;
export type SharePage = (typeof SHARE_PAGES)[number];
/** What Facebook, WhatsApp, LinkedIn and X all show whole. */
export const SHARE_SIZE = { width: 1200, height: 630 } as const;

const host = BASE_URL.replace(/^https:\/\/(www\.)?/, '');

export const SHARE: Record<SharePage, (lang: Lang) => { title: string; address: string }> = {
  home: (lang) => ({ title: copy[lang].tagline, address: host }),
  '3a': (lang) => ({ title: THREE_A[lang].title, address: `${host}/3a` }),
  married: (lang) => ({ title: MARRIED[lang].title, address: `${host}/married` }),
  communes: (lang) => ({ title: PLACES_COPY[lang].title, address: `${host}/communes` }),
  payout: (lang) => ({ title: PAYOUT_COPY[lang].title, address: `${host}/payout` }),
  'source-tax': (lang) => ({ title: ASK[lang].title, address: `${host}/source-tax` }),
  demo: (lang) => ({ title: DEMO[lang].title, address: `${host}/demo` }),
};

export const sharePath = (page: SharePage, lang: Lang) => `/share/${page}-${lang}.png`;
