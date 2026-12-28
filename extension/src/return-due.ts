// When the return is due: what everybody asks first. Said on "File" and to the assistant from the
// moment the canton is known, and among the facts of "About you" once the year is over. Only what
// the canton's documents say (rules-ch, filing-deadline.ts): the day, last year's day where this
// year's isn't out, or that it is printed on the return.
import { dayText } from '@taxpresso/questionnaire';
import { filingDeadline, type SupportedCanton, type Text } from '@taxpresso/rules-ch';
import { movedKind } from './moved.js';
import { touOptional, touView } from './planning.js';
import type { Workspace } from './workspace.js';

type Four = Required<Text>;

export interface ReturnDueFact {
  id: 'return_due';
  text: Four;
  why?: Four;
  source: string;
}

const NB = '\u00a0';

/** The canton's own word for more time, as its documents write it. */
const MORE_TIME: Readonly<Record<SupportedCanton, string>> = {
  GE: 'prolongation du délai',
  VD: 'demande de délai',
  FR: 'prolongation de délai',
  ZH: 'Fristerstreckung',
  BE: 'Fristverlängerung',
  AG: 'Fristverlängerung',
  ZG: 'Fristerstreckung',
  BS: 'Fristerstreckung',
  BL: 'Fristerstreckung',
  SG: 'Fristverlängerung',
  LU: 'Fristerstreckung',
  TI: 'proroga',
  JU: 'prolongation de délai',
  NE: 'prolongation de délai',
  VS: 'prolongation de délai',
  SO: 'Fristerstreckung',
  TG: 'Fristerstreckung',
};

/** The French word is a noun to ask for: "demandez une prolongation". */
const A_NOUN: ReadonlySet<SupportedCanton> = new Set(['GE', 'FR', 'JU', 'NE', 'VS']);

/** What a canton gives by itself, from the document that gives its day. */
const GIVEN: Partial<Record<SupportedCanton, Four>> = {
  // ju-2025-guide-general p. 8
  JU: {
    en: 'For 2025, Jura took returns until 30 June, or until 31 July if sent online, without a request for more time.',
    fr: 'Pour 2025, le canton du Jura acceptait les déclarations jusqu’au 30 juin, ou jusqu’au 31 juillet par internet, sans demande de prolongation.',
    de: 'Für 2025 nahm der Jura Steuererklärungen ohne Gesuch bis am 30. Juni an, online bis am 31. Juli.',
    it: 'Per il 2025 il Giura accettava le dichiarazioni fino al 30 giugno, o fino al 31 luglio online, senza richiesta di proroga.',
  },
  VD: {
    en: 'For 2025, Vaud took returns until 30 June without a request for more time.',
    fr: 'Pour 2025, le canton de Vaud acceptait les déclarations jusqu’au 30 juin sans demande de délai.',
    de: 'Für 2025 nahm die Waadt Steuererklärungen ohne Gesuch bis am 30. Juni an.',
    it: 'Per il 2025 il Canton Vaud accettava le dichiarazioni fino al 30 giugno senza richiesta di proroga.',
  },
  BL: {
    en: 'Basel-Landschaft then gives two more months by itself, for free.',
    fr: 'Bâle-Campagne accorde ensuite deux mois de plus, sans demande et sans frais.',
    de: 'Baselland gewährt danach automatisch und kostenlos zwei weitere Monate.',
    it: 'Basilea Campagna concede poi altri due mesi, senza richiesta e gratis.',
  },
  // vs-2025-guide-declaration p. 8: "le paiement seul suffit".
  VS: {
    en: 'If you need longer, pay the CHF 20 fee before then with the payment slip that comes with your return: that is enough (prolongation de délai). You then have until 31 July as a rule, or 31 October if you are mainly self-employed.',
    fr: `S’il vous faut plus de temps, payez avant cette date l’émolument de 20 francs avec le bulletin de versement joint à votre déclaration${NB}: ce paiement suffit (prolongation de délai). Vous avez alors en principe jusqu’au 31 juillet, ou jusqu’au 31 octobre avec une activité indépendante principale.`,
    de: 'Brauchst du länger, bezahl vorher die Gebühr von 20 Franken mit dem Einzahlungsschein, der deiner Steuererklärung beiliegt: Das genügt (prolongation de délai). Du hast dann in der Regel Zeit bis am 31. Juli, oder bis am 31. Oktober, wenn du hauptberuflich selbständig bist.',
    it: 'Se ti serve più tempo, paga prima di quella data la tassa di 20 franchi con la polizza di versamento allegata alla dichiarazione: basta questo (prolongation de délai). Hai poi di regola tempo fino al 31 luglio, o fino al 31 ottobre se sei soprattutto indipendente.',
  },
  // so-2026-law-vollzugsverordnung § 52 Abs. 1 and 2 (p. 14): free up to a day the office sets.
  SO: {
    en: 'If you need longer, ask the cantonal tax office before then, in writing and with your reason (Fristerstreckung). A long extension costs CHF 30.',
    fr: 'S’il vous faut plus de temps, demandez-le avant cette date à l’office cantonal des impôts, par écrit et avec votre motif (Fristerstreckung). Une longue prolongation coûte 30 francs.',
    de: 'Brauchst du länger, verlang beim Kantonalen Steueramt vorher schriftlich und mit Begründung mehr Zeit (Fristerstreckung). Eine lange Fristerstreckung kostet 30 Franken.',
    it: 'Se ti serve più tempo, chiedilo prima di quella data all’ufficio cantonale delle imposte, per scritto e con il motivo (Fristerstreckung). Una proroga lunga costa 30 franchi.',
  },
  // tg-na-stp-155-2-fristerstreckung (1.); the first request is free (StV § 39b).
  TG: {
    en: 'If you need longer, ask your commune’s tax office (Gemeindesteueramt) before then (Fristerstreckung): a first request is free and as a rule granted, until 30 September at the latest.',
    fr: `S’il vous faut plus de temps, demandez-le avant cette date à l’office des impôts de votre commune (Gemeindesteueramt; Fristerstreckung)${NB}: une première demande est gratuite et en principe acceptée, jusqu’au 30 septembre au plus tard.`,
    de: 'Brauchst du länger, verlang vorher beim Gemeindesteueramt eine Fristerstreckung: Ein erstes Gesuch ist gratis und wird in der Regel bewilligt, längstens bis am 30. September.',
    it: 'Se ti serve più tempo, chiedilo prima di quella data all’ufficio delle imposte del tuo Comune (Gemeindesteueramt; Fristerstreckung): una prima richiesta è gratuita e di regola accolta, al massimo fino al 30 settembre.',
  },
};

