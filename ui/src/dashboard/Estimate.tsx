// "Your tax", worked out: the tax from Taxpresso's rules engine (SPEC.md section 7), with the cantonal
// and communal tax (ICC), the federal tax (IFD), the main items and every estimated value flagged
// (section 9: estimates are flagged everywhere, here with "about"). Amounts arrive as integer centimes from the
// extension (extension/src/estimate.ts, estimateView); nothing is computed here.
import type { JSX } from 'preact';
import { ASSISTANT } from '../shared/distribution';
import './estimate.css';
import { cantonKey, type Language } from './i18n';
import { pg } from './i18n-pages';
import { aboutFrancs, chfColumn } from './money';
import type { Confidence } from './state-adapter';

/** extension/src/estimate.ts, EstimateView. */
export type EstimateView =
  | { computed: false; missing: string[]; stopped?: string[]; asks?: undefined }
  | {
      computed: true;
      /** Set for a preview canton's return (extension/src/estimate.ts); Geneva's has none. */
      canton?: string;
      taxYear: number;
      total: number | null;
      /** No tax for this household: why, in the engine's words. */
      stopped?: string[];
      /** No tax yet, for want of an answer: what to say, in the engine's words. */
      asks?: string[];
      /** What the figure counts that nobody said yet, a sentence each. */
      taken?: string[];
      estimate: boolean;
      rows: Row[];
      parts: Row[];
      taxable: { icc: number | null; ifd: number | null; wealth: number | null };
      items: {
        code: string;
        label: string;
        who: string;
        amount: number;
        how: string;
        estimate: boolean;
        needsOk: boolean;
      }[];
      estimates: string[];
      needsOk: number;
      notes: string[];
      /** False when some amount is known only in part: the taxes are then floors. */
      complete: boolean;
      /** At most, or at least, this tax: something that only lowers it, or adds to it, is left out. */
      bound?: 'most' | 'least';
      /** What is left out, in whole sentences. */
      leftOut?: string[];
      /** Zurich, a preview: the rules the documents don't spell out, and what was assumed. */
      unverified?: string[];
      assumptions?: string[];
      /** This year against last year's declaration, rubric by rubric (comparison only). */
      lastYear: {
        code: string;
        label: string;
        official: string;
        who: string;
        lastYear: { icc?: number; ifd?: number };
        thisYear: { icc?: number; ifd?: number };
        provisional: boolean;
      }[];
    };

interface Row {
  id: string;
  label: string;
  amount: number;
  estimate: boolean;
  needsOk: boolean;
}

const NB = String.fromCharCode(0xa0);

