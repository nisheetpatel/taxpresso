// The ordinary assessment after tax at source (TOU, NOV), while something is open: what it is and
// what settles it, in words, for the chat and the dashboard's card, in Geneva and elsewhere. Never
// "your choice" or "final" before the documents and the answers settle it (packages/optimizer,
// tou.ts, says what is open).
import type { PayNeed, TouOpen } from '@taxpresso/optimizer';
import type { Text } from '@taxpresso/rules-ch';
import type { TouView } from './planning.js';
import type { PayQuestion, SourceTax } from './source-tax.js';

type Words = Required<Text>;
const NB = '\u00a0';
const w = (en: string, fr: string, de: string, it: string): Words => ({ en, fr, de, it });

/** Why a case that makes it compulsory is open, and who or what settles it. */
export function whyOpen(why: TouOpen, place: Text): Words {
  switch (why) {
    case 'not_published':
      return w(
        `Only the tax office can say whether yours counts: ask it (${place.en}).`,
        `Seule l’administration fiscale peut dire si cela compte pour vous${NB}: demandez-lui (${place.fr ?? place.en}).`,
        `Nur das Steueramt kann sagen, ob es bei dir zählt: Frag dort nach (${place.de ?? place.en}).`,
        `Solo l’ufficio delle imposte può dire se conta nel tuo caso: chiedi lì (${place.it ?? place.en}).`,
      );
    case 'home_value':
      return w(
        'You own a property, and its rental value or rent counts here. Its papers or your last tax assessment show it: once Taxpresso has it, this is settled.',
        `Vous possédez un bien immobilier, et sa valeur locative ou son loyer compte ici. Ses papiers ou votre dernière taxation l’indiquent${NB}: une fois ce montant donné à Taxpresso, la question est réglée.`,
        'Du besitzt eine Liegenschaft, und ihr Eigenmietwert oder ihre Miete zählt hier. Er steht in ihren Unterlagen oder in deiner letzten Veranlagung: Sobald Taxpresso ihn hat, ist das geklärt.',
        'Possiedi un immobile, e il suo valore locativo o l’affitto conta qui. Lo indicano i suoi documenti o la tua ultima tassazione: quando Taxpresso lo ha, la questione è risolta.',
      );
    case 'home_abroad':
      return w(
        'You own a property abroad. Whether it counts isn’t settled by what Taxpresso knows: ask the tax office.',
        `Vous possédez un bien immobilier à l’étranger. Ce que Taxpresso sait ne permet pas de dire s’il compte${NB}: demandez à l’administration fiscale.`,
        'Du besitzt eine Liegenschaft im Ausland. Ob sie zählt, lässt sich mit dem, was Taxpresso weiss, nicht sagen: Frag das Steueramt.',
        'Possiedi un immobile all’estero. Con ciò che Taxpresso sa non si può dire se conta: chiedi all’ufficio delle imposte.',
      );
    case 'property_wealth':
      return w(
        'Your property less your debts reaches this amount, before what the canton deducts from wealth: ask the tax office.',
        `Votre bien immobilier, moins vos dettes, atteint ce montant, avant ce que le canton déduit de la fortune${NB}: demandez à l’administration fiscale.`,
        'Deine Liegenschaft erreicht nach Abzug deiner Schulden diesen Betrag, vor den Abzügen des Kantons beim Vermögen: Frag das Steueramt.',
        'Il tuo immobile, tolti i debiti, raggiunge questo importo, prima di ciò che il Cantone deduce dalla sostanza: chiedi all’ufficio delle imposte.',
      );
    case 'own_work':
      return w(
        'You are self-employed, and that income isn’t taxed at source: it counts here. Ask the tax office, unless you know it reaches this amount.',
        `Vous avez une activité indépendante, et ce revenu n’est pas imposé à la source${NB}: il compte ici. Demandez à l’administration fiscale, sauf si vous savez qu’il atteint ce montant.`,
        'Du bist selbständig, und dieses Einkommen wird nicht an der Quelle besteuert: Es zählt hier. Frag das Steueramt, ausser du weisst, dass es diesen Betrag erreicht.',
        'Hai un’attività indipendente, e questo reddito non è tassato alla fonte: conta qui. Chiedi all’ufficio delle imposte, a meno che tu sappia che raggiunge questo importo.',
      );
    case 'one_off':
      return w(
        'You were taxed here for part of the year only. Monthly pay counts as if it went on for a full year, a bonus doesn’t: how much of your pay was a bonus decides this. Your salary certificate shows it (box 3).',
        `Vous n’êtes imposé ici que pour une partie de l’année. Le salaire mensuel est compté sur une année entière, un bonus non${NB}: tout dépend de la part de bonus dans votre salaire. Votre certificat de salaire l’indique (chiffre 3).`,
        'Du bist nur für einen Teil des Jahres hier steuerpflichtig. Der Monatslohn wird auf ein ganzes Jahr hochgerechnet, ein Bonus nicht: Entscheidend ist, wie viel deines Lohns ein Bonus war. Dein Lohnausweis zeigt es (Ziffer 3).',
        'Sei tassato qui solo per una parte dell’anno. Il salario mensile è riportato all’anno intero, un bonus no: dipende da quanto del tuo salario era un bonus. Lo indica il certificato di salario (cifra 3).',
      );
  }
}

