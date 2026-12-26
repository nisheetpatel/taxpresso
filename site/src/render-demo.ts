// The demo page: the conversation on the left, the real dashboard in a frame on the right. The whole
// conversation is in the page; its script (site/demo/chat.ts) plays it one line at a time and keeps
// the dashboard in step.
import { copy, type Lang, LANGS, startPath } from './content.ts';
import { appLang, DEMO, DEMO_APP, DEMO_SCRIPT, demoPath, spoken, TURN_STEPS } from './demo.ts';
import { BAG, SOPHIE } from './posters.ts';
import { esc, footer, head, header } from './render.ts';
import { threeAPath, THREE_A } from './three-a.ts';

export function renderDemo(lang: Lang, cssVersion = ''): string {
  const t = DEMO[lang];
  const here = LANGS.find((l) => l.lang === lang)!;
  const turns = t.turns
    .map(
      ([you, answer], i) =>
        `<li class="d-you"><span class="c-hidden">${esc(t.you)}: </span>${esc(you)}</li>
<li class="d-says" data-step="${TURN_STEPS[i]}"><span class="c-hidden">Taxpresso: </span>${esc(spoken(answer, lang))}</li>`,
    )
    .join('\n');
  return `${head(
    lang,
    {
      title: t.htmlTitle,
      description: t.metaDescription,
      at: demoPath,
      share: 'demo',
      script: DEMO_SCRIPT,
      frame: true,
    },
    cssVersion,
  )}
<body>
${header(lang, demoPath, true, 'sky')}

<main id="main" class="posters">
<section class="d-stage on-sky">
<div class="d-talk">
<h1>${esc(t.title)}</h1>
<p>${esc(t.intro)}</p>
<ol id="d-chat" class="d-chat" aria-live="polite" data-off="${esc(t.offScript)}">
${turns}
</ol>
${SOPHIE}
<p class="d-next"><button class="d-line" type="button" id="d-next" hidden><span></span><svg viewBox="0 0 42 42" aria-hidden="true" focusable="false"><circle cx="21" cy="21" r="21"/><path d="M21 30V13M13 21l8-8 8 8"/></svg></button><a class="d-line" id="d-done" href="${startPath(here.path)}" hidden><span>${esc(t.end[0])}</span><b>${esc(copy[lang].getStarted)}</b></a></p>
<noscript><p class="d-note">${esc(t.noScript)}</p></noscript>
</div>
<div class="d-panel"><iframe id="d-app" title="${esc(t.frame)}" data-src="${DEMO_APP}#${appLang(lang)}"></iframe></div>
<p class="d-note">${esc(t.note)}</p>
</section>

<section id="d-end" class="d-end on-butter">
<div>
<h2>${esc(t.end[0])}</h2>
<p>${esc(t.end[1])}</p>
<p class="d-go"><a class="p-btn" href="${startPath(here.path)}">${esc(copy[lang].getStarted)}</a><a class="p-more" href="${threeAPath(here.path)}">${esc(THREE_A[lang].title)}</a><button class="d-again p-more" type="button" id="d-again" hidden>${esc(t.again)}</button></p>
</div>
${BAG}
</section>
</main>

${footer(lang)}`;
}

/** The page inside the frame: the dashboard, on its recording. Never listed, never indexed. */
export const demoAppHtml = (version = '') => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="robots" content="noindex">
<title>Taxpresso</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/demo/app/app.css${version ? `?v=${version}` : ''}">
<script type="module" src="/demo/app/app.js${version ? `?v=${version}` : ''}"></script>
</head>
<body>
<div id="app"></div>
</body>
</html>
`;
