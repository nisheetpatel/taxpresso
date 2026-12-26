/* global document, matchMedia, requestAnimationFrame, IntersectionObserver */
// Plays the tutorial (film.ts): one clock for all its animations, so it can be paused, scrubbed, and
// started at any step. It starts by itself, once, when it is on screen, unless the reader asked for
// less motion; it stops when it leaves the screen or the tab is hidden.
for (const film of document.querySelectorAll('.film')) {
  const wrap = film.closest('.film-wrap');
  const total = Number(film.dataset.seconds);
  const [play, controls, toggle, seek, full] = ['play', 'controls', 'toggle', 'seek', 'full'].map(
    (c) => film.querySelector(`.f-${c}`),
  );
  const list = wrap.querySelector('.f-steps');
  const steps = [...wrap.querySelectorAll('.f-steps button')];
  const moves = film.querySelector('.f-stage').getAnimations({ subtree: true });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The page's title already says what the film's own title does: it starts at the first step.
  const start = Number(film.dataset.start);
  const poster = Number(film.dataset.poster);
  let now = poster;
  let playing = false;
  let started = false;
  let last = 0;

  const show = () => {
    for (const m of moves) m.currentTime = now * 1000;
    seek.value = String(now);
    for (const s of steps) {
      const done = Math.min(1, Math.max(0, (now - Number(s.dataset.at)) / Number(s.dataset.for)));
      s.style.setProperty('--done', done);
      s.classList.toggle('is-on', done > 0 && done < 1);
    }
  };
  const tick = (t) => {
    if (!playing) return;
    now = Math.min(total, now + (t - last) / 1000);
    last = t;
    show();
    if (now >= total) set(false);
    else requestAnimationFrame(tick);
  };
  const set = (on) => {
    if (on && now >= total) now = start;
    if (on && !started) now = now === poster ? start : now;
    if (on) started = true;
    playing = on;
    film.classList.toggle('is-paused', !on);
    play.hidden = started;
    controls.hidden = !started;
    toggle.setAttribute('aria-label', on ? toggle.dataset.pause : toggle.dataset.play);
    if (on) {
      last = performance.now();
      requestAnimationFrame(tick);
    }
  };

  list.hidden = false;
  for (const m of moves) m.pause();
  show();
  set(false);
  play.addEventListener('click', () => set(true));
  toggle.addEventListener('click', () => set(!playing));
  film.querySelector('.f-stage').addEventListener('click', () => set(!playing));
  seek.addEventListener('input', () => {
    now = Number(seek.value);
    show();
  });
  full.addEventListener('click', () =>
    document.fullscreenElement ? document.exitFullscreen() : film.requestFullscreen(),
  );
  for (const s of steps)
    s.addEventListener('click', () => {
      now = Number(s.dataset.at) + (calm ? Number(s.dataset.for) - 0.6 : 0);
      started = true;
      show();
      set(!calm);
    });

  let off = false;
  new IntersectionObserver(
    ([e]) => {
      if (e.intersectionRatio >= 0.6 && !started && !calm) set(true);
      else if (e.intersectionRatio >= 0.6 && off) set(true);
      else if (e.intersectionRatio < 0.2 && playing) {
        set(false);
        off = true;
        return;
      }
      if (e.intersectionRatio >= 0.6) off = false;
    },
    { threshold: [0.2, 0.6] },
  ).observe(film);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) set(false);
  });
  film.taxpresso = { seek: (s) => ((now = s), show()) };
}

// The strip above the title names the year's last day for pillar 3a: from 1 January on, what to do
// about a year that was missed.
const strip = document.querySelector('.p-strip[data-after]');
if (strip && new Date() >= new Date(2027, 0, 1)) strip.textContent = strip.dataset.after;
