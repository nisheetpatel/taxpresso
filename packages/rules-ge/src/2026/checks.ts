// Consistency checks across documents (SPEC.md section 5.8): deterministic rules over the ledger
// and the document details, never a model. Derived on every read, never stored; only the user's
// note that settles one is stored (key check.note, instance = the check id).
import type { Fact, Owner, VaultDocument } from '@taxpresso/ledger';
import { PILLAR3A_2026_FACTS, type Text, type TextLang, dayIn } from '@taxpresso/rules-ch';

export type { Text };

export type CheckRule =
  'other_year' | 'pillar3a_year' | 'salary_period' | 'replacement_in_salary' | 'duplicate';

export interface ConsistencyCheck {
  /** Stable while the documents don't change, e.g. "other_year:d_1a2b3c4d5e6f". */
  id: string;
  rule: CheckRule;
  /** The documents involved, by id. */
  documents: string[];
  person?: Owner;
  title: Text;
  /** What Taxpresso saw. */
  detail: Text;
  /** What the user can do. */
  todo: Text;
  /** Official source for the rule, when one is involved. */
  source?: string;
  /** Set once the user settled it with a note. */
  resolved?: { note: string; at: string };
}

export interface CheckInput {
  taxYear: number;
  /** Documents that count: replaced ones are left out by the caller. */
  documents: readonly VaultDocument[];
  /** The ledger's current view. */
  facts: readonly Fact[];
}

const WAGE_GUIDE = 'std-lohnausweis-wegleitung-2026-fr';
const MOVED_DURING_YEAR = new Set(['from_other_canton', 'from_abroad', 'leaving_switzerland']);
/** Values that tell two documents of the same kind and issuer apart. */
const SUBJECT_KEYS = ['assessment.tax', 'replacement.type', 'pension.type'];