export const text = {
  en: {
    title: 'Your tax',
    official: 'impôts {year}',
    total: 'Total',
    missing: 'To compute your tax, Taxpresso first needs {what}.',
    notComputed: 'Not computed',
    breakdown: 'What the cantonal and communal tax is made of',
    taxable:
      'Taxable income (revenu imposable): cantonal {icc}, federal {ifd}. Taxable wealth (fortune imposable): {wealth}.',
    items: 'Main items',
    estimated: 'What is an estimate',
    needsOk:
      '{n} values read from your documents still need your OK: the figures will change if you correct them.',
    needsOkOne:
      '1 value read from your documents still needs your OK: the figures will change if you correct it.',
    notes: 'Not in these figures',
    lastYearTitle: 'This year and last year',
    lastYearNote:
      'Last year’s figures come from your previous declaration. They are only for comparison and never change this year’s tax.',
    lastYearCol: 'Last year',
    thisYearCol: 'This year',
    icc: 'cantonal',
    ifd: 'federal',
    foot: `Computed on this computer by Taxpresso from the official documents. Ask ${ASSISTANT} why any figure is what it is.`,
    officialZh: 'Steuern {year}',
    breakdownZh: 'What the cantonal and communal tax (Staats- und Gemeindesteuern) is made of',
    taxableZh:
      'Taxable income (steuerbares Einkommen): cantonal {icc}, federal {ifd}. Taxable wealth (steuerbares Vermögen): {wealth}.',
    officialBe: 'Steuern {year}',
    breakdownBe:
      'What the cantonal, communal and church tax (Kantons-, Gemeinde- und Kirchensteuern) is made of',
    taxableBe:
      'Taxable income (steuerbares Einkommen): cantonal {icc}, federal {ifd}. Taxable wealth (steuerbares Vermögen): {wealth}.',
    officialBl: 'Steuern {year}',
    breakdownBl:
      'What the state, communal and church tax (Staats-, Gemeinde- und Kirchensteuer) is made of',
    taxableBl:
      'Taxable income (steuerbares Einkommen): state tax {icc}, federal tax {ifd}. Taxable wealth (steuerbares Vermögen): {wealth}.',
    officialBs: 'Steuern {year}',
    breakdownBs: 'What the cantonal and communal tax (Kantons- und Gemeindesteuern) is made of',
    taxableBs:
      'Taxable income (steuerbares Einkommen): cantonal {icc}, federal {ifd}. Taxable wealth (steuerbares Vermögen): {wealth}.',
    officialZg: 'Steuern {year}',
    breakdownZg:
      'What the cantonal and communal tax (Kantons- und Gemeindesteuern) is made of, with the church and Bürgergemeinde tax',
    taxableZg:
      'Taxable income (steuerbares Einkommen): cantonal {icc}, federal {ifd}. Taxable wealth (steuerbares Gesamtvermögen): {wealth}.',
    officialLu: 'Steuern {year}',
    breakdownLu:
      'What the state and communal tax (Staats- und Gemeindesteuern) is made of, with the church tax and the Personalsteuer',
    taxableLu:
      'Taxable income (steuerbares Einkommen): state tax {icc}, federal tax {ifd}. Taxable wealth (steuerbares Vermögen): {wealth}.',
    officialSg: 'Steuern {year}',
    breakdownSg:
      'What the cantonal, communal and church tax (Kantons-, Gemeinde- und Kirchensteuer) is made of',
    taxableSg:
      'Taxable income (steuerbares Einkommen): cantonal {icc}, federal {ifd}. Taxable wealth (steuerbares Vermögen): {wealth}.',
    officialFr: 'impôts {year}',
    officialAg: 'Steuern {year}',
    breakdownFr:
      'What the cantonal, communal and church tax (impôts cantonal, communal et ecclésiastique) is made of',
    breakdownAg:
      'What the cantonal, communal and church tax (Kantons-, Gemeinde- und Kirchensteuern) is made of',
    taxableFr:
      'Taxable income (revenu imposable): cantonal {icc}, federal {ifd}. Taxable wealth (fortune imposable): {wealth}.',
    taxableAg:
      'Taxable income (steuerbares Einkommen): cantonal {icc}, federal {ifd}. Taxable wealth (steuerbares Vermögen): {wealth}.',
    preview: '{canton}: what to check',
    previewNote:
      'Taxpresso computes {canton} from the official documents. A few rules aren’t spelled out in them, and some answers were assumed. Here they are.',
    officialTi: 'imposte {year}',
    breakdownTi: 'What the cantonal and communal tax (imposta cantonale e comunale) is made of',
    taxableTi:
      'Taxable income (reddito imponibile): cantonal {icc}, federal {ifd}. Taxable wealth (sostanza imponibile): {wealth}.',
    officialNe: 'impôts {year}',
    breakdownNe:
      'What the cantonal and communal tax (impôt direct cantonal et communal) is made of',
    taxableNe:
      'Taxable income (revenu imposable): cantonal {icc}, federal {ifd}. Taxable wealth (fortune imposable): {wealth}.',
    officialTg: 'Steuern {year}',
    breakdownTg:
      'What the cantonal, communal and church tax (Staats-, Gemeinde- und Kirchensteuern) is made of',
    taxableTg:
      'Taxable income (steuerbares Einkommen): cantonal {icc}, federal {ifd}. Taxable wealth (steuerbares Vermögen): {wealth}.',
    officialVs: 'impôts {year}',
    breakdownVs: 'What the cantonal and communal tax (impôts cantonal et communal) is made of',
    taxableVs:
      'Taxable income (revenu imposable): cantonal {icc}, federal {ifd}. Taxable wealth (fortune imposable): {wealth}.',
    officialSo: 'Steuern {year}',
    breakdownSo:
      'What the state and communal tax (Staats- und Gemeindesteuern) is made of, with the church tax and the Personalsteuer',
    taxableSo:
      'Taxable income (steuerbares Einkommen): cantonal {icc}, federal {ifd}. Taxable wealth (steuerbares Vermögen): {wealth}.',
  },
  fr: {
    title: 'Votre impôt',
    official: 'impôts {year}',
    total: 'Total',
    missing: `Pour calculer votre impôt, Taxpresso a d’abord besoin de${NB}: {what}.`,
    notComputed: 'Non calculé',
    breakdown: 'Ce qui compose l’impôt cantonal et communal',
    taxable: `Revenu imposable${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable${NB}: {wealth}.`,
    items: 'Principaux éléments',
    estimated: 'Ce qui est estimé',
    needsOk: `{n} montants lus dans vos documents attendent votre confirmation${NB}: les chiffres changeront si vous les corrigez.`,
    needsOkOne: `1 montant lu dans vos documents attend votre confirmation${NB}: les chiffres changeront si vous le corrigez.`,
    notes: 'Pas compris dans ces chiffres',
    lastYearTitle: 'Cette année et l’an dernier',
    lastYearNote:
      'Les montants de l’an dernier viennent de votre déclaration précédente. Ils servent seulement à comparer et ne changent jamais l’impôt de cette année.',
    lastYearCol: 'L’an dernier',
    thisYearCol: 'Cette année',
    icc: 'cantonal',
    ifd: 'fédéral',
    foot: `Calculé sur cet ordinateur par Taxpresso à partir des documents officiels. Demandez à ${ASSISTANT} pourquoi un montant est ce qu’il est.`,
    officialZh: 'Steuern {year}',
    breakdownZh: 'Ce qui compose l’impôt cantonal et communal (Staats- und Gemeindesteuern)',
    taxableZh: `Revenu imposable (steuerbares Einkommen)${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable (steuerbares Vermögen)${NB}: {wealth}.`,
    officialBe: 'Steuern {year}',
    breakdownBe:
      'Ce qui compose les impôts cantonal, communal et paroissial (Kantons-, Gemeinde- und Kirchensteuern)',
    taxableBe: `Revenu imposable (steuerbares Einkommen)${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable (steuerbares Vermögen)${NB}: {wealth}.`,
    officialBl: 'Steuern {year}',
    breakdownBl:
      'Ce qui compose les impôts cantonal, communal et ecclésiastique (Staats-, Gemeinde- und Kirchensteuer)',
    taxableBl: `Revenu imposable (steuerbares Einkommen)${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable (steuerbares Vermögen)${NB}: {wealth}.`,
    officialBs: 'Steuern {year}',
    breakdownBs: 'Ce qui compose les impôts cantonal et communal (Kantons- und Gemeindesteuern)',
    taxableBs: `Revenu imposable (steuerbares Einkommen)${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable (steuerbares Vermögen)${NB}: {wealth}.`,
    officialZg: 'Steuern {year}',
    breakdownZg:
      'Ce qui compose les impôts cantonal et communal (Kantons- und Gemeindesteuern), avec l’impôt ecclésiastique et de la bourgeoisie',
    taxableZg: `Revenu imposable (steuerbares Einkommen)${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable (steuerbares Gesamtvermögen)${NB}: {wealth}.`,
    officialLu: 'Steuern {year}',
    breakdownLu:
      'Ce qui compose les impôts cantonal et communal (Staats- und Gemeindesteuern), avec l’impôt ecclésiastique et la Personalsteuer',
    taxableLu: `Revenu imposable (steuerbares Einkommen)${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable (steuerbares Vermögen)${NB}: {wealth}.`,
    officialSg: 'Steuern {year}',
    breakdownSg:
      'Ce qui compose les impôts cantonal, communal et ecclésiastique (Kantons-, Gemeinde- und Kirchensteuer)',
    taxableSg: `Revenu imposable (steuerbares Einkommen)${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable (steuerbares Vermögen)${NB}: {wealth}.`,
    officialFr: 'impôts {year}',
    officialAg: 'Steuern {year}',
    breakdownFr: 'Ce qui compose les impôts cantonal, communal et ecclésiastique',
    breakdownAg:
      'Ce qui compose les impôts cantonal, communal et ecclésiastique (Kantons-, Gemeinde- und Kirchensteuern)',
    taxableFr: `Revenu imposable${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable${NB}: {wealth}.`,
    taxableAg: `Revenu imposable (steuerbares Einkommen)${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable (steuerbares Vermögen)${NB}: {wealth}.`,
    preview: `{canton}${NB}: ce qu’il faut vérifier`,
    previewNote:
      'Taxpresso calcule {canton} à partir des documents officiels. Quelques règles n’y sont pas détaillées, et certaines réponses ont été supposées. Les voici.',
    officialTi: 'imposte {year}',
    breakdownTi: 'Ce qui compose les impôts cantonal et communal (imposta cantonale e comunale)',
    taxableTi: `Revenu imposable (reddito imponibile)${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable (sostanza imponibile)${NB}: {wealth}.`,
    officialNe: 'impôts {year}',
    breakdownNe: 'Ce qui compose l’impôt direct cantonal et communal',
    taxableNe: `Revenu imposable${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable${NB}: {wealth}.`,
    officialTg: 'Steuern {year}',
    breakdownTg:
      'Ce qui compose les impôts cantonal, communal et ecclésiastique (Staats-, Gemeinde- und Kirchensteuern)',
    taxableTg: `Revenu imposable (steuerbares Einkommen)${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable (steuerbares Vermögen)${NB}: {wealth}.`,
    officialVs: 'impôts {year}',
    breakdownVs: 'Ce qui compose les impôts cantonal et communal',
    taxableVs: `Revenu imposable${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable${NB}: {wealth}.`,
    officialSo: 'Steuern {year}',
    breakdownSo:
      'Ce qui compose les impôts cantonal et communal (Staats- und Gemeindesteuern), avec l’impôt ecclésiastique et la Personalsteuer',
    taxableSo: `Revenu imposable (steuerbares Einkommen)${NB}: cantonal {icc}, fédéral {ifd}. Fortune imposable (steuerbares Vermögen)${NB}: {wealth}.`,
  },
  de: {
    title: 'Deine Steuer',
    official: 'impôts {year}',
    total: 'Total',
    missing: 'Um deine Steuern zu berechnen, braucht Taxpresso zuerst: {what}.',
    notComputed: 'Nicht berechnet',
    breakdown: 'Woraus die Kantons- und Gemeindesteuer besteht',
    taxable:
      'Steuerbares Einkommen (revenu imposable): Kanton {icc}, Bund {ifd}. Steuerbares Vermögen (fortune imposable): {wealth}.',
    items: 'Wichtigste Posten',
    estimated: 'Was geschätzt ist',
    needsOk:
      '{n} Werte aus deinen Dokumenten brauchen noch dein OK: Die Zahlen ändern sich, wenn du sie korrigierst.',
    needsOkOne:
      '1 Wert aus deinen Dokumenten braucht noch dein OK: Die Zahlen ändern sich, wenn du ihn korrigierst.',
    notes: 'Nicht in diesen Zahlen',
    lastYearTitle: 'Dieses Jahr und letztes Jahr',
    lastYearNote:
      'Die Zahlen des Vorjahres stammen aus deiner letzten Steuererklärung. Sie dienen nur zum Vergleich und ändern die Steuer dieses Jahres nie.',
    lastYearCol: 'Letztes Jahr',
    thisYearCol: 'Dieses Jahr',
    icc: 'Kanton',
    ifd: 'Bund',
    foot: `Von Taxpresso auf diesem Computer aus den offiziellen Dokumenten berechnet. Frag ${ASSISTANT}, warum eine Zahl so ist, wie sie ist.`,
    officialZh: 'Steuern {year}',
    breakdownZh: 'Woraus die Staats- und Gemeindesteuern bestehen',
    taxableZh:
      'Steuerbares Einkommen: Staatssteuer {icc}, Bundessteuer {ifd}. Steuerbares Vermögen: {wealth}.',
    officialBe: 'Steuern {year}',
    breakdownBe: 'Woraus die Kantons-, Gemeinde- und Kirchensteuern bestehen',
    taxableBe:
      'Steuerbares Einkommen: Kantons- und Gemeindesteuern {icc}, direkte Bundessteuer {ifd}. Steuerbares Vermögen: {wealth}.',
    officialBl: 'Steuern {year}',
    breakdownBl: 'Woraus die Staats-, Gemeinde- und Kirchensteuer besteht',
    taxableBl:
      'Steuerbares Einkommen: Staatssteuer {icc}, Bundessteuer {ifd}. Steuerbares Vermögen: {wealth}.',
    officialBs: 'Steuern {year}',
    breakdownBs: 'Woraus die Kantons- und Gemeindesteuern bestehen',
    taxableBs:
      'Steuerbares Einkommen: Kantons- und Gemeindesteuern {icc}, direkte Bundessteuer {ifd}. Steuerbares Vermögen: {wealth}.',
    officialZg: 'Steuern {year}',
    breakdownZg: 'Woraus die Kantons- und Gemeindesteuern bestehen, mit Kirchen- und Bürgersteuer',
    taxableZg:
      'Steuerbares Einkommen: Kanton {icc}, Bund {ifd}. Steuerbares Gesamtvermögen: {wealth}.',
    officialLu: 'Steuern {year}',
    breakdownLu: 'Woraus die Staats- und Gemeindesteuern bestehen, mit Kirchen- und Personalsteuer',
    taxableLu:
      'Steuerbares Einkommen: Staatssteuer {icc}, Bundessteuer {ifd}. Steuerbares Vermögen: {wealth}.',
    officialSg: 'Steuern {year}',
    breakdownSg: 'Woraus die Kantons-, Gemeinde- und Kirchensteuer besteht',
    taxableSg: 'Steuerbares Einkommen: Kanton {icc}, Bund {ifd}. Steuerbares Vermögen: {wealth}.',
    officialFr: 'impôts {year}',
    officialAg: 'Steuern {year}',
    breakdownFr:
      'Woraus die Kantons-, Gemeinde- und Kirchensteuern (impôts cantonal, communal et ecclésiastique) bestehen',
    breakdownAg: 'Woraus die Kantons-, Gemeinde- und Kirchensteuern bestehen',
    taxableFr:
      'Steuerbares Einkommen (revenu imposable): Kanton {icc}, Bund {ifd}. Steuerbares Vermögen (fortune imposable): {wealth}.',
    taxableAg:
      'Steuerbares Einkommen: Kantons- und Gemeindesteuern {icc}, direkte Bundessteuer {ifd}. Steuerbares Vermögen: {wealth}.',
    preview: '{canton}: Was du prüfen solltest',
    previewNote:
      'Taxpresso berechnet {canton} aus den offiziellen Dokumenten. Ein paar Regeln sind darin nicht genau festgelegt, und einige Antworten wurden angenommen. Hier sind sie.',
    officialTi: 'imposte {year}',
    breakdownTi: 'Woraus die Kantons- und Gemeindesteuer (imposta cantonale e comunale) besteht',
    taxableTi:
      'Steuerbares Einkommen (reddito imponibile): Kanton {icc}, Bund {ifd}. Steuerbares Vermögen (sostanza imponibile): {wealth}.',
    officialNe: 'impôts {year}',
    breakdownNe:
      'Woraus die Kantons- und Gemeindesteuern (impôt direct cantonal et communal) bestehen',
    taxableNe:
      'Steuerbares Einkommen (revenu imposable): Kanton {icc}, Bund {ifd}. Steuerbares Vermögen (fortune imposable): {wealth}.',
    officialTg: 'Steuern {year}',
    breakdownTg: 'Woraus die Staats-, Gemeinde- und Kirchensteuern bestehen',
    taxableTg: 'Steuerbares Einkommen: Kanton {icc}, Bund {ifd}. Steuerbares Vermögen: {wealth}.',
    officialVs: 'impôts {year}',
    breakdownVs: 'Woraus die Kantons- und Gemeindesteuern (impôts cantonal et communal) bestehen',
    taxableVs:
      'Steuerbares Einkommen (revenu imposable): kantonal {icc}, Bund {ifd}. Steuerbares Vermögen (fortune imposable): {wealth}.',
    officialSo: 'Steuern {year}',
    breakdownSo: 'Woraus die Staats- und Gemeindesteuern bestehen, mit Kirchen- und Personalsteuer',
    taxableSo:
      'Steuerbares Einkommen: Staatssteuer {icc}, Bundessteuer {ifd}. Steuerbares Vermögen: {wealth}.',
  },
  it: {
    title: 'La tua imposta',
    official: 'impôts {year}',
    total: 'Totale',
    missing: 'Per calcolare le tue imposte, Taxpresso deve prima conoscere {what}.',
    notComputed: 'Non calcolato',
    breakdown: 'Di cosa si compone l’imposta cantonale e comunale',
    taxable:
      'Reddito imponibile (revenu imposable): cantonale {icc}, federale {ifd}. Sostanza imponibile (fortune imposable): {wealth}.',
    items: 'Voci principali',
    estimated: 'Cosa è stimato',
    needsOk:
      '{n} valori letti dai tuoi documenti aspettano ancora la tua conferma: le cifre cambieranno se li correggi.',
    needsOkOne:
      '1 valore letto dai tuoi documenti aspetta ancora la tua conferma: le cifre cambieranno se lo correggi.',
    notes: 'Non compreso in queste cifre',
    lastYearTitle: 'Quest’anno e l’anno scorso',
    lastYearNote:
      'Le cifre dell’anno scorso vengono dalla tua dichiarazione precedente. Servono solo per il confronto e non cambiano mai l’imposta di quest’anno.',
    lastYearCol: 'Anno scorso',
    thisYearCol: 'Quest’anno',
    icc: 'cantonale',
    ifd: 'federale',
    foot: `Calcolato da Taxpresso su questo computer a partire dai documenti ufficiali. Chiedi a ${ASSISTANT} perché una cifra è quella che è.`,
    officialZh: 'Steuern {year}',
    breakdownZh: 'Di cosa si compone l’imposta cantonale e comunale (Staats- und Gemeindesteuern)',
    taxableZh:
      'Reddito imponibile (steuerbares Einkommen): cantonale {icc}, federale {ifd}. Sostanza imponibile (steuerbares Vermögen): {wealth}.',
    officialBe: 'Steuern {year}',
    breakdownBe:
      'Di cosa si compongono le imposte cantonale, comunale e di culto (Kantons-, Gemeinde- und Kirchensteuern)',
    taxableBe:
      'Reddito imponibile (steuerbares Einkommen): cantonale {icc}, federale {ifd}. Sostanza imponibile (steuerbares Vermögen): {wealth}.',
    officialBl: 'Steuern {year}',
    breakdownBl:
      'Di cosa si compongono le imposte cantonale, comunale e di culto (Staats-, Gemeinde- und Kirchensteuer)',
    taxableBl:
      'Reddito imponibile (steuerbares Einkommen): imposta cantonale {icc}, imposta federale {ifd}. Sostanza imponibile (steuerbares Vermögen): {wealth}.',
    officialBs: 'Steuern {year}',
    breakdownBs: 'Di cosa si compone l’imposta cantonale e comunale (Kantons- und Gemeindesteuern)',
    taxableBs:
      'Reddito imponibile (steuerbares Einkommen): cantonale {icc}, federale {ifd}. Sostanza imponibile (steuerbares Vermögen): {wealth}.',
    officialZg: 'Steuern {year}',
    breakdownZg:
      'Di cosa si compone l’imposta cantonale e comunale (Kantons- und Gemeindesteuern), con l’imposta di culto e quella della Bürgergemeinde',
    taxableZg:
      'Reddito imponibile (steuerbares Einkommen): cantonale {icc}, federale {ifd}. Sostanza imponibile (steuerbares Gesamtvermögen): {wealth}.',
    officialLu: 'Steuern {year}',
    breakdownLu:
      'Di cosa si compongono le imposte cantonale e comunale (Staats- und Gemeindesteuern), con l’imposta di culto e la Personalsteuer',
    taxableLu:
      'Reddito imponibile (steuerbares Einkommen): imposta cantonale {icc}, imposta federale {ifd}. Sostanza imponibile (steuerbares Vermögen): {wealth}.',
    officialSg: 'Steuern {year}',
    breakdownSg:
      'Di cosa si compongono le imposte cantonale, comunale e di culto (Kantons-, Gemeinde- und Kirchensteuer)',
    taxableSg:
      'Reddito imponibile (steuerbares Einkommen): cantonale {icc}, federale {ifd}. Sostanza imponibile (steuerbares Vermögen): {wealth}.',
    officialFr: 'impôts {year}',
    officialAg: 'Steuern {year}',
    breakdownFr:
      'Di cosa si compongono le imposte cantonale, comunale e di culto (impôts cantonal, communal et ecclésiastique)',
    breakdownAg:
      'Di cosa si compongono le imposte cantonale, comunale e di culto (Kantons-, Gemeinde- und Kirchensteuern)',
    taxableFr:
      'Reddito imponibile (revenu imposable): cantonale {icc}, federale {ifd}. Sostanza imponibile (fortune imposable): {wealth}.',
    taxableAg:
      'Reddito imponibile (steuerbares Einkommen): cantonale {icc}, federale {ifd}. Sostanza imponibile (steuerbares Vermögen): {wealth}.',
    preview: '{canton}: cosa controllare',
    previewNote:
      'Taxpresso calcola le imposte del Cantone {canton} a partire dai documenti ufficiali. Alcune regole non vi sono precisate, e alcune risposte sono state presunte. Eccole.',
    officialTi: 'imposte {year}',
    breakdownTi: 'Di cosa si compone l’imposta cantonale e comunale',
    taxableTi:
      'Reddito imponibile: cantonale {icc}, federale {ifd}. Sostanza imponibile: {wealth}.',
    officialNe: 'impôts {year}',
    breakdownNe:
      'Di cosa si compongono le imposte cantonale e comunale (impôt direct cantonal et communal)',
    taxableNe:
      'Reddito imponibile (revenu imposable): cantonale {icc}, federale {ifd}. Sostanza imponibile (fortune imposable): {wealth}.',
    officialTg: 'Steuern {year}',
    breakdownTg:
      'Di cosa si compongono le imposte cantonale, comunale e di culto (Staats-, Gemeinde- und Kirchensteuern)',
    taxableTg:
      'Reddito imponibile (steuerbares Einkommen): cantonale {icc}, federale {ifd}. Sostanza imponibile (steuerbares Vermögen): {wealth}.',
    officialVs: 'impôts {year}',
    breakdownVs:
      'Di cosa si compongono le imposte cantonale e comunale (impôts cantonal et communal)',
    taxableVs:
      'Reddito imponibile (revenu imposable): cantonale {icc}, federale {ifd}. Sostanza imponibile (fortune imposable): {wealth}.',
    officialSo: 'Steuern {year}',
    breakdownSo:
      'Di cosa si compongono le imposte cantonale e comunale (Staats- und Gemeindesteuern), con l’imposta di culto e la Personalsteuer',
    taxableSo:
      'Reddito imponibile (steuerbares Einkommen): cantonale {icc}, federale {ifd}. Sostanza imponibile (steuerbares Vermögen): {wealth}.',
  },
} as const;

