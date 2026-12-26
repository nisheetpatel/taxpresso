// Canonical keys for tax year 2026 (SPEC.md section 4), defined once. This first set is the
// profile the questionnaire collects; income, deduction and wealth keys arrive with the intake
// parsers and the rules engine, each with the form field it maps to.
// Official terms: ge-2025-guide-declaration-pp (p. 8 documents to gather, p. 10 attachments).
import type { KeyRegistry } from '@taxpresso/ledger';
import {
  KEYS_ECH0196_2026,
  KEYS_HOUSEHOLD_2026 as H,
  KEYS_SECURITIES_2026,
  KEYS_SOURCE_TAX_2026,
  KEYS_WEALTH_2026,
} from '@taxpresso/rules-ch';
import { KEYS_ABROAD_PROFILE_2026 } from './abroad-keys.js';
import { KEYS_PROPERTY_PROFILE_2026 } from './property-keys.js';
import { KEYS_BUSINESS_PROFILE_2026 } from './business-keys.js';
import { COMMUNES_2026 } from './communes.js';
import { DOCUMENT_KEYS_2026 } from './document-keys.js';
import { sourceTaxTariffs } from '../source-tax/index.js';
import { SOURCE_TAX_FACTS, TOU_FACTS } from './tou.js';
import { KEYS_PRIOR_2026 } from './keys-prior.js';