/** 123456 -> "CHF 1'234.56", the Swiss way of writing it in both languages. */
export function formatChf(centimes: number): string {
  const abs = Math.abs(centimes);
  const francs = String(Math.trunc(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '’');
  return `${centimes < 0 ? '-' : ''}CHF ${francs}.${String(abs % 100).padStart(2, '0')}`;
}

/** Issuer names compared without case, accents, spaces or punctuation. */
export function sameIssuer(a: string | undefined, b: string | undefined): boolean {
  const norm = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  return !!a && !!b && norm(a) !== '' && norm(a) === norm(b);
}

/** The year a document is for, when it is clearly not `year`: from its tax year, else its period. */
function otherYear(doc: VaultDocument, year: number): number | undefined {
  if (doc.taxYear !== undefined) return doc.taxYear !== year ? doc.taxYear : undefined;
  if (doc.periodFrom && doc.periodTo) {
    if (doc.periodTo < `${year}-01-01` || doc.periodFrom > `${year}-12-31`) {
      return Number(doc.periodFrom.slice(0, 4));
    }
  }
  return undefined;
}

const quoted = (name: string, lang: TextLang) =>
  ({ en: `“${name}”`, fr: `«\u00a0${name}\u00a0»`, de: `«${name}»`, it: `«${name}»` })[lang];

/** Whether the periods together cover every day from `start` to `end`. */
function coversPeriod(
  periods: { from: string; to: string }[],
  start: string,
  end: string,
): boolean {
  const sorted = [...periods].sort((a, b) => a.from.localeCompare(b.from));
  let reached = start;
  for (const p of sorted) {
    if (p.from > reached) return false;
    // The next day after p.to is still covered when the next period starts then.
    const next = new Date(`${p.to}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    const after = next.toISOString().slice(0, 10);
    if (after > reached) reached = after;
    if (reached > end) return true;
  }
  return false;
}

/**
 * Where "only payments made in the year count" is written, by tax year (docs/design/tax-years.md):
 * the year's federal instructions, or for 2025 (whose are not in the library) the 2025 guide,
 * "les cotisations ou versements effectués en 2025".
 */
const PAID_IN_YEAR: Readonly<Record<number, string>> = {
  2025: 'ge-2025-guide-declaration-pp p. 18',
  2026: PILLAR3A_2026_FACTS.paidInYearOnly,
};

export function consistencyChecks({ taxYear, documents, facts }: CheckInput): ConsistencyCheck[] {
  const Y = taxYear;
  const value = (key: string, docId: string, person?: Owner) =>
    facts.find(
      (f) => f.key === key && f.instance === docId && (person === undefined || f.person === person),
    )?.value;
  const docFacts = (key: string, docId: string) =>
    facts.filter((f) => f.key === key && f.instance === docId);
  const name = (doc: VaultDocument, lang: TextLang) => quoted(doc.filename, lang);
  const checks: ConsistencyCheck[] = [];

  // 1 and 5. A document for another tax year; a pillar 3a attestation for another year.
  for (const doc of documents) {
    if (doc.kind === 'prior_declaration') continue; // last year's declaration, by design
    // Last year's assessment (avis de taxation) too: "Last year, reviewed" reads it, and it is
    // what a new user often has first (docs/design/simple.md).
    if (doc.kind === 'tax_assessment' && doc.taxYear === Y - 1) continue;
    const year = otherYear(doc, Y);
    if (year === undefined) continue;
    if (doc.kind === 'pillar3a_attestation') {
      checks.push({
        id: `pillar3a_year:${doc.id}`,
        rule: 'pillar3a_year',
        documents: [doc.id],
        ...(doc.person ? { person: doc.person } : {}),
        title: {
          en: 'A pillar 3a attestation for another year',
          fr: 'Une attestation 3e pilier A d’une autre année',
          de: 'Eine Bescheinigung der Säule 3a für ein anderes Jahr',
          it: 'Un’attestazione del pilastro 3a di un altro anno',
        },
        detail: {
          en: `${name(doc, 'en')} is for ${year}. Only payments made in ${Y} count for your ${Y} return.`,
          fr: `${name(doc, 'fr')} concerne ${year}. Seuls les versements faits en ${Y} comptent pour votre déclaration ${Y}.`,
          de: `${name(doc, 'de')} betrifft ${year}. Nur Einzahlungen im Jahr ${Y} zählen für deine Steuererklärung ${Y}.`,
          it: `${name(doc, 'it')} riguarda il ${year}. Solo i versamenti fatti nel ${Y} contano per la tua dichiarazione ${Y}.`,
        },
        todo: {
          en: `Ask your bank or insurer for the ${Y} attestation and add it instead. If you keep this one on purpose, say why in a short note.`,
          fr: `Demandez l’attestation ${Y} à votre banque ou assurance et ajoutez-la à la place. Si vous gardez celle-ci exprès, dites pourquoi en une courte remarque.`,
          de: `Verlange bei deiner Bank oder Versicherung die Bescheinigung ${Y} und füge stattdessen diese hinzu. Wenn du die vorhandene absichtlich behältst, begründe es in einer kurzen Notiz.`,
          it: `Chiedi alla tua banca o assicurazione l’attestazione ${Y} e aggiungi quella. Se tieni questa di proposito, spiega perché in una breve nota.`,
        },
        ...(PAID_IN_YEAR[Y] ? { source: PAID_IN_YEAR[Y] } : {}),
      });
      continue;
    }
    checks.push({
      id: `other_year:${doc.id}`,
      rule: 'other_year',
      documents: [doc.id],
      ...(doc.person ? { person: doc.person } : {}),
      title: {
        en: 'A document for another year',
        fr: 'Un document d’une autre année',
        de: 'Ein Dokument für ein anderes Jahr',
        it: 'Un documento di un altro anno',
      },
      detail: {
        en: `${name(doc, 'en')} is for ${year}, not ${Y}.`,
        fr: `${name(doc, 'fr')} concerne ${year}, pas ${Y}.`,
        de: `${name(doc, 'de')} betrifft ${year}, nicht ${Y}.`,
        it: `${name(doc, 'it')} riguarda il ${year}, non il ${Y}.`,
      },
      todo: {
        en: `Replace it with the ${Y} version. If you keep it on purpose, say why in a short note.`,
        fr: `Remplacez-le par la version ${Y}. Si vous le gardez exprès, dites pourquoi en une courte remarque.`,
        de: `Ersetze es durch die Version ${Y}. Wenn du es absichtlich behältst, begründe es in einer kurzen Notiz.`,
        it: `Sostituiscilo con la versione ${Y}. Se lo tieni di proposito, spiega perché in una breve nota.`,
      },
    });
  }

  // 2. A salary certificate that doesn't cover the year, with no reason given. In a year of
  // arrival from abroad or of departure abroad whose day is known, the period that counts is the
  // time in Switzerland (ge-2025-guide-declaration-pp p. 53 and 54): a certificate from the day of
  // arrival, or to the day of departure, is what is expected.
  const moved = facts.find((f) => f.key === 'profile.moved' && f.person === 'household')?.value;
  const salaryDocs = documents.filter(
    (d) => d.kind === 'salary_certificate' && otherYear(d, Y) === undefined,
  );
  const dayOf = (key: string, person: VaultDocument['person']) =>
    facts.find(
      (f) =>
        f.key === key &&
        (f.person === person || (person === undefined && f.person === 'p1')) &&
        f.status !== 'extracted' &&
        typeof f.value === 'string',
    )?.value as string | undefined;
  const stay = (person: VaultDocument['person']): { start: string; end: string } | undefined => {
    if (moved === 'from_abroad') {
      const day = dayOf('profile.arrival_date', person);
      return day ? { start: day, end: `${Y}-12-31` } : undefined;
    }
    if (moved === 'leaving_switzerland') {
      const day = dayOf('profile.departure_date', person);
      return day ? { start: `${Y}-01-01`, end: day } : undefined;
    }
    return { start: `${Y}-01-01`, end: `${Y}-12-31` };
  };
  const partYear = moved === 'from_abroad' || moved === 'leaving_switzerland';
  if (!MOVED_DURING_YEAR.has(String(moved)) || partYear) {
    for (const doc of salaryDocs) {
      if (!doc.periodFrom || !doc.periodTo) continue;
      const here = stay(doc.person);
      // An arrival or a departure whose day isn't known yet: nothing to compare with.
      if (!here) continue;
      if (coversPeriod([{ from: doc.periodFrom, to: doc.periodTo }], here.start, here.end)) {
        continue;
      }
      // Changed jobs, or had benefits in between: together the documents cover the year.
      const together = documents
        .filter(
          (d) =>
            (d.kind === 'salary_certificate' || d.kind === 'replacement_income_certificate') &&
            d.person === doc.person &&
            d.periodFrom &&
            d.periodTo,
        )
        .map((d) => ({ from: d.periodFrom!, to: d.periodTo! }));
      if (coversPeriod(together, here.start, here.end)) continue;
      checks.push({
        id: `salary_period:${doc.id}`,
        rule: 'salary_period',
        documents: [doc.id],
        ...(doc.person ? { person: doc.person } : {}),
        title: {
          en: 'A salary certificate for part of the year',
          fr: 'Un certificat de salaire pour une partie de l’année',
          de: 'Ein Lohnausweis für einen Teil des Jahres',
          it: 'Un certificato di salario per una parte dell’anno',
        },
        detail: partYear
          ? {
              en: `${name(doc, 'en')} covers ${dayIn(doc.periodFrom, 'en')} to ${dayIn(doc.periodTo, 'en')}, not your whole time in Switzerland in ${Y} (${dayIn(here.start, 'en')} to ${dayIn(here.end, 'en')}).`,
              fr: `${name(doc, 'fr')} couvre du ${dayIn(doc.periodFrom, 'fr')} au ${dayIn(doc.periodTo, 'fr')}, pas toute votre période en Suisse en ${Y} (du ${dayIn(here.start, 'fr')} au ${dayIn(here.end, 'fr')}).`,
              de: `${name(doc, 'de')} umfasst die Zeit vom ${dayIn(doc.periodFrom, 'de')} bis ${dayIn(doc.periodTo, 'de')}, nicht deine ganze Zeit in der Schweiz im Jahr ${Y} (${dayIn(here.start, 'de')} bis ${dayIn(here.end, 'de')}).`,
              it: `${name(doc, 'it')} copre il periodo dal ${dayIn(doc.periodFrom, 'it')} al ${dayIn(doc.periodTo, 'it')}, non tutto il tuo periodo in Svizzera nel ${Y} (dal ${dayIn(here.start, 'it')} al ${dayIn(here.end, 'it')}).`,
            }
          : {
              en: `${name(doc, 'en')} covers ${dayIn(doc.periodFrom, 'en')} to ${dayIn(doc.periodTo, 'en')}, not the whole of ${Y}.`,
              fr: `${name(doc, 'fr')} couvre du ${dayIn(doc.periodFrom, 'fr')} au ${dayIn(doc.periodTo, 'fr')}, pas toute l’année ${Y}.`,
              de: `${name(doc, 'de')} umfasst die Zeit vom ${dayIn(doc.periodFrom, 'de')} bis ${dayIn(doc.periodTo, 'de')}, nicht das ganze Jahr ${Y}.`,
              it: `${name(doc, 'it')} copre il periodo dal ${dayIn(doc.periodFrom, 'it')} al ${dayIn(doc.periodTo, 'it')}, non tutto il ${Y}.`,
            },
        todo: {
          en: 'If you started or left a job, or had no salary for part of the year, say so in a short note. If not, ask your employer for a certificate for the whole year.',
          fr: 'Si vous avez commencé ou quitté un emploi, ou n’avez pas eu de salaire pendant une partie de l’année, dites-le en une courte remarque. Sinon, demandez à votre employeur un certificat pour toute l’année.',
          de: 'Wenn du eine Stelle angetreten oder verlassen hast oder einen Teil des Jahres keinen Lohn hattest, halte das in einer kurzen Notiz fest. Wenn nicht, verlange bei deinem Arbeitgeber einen Ausweis für das ganze Jahr.',
          it: 'Se hai iniziato o lasciato un impiego, o non hai avuto un salario per una parte dell’anno, indicalo in una breve nota. In caso contrario, chiedi al tuo datore di lavoro un certificato per tutto l’anno.',
        },
        source: `${WAGE_GUIDE} p. 8 (Cm 8)`,
      });
    }
  }

  // 3. Benefits already inside a salary certificate (paid through the employer).
  for (const doc of documents) {
    if (doc.kind !== 'replacement_income_certificate' || otherYear(doc, Y) !== undefined) continue;
    for (const amountFact of docFacts('replacement.amount', doc.id)) {
      const amount = amountFact.value;
      if (typeof amount !== 'number' || amount <= 0) continue;
      const person = amountFact.person;
      const paidToEmployer = value('replacement.paid_to_employer', doc.id, person) === true;
      const certs = salaryDocs.filter(
        (s) =>
          s.person === person ||
          facts.some(
            (f) => f.instance === s.id && f.key.startsWith('salary.') && f.person === person,
          ),
      );
      const remark = certs.filter(
        (s) => value('salary.indemnities_included', s.id, person) === true,
      );
      const sameAmount = certs.filter(
        (s) => value('salary.other_benefits', s.id, person) === amount,
      );
      const involved = paidToEmployer ? certs : [...new Set([...remark, ...sameAmount])];
      if (involved.length === 0) continue;
      const first = involved[0]!;
      const why = paidToEmployer
        ? {
            en: 'the attestation says they were paid to your employer',
            fr: 'l’attestation indique qu’elles ont été versées à votre employeur',
            de: 'laut Bescheinigung wurden sie an deinen Arbeitgeber bezahlt',
            it: 'l’attestazione indica che sono state versate al tuo datore di lavoro',
          }
        : remark.includes(first)
          ? {
              en: 'its box 15 says benefits paid by your employer are included',
              fr: 'son chiffre 15 indique que des indemnités versées par l’employeur sont comprises',
              de: 'in Ziffer 15 steht, dass die vom Arbeitgeber bezahlten Leistungen enthalten sind',
              it: 'la sua cifra 15 indica che le prestazioni pagate dal tuo datore di lavoro sono comprese',
            }
          : {
              en: 'its box 7 shows the same amount',
              fr: 'son chiffre 7 indique le même montant',
              de: 'Ziffer 7 zeigt denselben Betrag',
              it: 'la sua cifra 7 indica lo stesso importo',
            };
      checks.push({
        id: `replacement_in_salary:${doc.id}:${person}`,
        rule: 'replacement_in_salary',
        documents: [doc.id, ...involved.map((s) => s.id)],
        person,
        title: {
          en: 'Benefits that may already be in your salary',
          fr: 'Des indemnités peut-être déjà comprises dans le salaire',
          de: 'Leistungen, die vielleicht schon in deinem Lohn enthalten sind',
          it: 'Prestazioni forse già comprese nel tuo salario',
        },
        detail: {
          en: `${name(doc, 'en')} shows ${formatChf(amount)} of benefits that look already included in ${name(first, 'en')}: ${why.en}.`,
          fr: `${name(doc, 'fr')} indique ${formatChf(amount)} d’indemnités qui semblent déjà comprises dans ${name(first, 'fr')}${'\u00a0'}: ${why.fr}.`,
          de: `${name(doc, 'de')} zeigt ${formatChf(amount)} an Leistungen, die offenbar schon in ${name(first, 'de')} enthalten sind: ${why.de}.`,
          it: `${name(doc, 'it')} indica ${formatChf(amount)} di prestazioni che sembrano già comprese in ${name(first, 'it')}: ${why.it}.`,
        },
        todo: {
          en: 'Benefits paid through your employer are part of the salary certificate, so they count once. Compare the two documents. If they are separate amounts, say so in a short note.',
          fr: 'Les indemnités versées par l’employeur font partie du certificat de salaire et ne comptent qu’une fois. Comparez les deux documents. S’il s’agit de montants distincts, dites-le en une courte remarque.',
          de: 'Leistungen, die über den Arbeitgeber bezahlt werden, sind Teil des Lohnausweises und zählen nur einmal. Vergleiche die beiden Dokumente. Wenn es getrennte Beträge sind, halte das in einer kurzen Notiz fest.',
          it: 'Le prestazioni pagate tramite il datore di lavoro fanno parte del certificato di salario e contano una sola volta. Confronta i due documenti. Se sono importi distinti, indicalo in una breve nota.',
        },
        source: `${WAGE_GUIDE} p. 9 (Cm 14), p. 13 (Cm 33 to 35), p. 19 (Cm 64)`,
      });
    }
  }

  // 4. Two documents of the same kind, issuer and period, for the same person.
  const samePeriod = (a: VaultDocument, b: VaultDocument) =>
    a.periodFrom || a.periodTo || b.periodFrom || b.periodTo
      ? a.periodFrom === b.periodFrom && a.periodTo === b.periodTo
      : a.taxYear !== undefined && a.taxYear === b.taxYear;
  // Same kind and issuer but a different subject, e.g. the ICC and the IFD bordereaux.
  const differentSubject = (a: VaultDocument, b: VaultDocument) =>
    SUBJECT_KEYS.some((key) => {
      const [x, y] = [value(key, a.id), value(key, b.id)];
      return x !== undefined && y !== undefined && x !== y;
    });
  documents.forEach((a, i) => {
    for (const b of documents.slice(i + 1)) {
      if (!a.kind || a.kind === 'other' || a.kind !== b.kind) continue;
      // This year's declaration downloaded again after a fix: the latest one is checked, by design.
      if (a.kind === 'official_declaration') continue;
      if (a.person !== b.person || !sameIssuer(a.issuer, b.issuer) || !samePeriod(a, b)) continue;
      if (differentSubject(a, b)) continue;
      checks.push({
        id: `duplicate:${a.id}:${b.id}`,
        rule: 'duplicate',
        documents: [a.id, b.id],
        ...(a.person ? { person: a.person } : {}),
        title: {
          en: 'The same document twice?',
          fr: 'Le même document deux fois\u00a0?',
          de: 'Zweimal dasselbe Dokument?',
          it: 'Due volte lo stesso documento?',
        },
        detail: {
          en: `${name(a, 'en')} and ${name(b, 'en')} are the same kind of document, from ${a.issuer}, for the same period.`,
          fr: `${name(a, 'fr')} et ${name(b, 'fr')} sont le même type de document, de ${a.issuer}, pour la même période.`,
          de: `${name(a, 'de')} und ${name(b, 'de')} sind dieselbe Art von Dokument, von ${a.issuer}, für denselben Zeitraum.`,
          it: `${name(a, 'it')} e ${name(b, 'it')} sono lo stesso tipo di documento, di ${a.issuer}, per lo stesso periodo.`,
        },
        todo: {
          en: 'If one is a copy, count it once. If they really are two documents, say so in a short note.',
          fr: 'Si l’un est une copie, comptez-le une seule fois. S’il s’agit vraiment de deux documents, dites-le en une courte remarque.',
          de: 'Wenn eines eine Kopie ist, zähle es nur einmal. Wenn es wirklich zwei Dokumente sind, halte das in einer kurzen Notiz fest.',
          it: 'Se uno è una copia, contalo una sola volta. Se sono davvero due documenti, indicalo in una breve nota.',
        },
      });
    }
  });

  // Settled by a note.
  for (const check of checks) {
    const note = facts.find(
      (f) => f.key === 'check.note' && f.instance === check.id && f.person === 'household',
    );
    if (note && typeof note.value === 'string' && note.value.trim()) {
      check.resolved = { note: note.value, at: note.createdAt };
    }
  }
  return checks;
}

/** Check ids are ledger instances: they must fit INSTANCE_PATTERN (64 characters at most). */
export const CHECK_ID_PATTERN = /^[a-z_]+:[A-Za-z0-9_.:-]{1,56}$/;
