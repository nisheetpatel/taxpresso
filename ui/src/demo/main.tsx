// The dashboard in the website's demo page, in a frame of the same address (/demo/app/): the page
// around it tells it which step of the conversation it is at, and hears what is clicked here.
import '../shared/tokens.css';
import '../shared/logo.css';
import '../dashboard/styles.css';
import './demo.css';
import { render } from 'preact';
import { App } from '../dashboard/App';
import { setTransport } from '../dashboard/api';
import { languageOf } from '../dashboard/i18n';
import { demo, STEPS, type Recording } from './transport-demo';

const tell = (message: { confirmed: true } | { asked: string } | { ready: true }) =>
  parent.postMessage({ taxpresso: message }, location.origin);

/** The page each step is about: Your tax, Pay less, File. */
const PAGE = { start: 0, read: 0, confirmed: 1, paid: 2 } as const;

const lang = languageOf(location.hash.slice(1)) ?? 'en';
try {
  // The page's language, not the one of an earlier visit.
  localStorage.setItem('taxpresso.lang', lang);
} catch {
  /* private window */
}

const shown = demo({
  lang,
  load: async (l) => {
    const res = await fetch(`/demo/states/${l}.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as Recording;
  },
  confirmed: () => tell({ confirmed: true }),
  asked: (text) => tell({ asked: text }),
});

addEventListener('message', (event: MessageEvent<{ step?: unknown }>) => {
  if (event.origin !== location.origin) return;
  const step = STEPS.find((s) => s === event.data?.step);
  if (!step) return;
  shown.step = step;
  // The dashboard asks again when its window gets the focus: now, not at its next second.
  dispatchEvent(new Event('focus'));
  // It never leaves the page you are on by itself; here the conversation turns the page for you.
  setTimeout(() => {
    document.querySelectorAll<HTMLButtonElement>('.tab')[PAGE[step]]?.click();
    scrollTo({ top: 0 });
  }, 120);
});

document.documentElement.dataset.theme = 'light';
setTransport(shown.transport);
render(<App />, document.getElementById('app')!);
tell({ ready: true });