export const KEYS_2026 = {
  'profile.civil_status': H['profile.civil_status'],
  'profile.children_count': H['profile.children_count'],
  'profile.children_custody': H['profile.children_custody'],
  'profile.commune': {
    type: 'enum',
    values: COMMUNES_2026.map((c) => c.slug),
    perPerson: false,
    label: {
      en: 'Commune on 31 December',
      fr: 'Commune de domicile au 31 décembre',
      de: 'Gemeinde am 31. Dezember',
      it: 'Comune al 31 dicembre',
    },
    official: 'commune de domicile',
  },
  'profile.moved': {
    type: 'enum',
    values: ['no', 'within_geneva', 'from_other_canton', 'from_abroad', 'leaving_switzerland'],
    perPerson: false,
    label: {
      en: 'Moves in the year',
      fr: 'Déménagements dans l’année',
      de: 'Umzüge im Jahr',
      it: 'Traslochi nell’anno',
    },
  },
  // A year of arrival from abroad or departure abroad: the day, per person (a couple taxed
  // together must give the same day). Geneva taxes the income of the period at the rate of a full
  // year's income (ge-2025-guide-declaration-pp p. 53 and 54; ge-na-law-lipp art. 7, 62 and 64).
  'profile.arrival_date': {
    type: 'date',
    perPerson: true,
    label: {
      en: 'Day you arrived in Switzerland',
      fr: 'Date d’arrivée en Suisse',
      de: 'Tag deiner Ankunft in der Schweiz',
      it: 'Giorno del tuo arrivo in Svizzera',
    },
    official: 'date d’arrivée',
    source: 'ge-2025-declaration-specimen p. 1; ge-2025-guide-declaration-pp p. 53',
  },
  'profile.departure_date': {
    type: 'date',
    perPerson: true,
    label: {
      en: 'Day you left Switzerland',
      fr: 'Date de départ de Suisse',
      de: 'Tag deines Wegzugs aus der Schweiz',
      it: 'Giorno della tua partenza dalla Svizzera',
    },
    official: 'date de départ',
    source: 'ge-2025-guide-declaration-pp p. 54; ge-na-law-lipp art. 7 al. 2',
  },
  'profile.income_sources': H['profile.income_sources'],
  'profile.employers': H['profile.employers'],
  // Where a salaried person works: a salary earned in another Geneva commune shares the communal
  // tax with it (ge-na-law-lcp art. 293 let. A ch. 1 let. c and ch. 2 let. c, art. 295A al. 1 and
  // 2). Outside the canton: the commune of residence (ge-2025-guide-declaration-pp p. 17). The
  // form asks the code of the commune of work on each salary line (ge-2025-declaration-specimen
  // p. 5 and 6, A1 and A2). Work in several communes at once is not supported yet.
  'profile.work_commune': {
    type: 'enum',
    values: [...COMMUNES_2026.map((c) => c.slug), 'outside_geneva', 'several_communes'],
    perPerson: true,
    label: {
      en: 'Commune of work',
      fr: 'Commune de travail',
      de: 'Arbeitsgemeinde',
      it: 'Comune di lavoro',
    },
    official: 'code commune (lieu de travail)',
    source: 'ge-2025-guide-declaration-pp p. 17; ge-na-law-lcp art. 293 and 295A',
  },
  'profile.residence': H['profile.residence'],
  // Paid by an employer in Switzerland (or its Swiss branch, or the Swiss company in the end): a
  // salary paid directly from abroad is taxed ordinarily (ge-na-law-risp art. 5).
  'profile.employer_in_switzerland': {
    type: 'boolean',
    perPerson: true,
    label: {
      en: 'Salary paid by an employer in Switzerland',
      fr: 'Salaire versé par un employeur en Suisse',
      de: 'Lohn von einem Arbeitgeber in der Schweiz',
      it: 'Salario versato da un datore di lavoro in Svizzera',
    },
    official: 'débiteur de la prestation imposable (DPI)',
    source: 'ge-na-law-risp art. 5; ge-2026-source-directives p. 6 (ch. 1.1.2)',
  },
  'profile.taxed_at_source': H['profile.taxed_at_source'],
  // Already taxed ordinarily after source tax (TOU) before this year: a fact, which keeps TOU every
  // year while taxed at source (ge-na-law-lisp art. 4 al. 5, art. 5 al. 5). Whether to ask for it is
  // the TOU card's decision, not an answer ('considering' was one until October 2026: asked again).
  'profile.tou': {
    type: 'enum',
    values: ['already', 'no'],
    perPerson: true,
    label: {
      en: 'Taxed ordinarily after source tax (TOU) for an earlier year',
      fr: 'En taxation ordinaire ultérieure (TOU) pour une année précédente',
      de: 'Für ein früheres Jahr nachträglich ordentlich veranlagt (TOU)',
      it: 'Tassato in via ordinaria dopo l’imposta alla fonte (TOU) per un anno precedente',
    },
    official: 'taxation ordinaire ultérieure (TOU)',
    source: 'ge-na-law-lisp art. 4 al. 5, art. 5 al. 5',
  },
  // Taxed ordinarily before (through a Swiss or C-permit spouse, or a C permit of their own), and at
  // source again since: TOU goes on for as long as they are taxed at source.
  'profile.back_to_source': {
    ...KEYS_SOURCE_TAX_2026['profile.back_to_source'],
    source: TOU_FACTS.backToSource,
  },
  // A single parent taxed at source living with the children's other parent: barème A0, not H
  // (./../source-tax/tariff.ts).
  'profile.lives_with_other_parent': {
    type: 'boolean',
    perPerson: false,
    label: {
      en: 'Lives with the children’s other parent, unmarried',
      fr: 'Vit en couple avec l’autre parent des enfants, sans être marié(e)',
      de: 'Lebt unverheiratet mit dem anderen Elternteil der Kinder zusammen',
      it: 'Vive con l’altro genitore dei figli, senza matrimonio',
    },
    official: 'concubins avec enfant(s) à charge',
    source: 'ge-2026-source-directives p. 30 (ch. 5.5.1)',
  },
  // Self-employment (annexe B), the simple case: how the business is run, its year, its place,
  // what Taxpresso can't prepare yet, earlier losses, and the year's expected profit for the plans
  // (./business-keys.ts).
  ...KEYS_BUSINESS_PROFILE_2026,
  'profile.pillar3a': H['profile.pillar3a'],
  'profile.lpp_buyin': H['profile.lpp_buyin'],
  // Travel to work and lunches away from home (frais de déplacement, frais de repas): what people
  // know, which the engine turns into 31.60, 31.70 and 31.71 (../engine/compute.ts). The rules:
  // ch-2026-ifd-instructions-personnes-physiques p. 6 (federal: public transport paid; bike or
  // moped with a yellow plate, a flat amount; car or motorbike with a white plate, the price of
  // public transport, or by the kilometre when it can't be used; meals per day), and
  // ge-2025-guide-declaration-pp p. 19 to 22 (Geneva: the same costs, a lower cap; meals only when
  // the trip by public transport takes over 2 hours a day).
  'profile.commute': H['profile.commute'],
  'commute.transit_cost': H['commute.transit_cost'],
  'commute.transit_usable': H['commute.transit_usable'],
  'commute.transit_equivalent': H['commute.transit_equivalent'],
  'commute.distance_km': H['commute.distance_km'],
  'commute.drive_days': H['commute.drive_days'],
  'meals.days': H['meals.days'],
  // Shared custody without a partner: who gets the federal parental scale and the child
  // deductions depends on child support (ch-na-circulaire-30-epoux-famille p. 24, p. 32 and 33:
  // ch. 13.4.2, 14.4, 14.5), and the Geneva family charge and splitting too
  // (ge-2025-guide-declaration-pp p. 45 and 46).
  'profile.child_support': H['profile.child_support'],
  'profile.childcare': H['profile.childcare'],
  // Childcare paid for each child: asked only when the invoices for the household pass one child's
  // maximum and there are several children, since the maximum is per child and the split then
  // decides the deduction (ge-2025-guide-declaration-pp p. 30, 59.10 and 59.12).
  'ge.child_care': {
    type: 'money',
    perPerson: true,
    label: {
      en: 'Childcare paid for this child',
      fr: 'Frais de garde payés pour cet enfant',
      de: 'Für dieses Kind bezahlte Betreuung',
      it: 'Custodia pagata per questo figlio',
    },
    official: 'frais de garde des enfants',
    source: 'ge-2025-guide-declaration-pp p. 30 (59.10, 59.12)',
  },
  'profile.banks': H['profile.banks'],
  'profile.crypto': H['profile.crypto'],
  'profile.payments': H['profile.payments'],
  // A home or land abroad is Geneva's own option (data/ge/2026/questionnaire.yaml, special): the
  // other cantons keep the shared list, where real estate anywhere is not supported. Geneva supports
  // real estate in Switzerland too, the simple case of a property in Geneva (./property-keys.ts).
  'profile.special': {
    ...H['profile.special'],
    values: [...H['profile.special'].values, 'property_abroad'],
  },
  // A home or land abroad (immeuble à l'étranger, annexe D), the simple case: what it is and how it
  // is used, whose it is, its country and its age, and the household's rough figures until its
  // documents are in (./abroad-keys.ts; ../engine/abroad.ts).
  ...KEYS_ABROAD_PROFILE_2026,
  // A property in Geneva (annexe D), the simple case: the household's home or one property let all
  // year, whose it is, since when, its age, what Taxpresso can't prepare yet, a mortgage, and the
  // household's rough figures until its documents are in (./property-keys.ts;
  // ../engine/property.ts).
  ...KEYS_PROPERTY_PROFILE_2026,
  // A lump sum from the 2nd pillar (pension fund, vested benefits) or pillar 3a, taxed apart at a
  // fifth of the scale (ge-na-law-lipp art. 45; ch-na-law-lifd art. 38, p. 32), declared at 98.12
  // (ge-2025-guide-declaration-pp p. 13): who received which (../engine/capital.ts). The amount, the
  // date and the reason are read on the attestation (./document-keys.ts).
  'profile.pension_capital': {
    type: 'enum_list',
    values: ['pillar2', 'pillar3a'],
    perPerson: true,
    label: {
      en: 'Pension capital received',
      fr: 'Prestations en capital reçues',
      de: 'Erhaltenes Vorsorgekapital',
      it: 'Capitale di previdenza ricevuto',
    },
    official: 'prestations en capital du 2e et 3e pilier A',
    source: 'ge-2025-guide-declaration-pp p. 13; ch-na-law-lifd art. 22 al. 1 (p. 17)',
  },
  // Planning inputs for "before 31 December" (SPEC.md section 8, group B). Rough figures the user
  // gives for an estimate; never filed.
  'plan.gross_salary': H['plan.gross_salary'],
  'plan.replacement_income': H['plan.replacement_income'],
  'plan.pension_income': H['plan.pension_income'],
  'plan.net_salary': H['plan.net_salary'],
  'plan.has_pension_fund': H['plan.has_pension_fund'],
  'plan.pillar3a_paid': H['plan.pillar3a_paid'],
  // Planning inputs for the pension fund buy-in, the 3a catch-up and TOU (SPEC.md section 8, groups
  // B and C): ./pension.ts, ./tou.ts. Never filed.
  'plan.lpp_buyin_capacity': H['plan.lpp_buyin_capacity'],
  'plan.lpp_buyin_amount': H['plan.lpp_buyin_amount'],
  'plan.pillar3a_paid_2025': H['plan.pillar3a_paid_2025'],
  'plan.source_tax_withheld': {
    type: 'money',
    min: 0,
    max: 10_000_000_00,
    perPerson: true,
    label: {
      en: 'Tax withheld at source for the year',
      fr: 'Impôt retenu à la source pour l’année',
      de: 'Quellensteuer des Jahres',
      it: 'Imposta alla fonte trattenuta nell’anno',
    },
    official: 'retenue de l’impôt à la source (certificat de salaire, chiffre 12)',
  },
  'plan.source_tax_tariff': {
    type: 'enum',
    values: sourceTaxTariffs(2026),
    perPerson: true,
    label: {
      en: 'Source-tax tariff on the payslip',
      fr: 'Barème de l’impôt à la source',
      de: 'Quellensteuertarif auf der Lohnabrechnung',
      it: 'Tariffa dell’imposta alla fonte sulla busta paga',
    },
    official: 'barème de l’impôt à la source',
    source: 'ge-na-law-risp art. 1 al. 1; ge-2026-source-tariff-ascii',
  },
  'plan.tou_other_income': {
    type: 'boolean',
    perPerson: false,
    label: {
      en: 'Other income not taxed at source, over the limit',
      fr: 'Autres revenus non imposés à la source, au-dessus de la limite',
      de: 'Anderes, nicht an der Quelle besteuertes Einkommen über der Grenze',
      it: 'Altri redditi non tassati alla fonte, oltre il limite',
    },
    source: TOU_FACTS.compulsoryCases,
  },
  'plan.tou_taxable_wealth': {
    type: 'boolean',
    perPerson: false,
    label: {
      en: 'Taxable wealth on 31 December',
      fr: 'Fortune imposable au 31 décembre',
      de: 'Steuerbares Vermögen am 31. Dezember',
      it: 'Sostanza imponibile al 31 dicembre',
    },
    official: 'fortune imposable',
    source: TOU_FACTS.compulsoryCases,
  },
  // How the year's pay came, for the rate at source: ge-<year>-source-directives ch. 4.2.9, 4.2.10.
  'plan.months_worked': {
    ...KEYS_SOURCE_TAX_2026['plan.months_worked'],
    source: SOURCE_TAX_FACTS.partYearRate,
  },
  'plan.extra_pay': {
    ...KEYS_SOURCE_TAX_2026['plan.extra_pay'],
    source: SOURCE_TAX_FACTS.partYearRate,
  },
  // The securities list (état des titres), one instance per security: rules-ch, keys/securities.ts.
  ...KEYS_SECURITIES_2026,
  // Accounts, crypto, loans, life insurance, valuables and debts the user describes: keys-wealth.ts.
  ...KEYS_WEALTH_2026,
  // Values read from documents, one per document (./document-keys.ts).
  ...DOCUMENT_KEYS_2026,
  // Last year's figures from the prior-year declaration, for comparison only (./keys-prior.ts).
  ...KEYS_PRIOR_2026,
  // Bank accounts and liabilities from e-tax statements, one per account: rules-ch, keys/ech0196.ts.
  ...KEYS_ECH0196_2026,
} as const satisfies KeyRegistry;

export type Key2026 = keyof typeof KEYS_2026;
