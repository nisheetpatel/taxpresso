// The website's demo (site/demo): the real dashboard on a recorded return of an invented person
// (site/demo/record.mjs), in English and French. It holds one state per step of the conversation
// beside it; nothing is computed or saved here, and what the demo can't do says so.
import { ApiError, type Transport } from '../dashboard/transport';
import { languageOf, type Language } from '../dashboard/i18n';
import type { Question, State } from '../dashboard/types';

/** The steps of the demo, in order: what the recording holds. */
export const STEPS = ['start', 'read', 'confirmed', 'paid'] as const;
export type Step = (typeof STEPS)[number];
export type Recording = Record<Step, State> & { questions: Record<string, Question> };

const ONLY_A_DEMO: Record<Language, string> = {
  en: 'This is a demo with an invented person, so nothing changes here. In your own Taxpresso, it does.',
  fr: 'C’est une démo avec une personne inventée\u00a0: rien ne change ici. Dans votre Taxpresso, oui.',
  de: 'Das ist eine Demo mit einer erfundenen Person: Hier ändert sich nichts. In deinem Taxpresso schon.',
  it: 'È una demo con una persona inventata: qui non cambia niente. Nel tuo Taxpresso sì.',
};

export interface DemoOptions {
  lang: Language;
  load: (lang: Language) => Promise<Recording>;
  /** "Yes" was clicked in the dashboard: the conversation goes on from there. */
  confirmed: () => void;
  /** A sentence the dashboard hands to the assistant. */
  asked: (text: string) => void;
}

export interface Demo {
  transport: Transport;
  step: Step;
}

export function demo({ lang: first, load, confirmed, asked }: DemoOptions): Demo {
  const recordings = new Map<Language, Promise<Recording>>();
  const recording = (lang: Language) => {
    const recorded = lang === 'fr' ? 'fr' : 'en';
    let r = recordings.get(recorded);
    if (!r) recordings.set(recorded, (r = load(recorded)));
    return r;
  };
  /** The lines ticked as entered while visiting: kept for this visit only. */
  const ticks = new Map<string, boolean>();
  const self: Demo = {
    step: 'start',
    transport: {
      embedded: true,
      ask(text) {
        asked(text);
        return Promise.resolve(true);
      },
      async send({ method, path, query, body }) {
        const lang = languageOf(query.lang) ?? first;
        const r = await recording(lang);
        const shown = () => ticked(r[self.step], ticks);
        if (method === 'GET' && path === '/state') return shown();
        if (method === 'GET' && path === '/question') {
          const q = r.questions[query.id ?? ''];
          if (q) return q;
        }
        if (path === '/form/entered' && typeof body?.id === 'string') {
          ticks.set(body.id, body.entered === true);
          return shown();
        }
        if (self.step === 'read' && (path === '/documents/confirm' || path === '/facts/confirm')) {
          self.step = 'confirmed';
          confirmed();
          return shown();
        }
        throw new ApiError(ONLY_A_DEMO[lang]);
      },
    },
  };
  return self;
}

/** The state with these lines of the copy panel ticked or not, and its counts. */
function ticked(state: State, ticks: ReadonlyMap<string, boolean>): State {
  const panel = state.copyPanel;
  if (!panel || !ticks.size) return state;
  const sections = panel.sections.map((section) => {
    let entered = section.entered;
    const groups = section.groups.map((group) => ({
      ...group,
      rows: group.rows.map((row) => {
        const now = ticks.get(row.id) ?? row.entered;
        entered += Number(now) - Number(row.entered);
        return { ...row, entered: now };
      }),
    }));
    return { ...section, groups, entered };
  });
  const entered = sections.reduce((n, section) => n + section.entered, 0);
  return { ...state, copyPanel: { ...panel, sections, entered } };
}