/** Where the documents give neither a day nor say it is printed on the return: what they do say. */
const AS_A_RULE: Partial<Record<SupportedCanton, (year: number) => Four>> = {
  // so-2026-law-vollzugsverordnung § 52 Abs. 1 (p. 14): "in der Regel [...] 30 Tage".
  SO: (y) => ({
    en: `As a rule you have 30 days to file your ${y} return from when Solothurn asks you for it: see the letter or the form it sends you.`,
    fr: `En règle générale, vous avez 30 jours pour rendre votre déclaration ${y} dès que Soleure vous la demande${NB}: regardez la lettre ou le formulaire qu’il vous envoie.`,
    de: `In der Regel hast du 30 Tage Zeit für deine Steuererklärung ${y}, ab der Aufforderung des Kantons Solothurn: Schau auf den Brief oder das Formular, das er dir schickt.`,
    it: `Di regola hai 30 giorni per consegnare la dichiarazione ${y} da quando Soletta te la chiede: guarda la lettera o il modulo che ti manda.`,
  }),
};

const GENEVA_WHY: Four = {
  en: 'It is the general date in the Geneva guide; the letter that came with your declaration gives yours. More time is asked for on ge.ch or by phone, for a fee.',
  fr: `C’est la date générale du guide genevois${NB}; celle qui vous concerne est sur la lettre reçue avec votre déclaration. La prolongation se demande sur ge.ch ou par téléphone, contre un émolument.`,
  de: 'Das ist das allgemeine Datum im Genfer Leitfaden; deines steht im Brief, den du zur Steuererklärung bekommen hast. Mehr Zeit verlangst du auf ge.ch oder telefonisch, gegen eine Gebühr.',
  it: 'È la data generale della guida ginevrina; la tua è sulla lettera ricevuta con la dichiarazione. Più tempo si chiede su ge.ch o per telefono, a pagamento.',
};

/** Taxed at source, there is a return only when it is compulsory or asked for: until we know. */
const AT_SOURCE: Four = {
  en: 'If tax is taken from your pay at source (with a B or L permit, for example), you may have no return to file: Taxpresso tells you once it knows your permit.',
  fr: `Si l’impôt est retenu à la source sur votre salaire (avec un permis B ou L, par exemple), vous n’avez peut-être pas de déclaration à rendre${NB}: Taxpresso vous le dit dès qu’il connaît votre permis.`,
  de: 'Wird dir die Steuer an der Quelle vom Lohn abgezogen (zum Beispiel mit Ausweis B oder L), musst du vielleicht gar keine Steuererklärung einreichen: Taxpresso sagt es dir, sobald dein Ausweis bekannt ist.',
  it: 'Se l’imposta è trattenuta alla fonte dal tuo salario (per esempio con un permesso B o L), forse non devi consegnare una dichiarazione: Taxpresso te lo dice appena conosce il tuo permesso.',
};