type Key = keyof (typeof text)['en'];
const AND: Record<Language, string> = { en: ' and ', fr: ' et ', de: ' und ', it: ' e ' };
const tr = (lang: Language, key: Key, vars: Record<string, string | number> = {}) =>
  text[lang][key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));

const chf = (centimes: number | null) => (centimes === null ? '-' : chfColumn(centimes));

/** One figure, or the cantonal and federal ones when they differ. */
function pair(p: { icc?: number; ifd?: number }, lang: Language): string {
  if (p.icc !== undefined && p.ifd !== undefined && p.icc !== p.ifd) {
    return `${chf(p.icc)} (${tr(lang, 'icc')}), ${chf(p.ifd)} (${tr(lang, 'ifd')})`;
  }
  return chf(p.icc ?? p.ifd ?? null);
}

/** A line's amount: to the centime, or "about" to the nearest 10 francs while it is estimated. */
function Amount({ centimes, about, lang }: { centimes: number; about: boolean; lang: Language }) {
  return (
    <span class="tnum">
      {about ? `${pg(lang, 'tax.about')} ${aboutFrancs(centimes)}` : chf(centimes)}
    </span>
  );
}

export function Estimate({
  view,
  sure,
  figure,
  toConfirm,
  lang,
  cantonName,
}: {
  view: EstimateView | undefined;
  /** How sure the tax is, in the same three words as the number on top. */
  sure: Confidence;
  /** The tax as the number on top says it, while it isn't exact. */
  figure: string;
  /** Values read from documents that wait for an OK: what the user can act on. */
  toConfirm: number;
  lang: Language;
  /** The canton's name in the page's language, for a preview canton's notes. */
  cantonName?: string | undefined;
}): JSX.Element | null {
  if (!view) return null;
  if (!view.computed) {
    return (
      <section class="stack" aria-labelledby="est-title">
        <div class="section-head">
          <h2 id="est-title">{tr(lang, 'title')}</h2>
        </div>
        <div class="card est-card">
          <p class="est-note">{tr(lang, 'missing', { what: view.missing.join(AND[lang]) })}</p>
        </div>
      </section>
    );
  }
  const own = (key: Key) => cantonKey(text.en, key, view.canton);
  const preview = [...(view.unverified ?? []), ...(view.assumptions ?? [])];
  return (
    <section class="stack" aria-labelledby="est-title">
      <div class="section-head">
        <h2 id="est-title">
          {tr(lang, 'title')}{' '}
          <span class="est-official">({tr(lang, own('official'), { year: view.taxYear })})</span>
        </h2>
        <span class={`chip ${sure === 'exact' ? 'chip-verified' : 'chip-estimate'}`}>
          {pg(lang, `sure.${sure}`)}
        </span>
      </div>
      <div class="card est-card">
        <div class="est-total">
          <span>{tr(lang, 'total')}</span>
          <strong class="tnum">
            {view.total === null
              ? tr(lang, 'notComputed')
              : sure === 'exact' && view.complete && !view.bound
                ? chf(view.total)
                : figure}
          </strong>
        </div>
        {toConfirm ? (
          <p class="est-note">
            {toConfirm === 1 ? tr(lang, 'needsOkOne') : tr(lang, 'needsOk', { n: toConfirm })}
          </p>
        ) : null}
        <ul class="est-rows">
          {view.rows.map((r) => (
            <li key={r.id} class="est-row">
              <span class="est-label">{r.label}</span>
              <Amount centimes={r.amount} about={r.estimate} lang={lang} />
            </li>
          ))}
        </ul>
        {view.parts.length ? (
          <details class="est-details">
            <summary>{tr(lang, own('breakdown'))}</summary>
            <ul class="est-rows">
              {view.parts.map((r) => (
                <li key={r.id} class="est-row">
                  <span class="est-label">{r.label}</span>
                  <span class="tnum">{chf(r.amount)}</span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        <p class="est-note">
          {tr(lang, own('taxable'), {
            icc: chf(view.taxable.icc),
            ifd: chf(view.taxable.ifd),
            wealth: chf(view.taxable.wealth),
          })}
        </p>
        {view.items.length ? (
          <>
            <h3 class="est-subtitle">{tr(lang, 'items')}</h3>
            <ul class="est-items">
              {view.items.map((i, n) => (
                <li key={`${i.code}-${i.who}-${n}`} class="est-item" title={i.how}>
                  <span class="est-label">
                    {i.code ? <span class="tnum est-code">{i.code} </span> : null}
                    {i.label}
                    {i.who ? <span class="muted"> · {i.who}</span> : null}
                  </span>
                  <Amount centimes={i.amount} about={i.estimate} lang={lang} />
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {view.lastYear.length ? (
          <details class="est-details">
            <summary>{tr(lang, 'lastYearTitle')}</summary>
            <p class="est-note">{tr(lang, 'lastYearNote')}</p>
            <ul class="est-items">
              {view.lastYear.map((x) => (
                <li key={`${x.code}-${x.who}`} class="est-item" title={x.official}>
                  <span class="est-label">
                    <span class="tnum est-code">{x.code}</span> {x.label}
                    {x.who ? <span class="muted"> · {x.who}</span> : null}
                  </span>
                  <span class="est-amount">
                    <span class="muted">{tr(lang, 'lastYearCol')}</span>
                    <span class="tnum">{pair(x.lastYear, lang)}</span>
                    <span class="muted">{tr(lang, 'thisYearCol')}</span>
                    <span class="tnum">
                      {x.provisional ? `${pg(lang, 'tax.about')} ` : ''}
                      {pair(x.thisYear, lang)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        {view.estimates.length ? (
          <div class="est-flagged">
            <strong>{tr(lang, 'estimated')}</strong>
            <ul>
              {view.estimates.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {view.notes.length ? (
          <details class="est-details">
            <summary>{tr(lang, 'notes')}</summary>
            <ul>
              {view.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </details>
        ) : null}
        {preview.length ? (
          <details class="est-details">
            <summary>{tr(lang, 'preview', { canton: cantonName ?? '' })}</summary>
            <p class="est-note">{tr(lang, 'previewNote', { canton: cantonName ?? '' })}</p>
            <ul>
              {preview.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </details>
        ) : null}
        <p class="est-note">{tr(lang, 'foot')}</p>
      </div>
    </section>
  );
}
