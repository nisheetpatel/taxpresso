// The demo page's conversation: shows one line at a time, says the next one when you click it, and
// tells the dashboard in the frame (ui/src/demo/main.tsx) which step it is at. Clicking "Yes" in the
// dashboard says that line too. Nothing is sent anywhere.
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const chat = $<HTMLOListElement>('d-chat');
const next = $<HTMLButtonElement>('d-next');
const again = $<HTMLButtonElement>('d-again');
const frame = $<HTMLIFrameElement>('d-app');
const lines = [...chat.querySelectorAll<HTMLLIElement>('li')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms: number) => new Promise((r) => setTimeout(r, calm.matches ? 0 : ms));

/** How many exchanges have been said, and what is being said now. */
let said = 0;
let talking = false;
let step = 'start';

const tellFrame = () => frame.contentWindow?.postMessage({ step }, location.origin);

function offer(): void {
  const line = lines[said * 2];
  next.hidden = !line;
  $('d-done').hidden = Boolean(line);
  if (line) next.querySelector('span')!.textContent = line.lastChild?.textContent ?? '';
  again.hidden = said === 0;
  chat.classList.toggle('is-new', said === 0);
}

function show(line: HTMLElement): void {
  line.hidden = false;
  chat.scrollTo({ top: chat.scrollHeight, behavior: calm.matches ? 'auto' : 'smooth' });
}

/** Three dots, for as long as someone would take to answer. */
async function answer(line: HTMLLIElement): Promise<void> {
  const dots = document.createElement('li');
  dots.className = 'd-says d-dots';
  dots.setAttribute('aria-hidden', 'true');
  dots.append(...[0, 1, 2].map(() => document.createElement('i')));
  await wait(350);
  chat.insertBefore(dots, line);
  show(dots);
  await wait(900);
  dots.remove();
  show(line);
}

async function say(): Promise<void> {
  const you = lines[said * 2];
  const reply = lines[said * 2 + 1];
  if (talking || !you || !reply) return;
  talking = true;
  next.hidden = true;
  said++;
  show(you);
  await answer(reply);
  step = reply.dataset.step ?? step;
  tellFrame();
  talking = false;
  offer();
}

/** A sentence the dashboard hands over that isn't in the script: said, and answered once. */
async function offScript(text: string): Promise<void> {
  if (talking) return;
  talking = true;
  const [you, reply] = ['d-you', 'd-says'].map((name) => {
    const li = document.createElement('li');
    li.className = name;
    li.hidden = true;
    li.dataset.extra = '';
    return li;
  }) as [HTMLLIElement, HTMLLIElement];
  you.textContent = text;
  reply.textContent = chat.dataset.off ?? '';
  const before = lines[said * 2] ?? null;
  chat.insertBefore(you, before);
  chat.insertBefore(reply, before);
  show(you);
  await answer(reply);
  talking = false;
}

function start(): void {
  for (const extra of chat.querySelectorAll('[data-extra]')) extra.remove();
  for (const line of lines) line.hidden = true;
  said = 0;
  step = 'start';
  tellFrame();
  offer();
}

addEventListener('message', (event: MessageEvent<{ taxpresso?: unknown }>) => {
  if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
  const message = event.data?.taxpresso as
    { ready?: true; confirmed?: true; asked?: string } | undefined;
  if (message?.ready) tellFrame();
  if (message?.confirmed && step === 'read') void say();
  if (typeof message?.asked === 'string') void offScript(message.asked);
});

next.addEventListener('click', () => void say());
again.addEventListener('click', () => {
  start();
  scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  next.focus({ preventScroll: true });
});
start();
frame.src = frame.dataset.src ?? '';