/** When this return is, or was, due. Nothing without a canton. */
export function returnDue(ws: Workspace): ReturnDueFact | undefined {
  const canton = ws.canton().canton?.code;
  if (!canton) return undefined;
  const { answers, slots, waiting } = ws.snapshot();
  const moved = movedKind(answers.get('profile.moved|household'));
  // Leaving Switzerland, it is due before they leave (./part-year.ts says so).
  if (moved === 'departure') return undefined;
  // Taxed at source and free to ask for a return or not: none is due (the plans say how to ask).
  if (touOptional(touView(ws))) return undefined;
  const permitOpen = [...slots, ...waiting].some(
    (s) => s.question.key === 'profile.residence' && s.value === undefined,
  );
  const y = ws.taxYear;
  const due = filingDeadline(canton, y, {
    arrival: moved === 'arrival',
    selfEmployed: ['p1', 'p2'].some((p) => {
      const from = answers.get(`profile.income_sources|${p}`);
      return Array.isArray(from) && from.includes('self_employment');
    }),
  });
  const term = MORE_TIME[canton];
  const longer: Four = {
    en: `If you need longer, ask for more time before then (${term}).`,
    fr: A_NOUN.has(canton)
      ? `S’il vous faut plus de temps, demandez une ${term} avant cette date.`
      : `S’il vous faut plus de temps, demandez-le avant cette date (${term}).`,
    de: `Brauchst du länger, verlang vorher mehr Zeit (${term}).`,
    it: `Se ti serve più tempo, chiedilo prima di quella data (${term}).`,
  };
  const days = due.date
    ? {
        en: dayText(due.date, 'en'),
        fr: dayText(due.date, 'fr'),
        de: dayText(due.date, 'de'),
        it: dayText(due.date, 'it'),
      }
    : undefined;
  let text: Four;
  if (!days) {
    text = join(
      moved === 'arrival'
        ? {
            en: `The day your ${y} return is due is in the letter that asks you for it.`,
            fr: `Le délai de votre déclaration ${y} est dans la lettre qui vous la demande.`,
            de: `Die Frist für deine Steuererklärung ${y} steht im Brief, der dich dazu auffordert.`,
            it: `Il termine della tua dichiarazione ${y} è nella lettera che te la chiede.`,
          }
        : (AS_A_RULE[canton]?.(y) ?? {
            en: `The day your ${y} return is due is printed on it.`,
            fr: `Le délai de votre déclaration ${y} est imprimé dessus.`,
            de: `Die Frist für deine Steuererklärung ${y} ist darauf gedruckt.`,
            it: `Il termine della tua dichiarazione ${y} è stampato sul modulo.`,
          }),
      GIVEN[canton] ?? longer,
    );
  } else if (ws.today() > due.date!) {
    const about = due.kind === 'last_known';
    text = {
      en: `Your ${y} return was due ${about ? 'around' : 'by'} ${days.en}, unless you asked for more time (${term}). If you haven’t sent it, send it as soon as it is ready.`,
      fr: `Votre déclaration ${y} était à rendre ${about ? 'vers le' : 'jusqu’au'} ${days.fr}, sauf si vous avez demandé plus de temps (${term}). Si elle n’est pas partie, envoyez-la dès qu’elle est prête.`,
      de: `Deine Steuererklärung ${y} war ${about ? 'um den' : 'bis am'} ${days.de} fällig, ausser du hast mehr Zeit verlangt (${term}). Falls du sie noch nicht eingereicht hast, reich sie ein, sobald sie fertig ist.`,
      it: `La tua dichiarazione ${y} andava consegnata ${about ? 'intorno al' : 'entro il'} ${days.it}, a meno che tu abbia chiesto più tempo (${term}). Se non l’hai ancora inviata, inviala appena è pronta.`,
    };
  } else if (due.kind === 'last_known') {
    text = join(
      {
        en: `Your ${y} return is due around ${days.en}: that was the day for ${due.of}. If your return shows another date, that one counts.`,
        fr: `Votre déclaration ${y} est à rendre vers le ${days.fr}${NB}: c’était le délai pour ${due.of}. Si votre déclaration indique une autre date, c’est elle qui compte.`,
        de: `Deine Steuererklärung ${y} ist um den ${days.de} fällig: So war es für ${due.of}. Steht auf deiner Steuererklärung ein anderes Datum, gilt dieses.`,
        it: `La tua dichiarazione ${y} va consegnata intorno al ${days.it}: era il termine per il ${due.of}. Se sulla tua dichiarazione c’è un’altra data, vale quella.`,
      },
      GIVEN[canton] ?? longer,
    );
  } else {
    text = join(
      {
        en: `Your ${y} return is due by ${days.en}.`,
        fr: `Votre déclaration ${y} est à rendre jusqu’au ${days.fr}.`,
        de: `Deine Steuererklärung ${y} ist bis am ${days.de} fällig.`,
        it: `La tua dichiarazione ${y} va consegnata entro il ${days.it}.`,
      },
      GIVEN[canton] ?? longer,
    );
  }
  return {
    id: 'return_due',
    text: permitOpen ? join(text, AT_SOURCE) : text,
    ...(canton === 'GE' ? { why: GENEVA_WHY } : {}),
    source: due.source,
  };
}

/** Among the facts of "About you", once the year is over. */
export function returnDueFacts(ws: Workspace): ReturnDueFact[] {
  const due = ws.yearOver() ? returnDue(ws) : undefined;
  return due ? [due] : [];
}

const join = (a: Four, b: Four): Four => ({
  en: `${a.en} ${b.en}`,
  fr: `${a.fr} ${b.fr}`,
  de: `${a.de} ${b.de}`,
  it: `${a.it} ${b.it}`,
});