/** What settles the tax withheld while how the pay came is open. */
export function whatSettles(needs: readonly PayNeed[]): Words {
  const months = needs.includes('months');
  const extra = needs.includes('extra_pay');
  if (months && extra) {
    return w(
      'Two short answers settle most of it: the months you work this year, and a 13th salary or a bonus.',
      `Deux réponses courtes règlent l’essentiel${NB}: les mois travaillés cette année, et un 13e salaire ou un bonus.`,
      'Zwei kurze Antworten klären das meiste: wie viele Monate du dieses Jahr arbeitest, und ob es einen 13. Monatslohn oder einen Bonus gibt.',
      'Due brevi risposte chiariscono quasi tutto: i mesi di lavoro di quest’anno, e una tredicesima o un bonus.',
    );
  }
  if (months) {
    return w(
      'One short answer settles it: how many months you work this year.',
      `Une réponse courte règle la question${NB}: le nombre de mois travaillés cette année.`,
      'Eine kurze Antwort klärt es: wie viele Monate du dieses Jahr arbeitest.',
      'Una breve risposta chiarisce tutto: quanti mesi lavori quest’anno.',
    );
  }
  if (extra) {
    return w(
      'One short answer settles most of it: whether you get a 13th salary or a bonus.',
      `Une réponse courte règle l’essentiel${NB}: recevez-vous un 13e salaire ou un bonus${NB}?`,
      'Eine kurze Antwort klärt das meiste: ob du einen 13. Monatslohn oder einen Bonus bekommst.',
      'Una breve risposta chiarisce quasi tutto: se ricevi una tredicesima o un bonus.',
    );
  }
  return w(
    'A bonus changes the rate of the tax taken at source. Your salary certificate shows the real figure (box 12).',
    'Un bonus change le taux de l’impôt retenu. Votre certificat de salaire indique le montant réel (chiffre 12).',
    'Ein Bonus verändert den Satz der abgezogenen Steuer. Dein Lohnausweis zeigt den genauen Betrag (Ziffer 12).',
    'Un bonus cambia l’aliquota dell’imposta trattenuta. Il certificato di salario indica l’importo reale (cifra 12).',
  );
}

const chf = (centimes: number) => `CHF ${Math.round(centimes / 100).toLocaleString('en-US')}`;
/** To the nearest CHF 10: an estimate. */
const about = (centimes: number) => chf(Math.round(centimes / 1000) * 1000);

/** Open, and yet the same side at both ends of the range: it pays, or it costs more, either way. */
export const eitherWay = (open: NonNullable<TouView['open']>): 'back' | 'more' | undefined =>
  open.lowCentimes >= 1000
    ? 'back'
    : open.highCentimes !== undefined && open.highCentimes <= -1000
      ? 'more'
      : undefined;

/** The range of the comparison, in English for the chat: never a verdict while it is open. */
export function openRange(open: NonNullable<TouView['open']>, short: string): string {
  const { lowCentimes: low, highCentimes: high } = open;
  if (low >= 1000) {
    return high === undefined
      ? `With ${short}: at least about ${about(low)} back`
      : `With ${short}: between about ${about(low)} and ${about(high)} back`;
  }
  if (high !== undefined && high <= -1000) {
    return `With ${short}: between about ${about(-high)} and ${about(-low)} more to pay`;
  }
  const side = (c: number) =>
    c >= 0 ? `about ${about(c)} back` : `about ${about(-c)} more to pay`;
  return high === undefined
    ? `Too close to call: ${side(low)} with ${short} if the pay was the same every month${open.needs.includes('months') ? ' all year' : ''}, and better than that otherwise`
    : `Too close to call: from ${side(low)} to ${side(high)} with ${short}`;
}

/** The last day to ask for it, in the chat's words: a date, or the day they deregister. */
export const touDay = (tou: TouView): string =>
  tou.deadlineOn === 'departure' ? DEREGISTER : tou.deadline;
export const DEREGISTER = 'the day they give notice of their departure (deregister)';

/** What is open while it may be compulsory, in the chat's words: one sentence each. */
export const openPoints = (tou: TouView, place: Text): string[] =>
  tou.reasons.flatMap((r) =>
    r.why && r.status === 'check'
      ? [
          `${whyOpen(r.why, place).en}${r.why === 'home_value' ? ' Ask for it, roughly (set_fact plan.property_rental_value, or plan.property_rent for a rent).' : ''}`,
        ]
      : [],
  );

/** The decision that holds: not asking for it only does while it is a choice, never a maybe. */
export const standing = (tou: TouView): TouView['decision'] =>
  tou.decision?.choice === 'request' || tou.mode === 'choice' ? tou.decision : undefined;

/** Said after a recorded decision that doesn't hold (standing). */
export const undecided = (tou: TouView): string =>
  tou.decision && !standing(tou)
    ? ' That was before what is open above: it settles nothing until that is.'
    : '';

