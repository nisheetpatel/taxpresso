// UI strings for the year switch (docs/design/tax-years.md), in the menu (three-pages.md).
// Second person, plain words (German: the informal "du"), official terms next to their gloss.
import type { Language } from './i18n';

const NB = '\u00a0';

const messages = {
  en: {
    label: 'Tax year',
    only: '{year} ({cantons} only)',
    openPlans: 'Open {plans} and its plans',
    paidNow:
      '{year} is over. What you pay now into pillar 3a or a pension fund counts for {plans}.',
    paid: 'Paid into pillar 3a in {year}: {amount}.',
    paidOf: 'Paid into pillar 3a in {year}, {who}: {amount}.',
    missed:
      'Paid less than you could into pillar 3a in {year}? It isn’t lost: you can make it up until {until}. First pay in the full amount of the year you’re in (OPP\u00a03, art.\u00a07a).',
  },
  fr: {
    label: 'Année fiscale',
    only: '{year} ({cantons} seulement)',
    openPlans: 'Ouvrir {plans} et ses plans',
    paidNow:
      'L’année {year} est terminée. Ce que vous versez maintenant au 3e pilier A ou à la caisse de pension compte pour {plans}.',
    paid: `Versé au 3e pilier A en {year}${NB}: {amount}.`,
    paidOf: `Versé au 3e pilier A en {year}, {who}${NB}: {amount}.`,
    missed: `Vous avez versé moins que possible au 3e pilier A en {year}${NB}? Ce n’est pas perdu${NB}: vous pouvez le rattraper jusqu’en {until}. Versez d’abord le maximum de l’année en cours (OPP\u00a03, art.\u00a07a).`,
  },
  de: {
    label: 'Steuerjahr',
    only: '{year} (nur {cantons})',
    openPlans: '{plans} und seine Pläne öffnen',
    paidNow:
      '{year} ist vorbei. Was du jetzt in die Säule 3a oder die Pensionskasse einzahlst, zählt für {plans}.',
    paid: '{year} in die Säule 3a eingezahlt: {amount}.',
    paidOf: '{year} in die Säule 3a eingezahlt, {who}: {amount}.',
    missed:
      'Im Jahr {year} weniger in die Säule 3a eingezahlt als möglich? Das ist nicht verloren: Du kannst es bis {until} nachholen. Zahle zuerst das Maximum des laufenden Jahres ein (BVV\u00a03, Art.\u00a07a).',
  },
  it: {
    label: 'Anno fiscale',
    only: '{year} (solo {cantons})',
    openPlans: 'Apri il {plans} e i suoi piani',
    paidNow:
      'Il {year} è finito. Quello che versi ora nel pilastro 3a o nella cassa pensione conta per il {plans}.',
    paid: 'Versato nel pilastro 3a nel {year}: {amount}.',
    paidOf: 'Versato nel pilastro 3a nel {year}, {who}: {amount}.',
    missed:
      'Nel {year} hai versato nel pilastro 3a meno del possibile? Non è perso: puoi recuperarlo fino al {until}. Versa prima il massimo dell’anno in corso (OPP\u00a03, art.\u00a07a).',
  },
} as const;

export type YearsMessageKey = keyof (typeof messages)['en'];

export function ty(
  lang: Language,
  key: YearsMessageKey,
  vars: Record<string, string | number> = {},
): string {
  return messages[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''));
}
