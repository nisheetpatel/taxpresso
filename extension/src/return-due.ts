// When the return of a year that is over is due, said in "About you" and to the assistant: only for
// the years whose official guide gives the day. Before it, the day; after it, that it has passed.
import { dayText } from '@taxpresso/questionnaire';
import type { Text } from '@taxpresso/rules-ch';
import { movedKind } from './moved.js';
import type { Workspace } from './workspace.js';

/** The day each canton's guide gives, by canton and tax year, YYYY-MM-DD, with its source. */
const DUE: Record<string, Record<number, { day: string; source: string }>> = {
  GE: { 2025: { day: '2026-03-31', source: 'ge-2025-guide-declaration-pp p. 4 and 12' } },
};

export interface ReturnDueFact {
  id: 'return_due';
  text: Required<Text>;
  why: Required<Text>;
  source: string;
}

const NB = '\u00a0';

/** Once the year is over: when its return is, or was, due. Nothing where no document says it. */
export function returnDueFacts(ws: Workspace): ReturnDueFact[] {
  if (!ws.yearOver()) return [];
  // Leaving Switzerland, it was due before they left (./part-year.ts says so).
  if (movedKind(ws.snapshot().answers.get('profile.moved|household')) === 'departure') return [];
  const due = DUE[ws.canton().canton?.code ?? '']?.[ws.taxYear];
  if (!due) return [];
  const [en, fr, de, it] = (['en', 'fr', 'de', 'it'] as const).map((l) => dayText(due.day, l));
  const y = ws.taxYear;
  const text: Required<Text> =
    ws.today() > due.day
      ? {
          en: `Your ${y} return was due by ${en}, unless you asked for more time (prolongation du délai). If you haven’t sent it, send it as soon as it is ready.`,
          fr: `Votre déclaration ${y} était à rendre jusqu’au ${fr}, sauf si vous avez demandé une prolongation du délai. Si elle n’est pas partie, envoyez-la dès qu’elle est prête.`,
          de: `Deine Steuererklärung ${y} war bis am ${de} fällig, ausser du hast mehr Zeit verlangt (prolongation du délai). Falls du sie noch nicht eingereicht hast, reich sie ein, sobald sie fertig ist.`,
          it: `La tua dichiarazione ${y} andava consegnata entro il ${it}, a meno che tu abbia chiesto più tempo (prolongation du délai). Se non l’hai ancora inviata, inviala appena è pronta.`,
        }
      : {
          en: `Your ${y} return is due by ${en}. If you need longer, ask for more time before then (prolongation du délai).`,
          fr: `Votre déclaration ${y} est à rendre jusqu’au ${fr}. S’il vous faut plus de temps, demandez une prolongation du délai avant cette date.`,
          de: `Deine Steuererklärung ${y} ist bis am ${de} fällig. Brauchst du länger, verlang vorher mehr Zeit (prolongation du délai).`,
          it: `La tua dichiarazione ${y} va consegnata entro il ${it}. Se ti serve più tempo, chiedilo prima di quella data (prolongation du délai).`,
        };
  return [
    {
      id: 'return_due',
      text,
      why: {
        en: 'It is the general date in the Geneva guide; the letter that came with your declaration gives yours. More time is asked for on ge.ch or by phone, for a fee.',
        fr: `C’est la date générale du guide genevois${NB}; celle qui vous concerne est sur la lettre reçue avec votre déclaration. La prolongation se demande sur ge.ch ou par téléphone, contre un émolument.`,
        de: 'Das ist das allgemeine Datum im Genfer Leitfaden; deines steht im Brief, den du zur Steuererklärung bekommen hast. Mehr Zeit verlangst du auf ge.ch oder telefonisch, gegen eine Gebühr.',
        it: 'È la data generale della guida ginevrina; la tua è sulla lettera ricevuta con la dichiarazione. Più tempo si chiede su ge.ch o per telefono, a pagamento.',
      },
      source: due.source,
    },
  ];
}