/**
 * Where an open choice stands, for the next step: it may be compulsory (settle); how the pay came
 * decides whether it pays (open); by the estimate it only costs more, or gives nothing (costs_more).
 */
export type TouStanding = 'settle' | 'open' | 'costs_more';
export function touStanding(tou: TouView): TouStanding | undefined {
  if (tou.mode !== 'choice') return 'settle';
  if (tou.open) {
    const side = eitherWay(tou.open);
    return side === 'more' ? 'costs_more' : side === 'back' ? undefined : 'open';
  }
  return tou.differenceCentimes !== undefined && tou.differenceCentimes < 1000
    ? 'costs_more'
    : undefined;
}

/**
 * The deadline has passed while it may be compulsory: the tax withheld isn't the last word yet.
 * `short`: TOU, NOV.
 */
export function passedOpen(date: (lang: 'en' | 'fr' | 'de' | 'it') => string, short: string) {
  return w(
    `The deadline to ask for ${withArticle(short)} (${date('en')}) has passed. It may still be compulsory for you: ask the tax office.`,
    `Le délai pour demander la ${short} (${date('fr')}) est passé. Elle est peut-être quand même obligatoire pour vous${NB}: demandez à l’administration fiscale.`,
    `Die Frist für die ${short} (${date('de')}) ist vorbei. Vielleicht ist sie für dich trotzdem obligatorisch: Frag das Steueramt.`,
    `Il termine per chiedere la ${short} (${date('it')}) è passato. Forse è comunque obbligatoria per te: chiedi all’ufficio di tassazione.`,
  );
}
const withArticle = (short: string) => (short === 'TOU' ? short : `the ${short}`);

/** How the pay came: asked only while the choice is open and the answer can change it. */
export function payQuestionsOf(
  tou: TouView,
  st: SourceTax | undefined,
  person: 'p1' | 'p2',
): PayQuestion[] {
  const settled = tou.mode === 'in_place' || tou.mode === 'compulsory' || tou.deadlinePassed;
  // Whether it is compulsory can turn on it too, before any comparison.
  const gross = tou.reasons.some((r) => r.id === 'gross' && r.why === 'one_off');
  if (!tou.applies || settled || (tou.problem && !gross)) return [];
  return st?.people.find((x) => x.person === person)?.pay.ask ?? [];
}

const WHO = { p1: 'you', p2: 'your spouse or partner' } as const;
const withheldFrom = (p: { from: string; tariff?: string }) =>
  p.from === 'certificate'
    ? 'the documents (salary certificate box 12, benefits attestation)'
    : p.from === 'stated'
      ? 'what the user said'
      : `the ${p.tariff} tariff on the gross salary`;

/**
 * The comparison in the chat's words: the tax withheld, what the ordinary assessment gives back or
 * costs, a range while how the pay came is open, and what to ask then. `short`: TOU, NOV.
 */
export function comparisonText(tou: TouView, st: SourceTax | undefined, short: string): string[] {
  const lines: string[] = [];
  if (tou.withheld && (tou.differenceCentimes !== undefined || tou.open)) {
    lines.push(
      `- Tax withheld at source: ${chf(tou.withheld.totalCentimes)} (${tou.withheld.people.map((p) => `${WHO[p.person]} ${chf(p.centimes)} from ${withheldFrom(p)}`).join('; ')}).`,
    );
  }
  const planned = tou.plannedBuyInCentimes
    ? ` This counts the pension fund buy-in of ${chf(tou.plannedBuyInCentimes)} they plan, not paid yet: say so.`
    : '';
  if (tou.open) {
    const side = eitherWay(tou.open);
    const verdict = side
      ? `It ${side === 'back' ? 'gives something back' : 'costs more'} either way, by the estimate: only how much is open.`
      : "No verdict: say it is open, never that it pays or doesn't.";
    lines.push(
      `- ${openRange(tou.open, short)}.${planned} ${verdict} ${whatSettles(tou.open.needs).en}`,
    );
  } else if (tou.differenceCentimes !== undefined) {
    const d = tou.differenceCentimes;
    lines.push(
      `- With ${short}: about ${about(Math.abs(d))} ${d >= 0 ? 'back' : 'more to pay'}.${planned} Say it is an estimate.`,
    );
  }
  for (const person of ['p1', 'p2'] as const) {
    const pay = st?.people.find((x) => x.person === person)?.pay;
    const ask = payQuestionsOf(tou, st, person);
    const them = person === 'p1' ? 'they' : 'the spouse or partner';
    if (ask.includes('months') && pay?.months === undefined) {
      lines.push(
        `- Ask (short, one at a time): how many months ${them} work this year (set_fact plan.months_worked, person ${person}, 1 to 12).`,
      );
    }
    if (ask.includes('extra_pay') && pay?.extra === undefined) {
      lines.push(
        `- Ask: do ${them} get a 13th salary or a bonus, paid at once besides the monthly pay (set_fact plan.extra_pay, person ${person}: none, thirteenth, or bonus, with a 13th salary or not).`,
      );
    }
  }
  return lines;
}
