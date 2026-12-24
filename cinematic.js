/* Cinematic + techy layer: opening, typed role line, count-up stats, cursor glow, timeline fill, chapter labels. */
(function () {
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ready = window.kjIntro || Promise.resolve(); /* hero motion waits for the opening scene */
  const later = (ms, fn) => ready.then(() => setTimeout(fn, ms));

  /* grain, vignette, letterbox */
  for (const c of ['fx-grain', 'fx-vig', 'fx-bar t', 'fx-bar b']) { const d = document.createElement('div'); d.className = c; d.setAttribute('aria-hidden', 'true'); document.body.append(d); }

  /* name: split into letters that rise in one by one */
  const h1 = document.querySelector('.hero h1');
  if (h1 && !calm) {
    const words = h1.textContent.trim().split(/\s+/);
    h1.setAttribute('aria-label', h1.textContent.trim());
    h1.innerHTML = '';
    let n = 0;
    words.forEach((w, wi) => {
      const ln = document.createElement('span'); ln.className = 'ln'; ln.setAttribute('aria-hidden', 'true');
      [...w].forEach(ch => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; s.style.transitionDelay = (0.75 + n++ * 0.035) + 's'; ln.append(s); });
      h1.append(ln); if (wi < words.length - 1) h1.append(' ');
    });
  }
  document.querySelectorAll('.hero .fx-in').forEach((el, i) => { el.style.transitionDelay = (1.2 + i * 0.12) + 's'; });
  const open = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('opened')));
  window.kjIntro ? window.kjIntro.then(open) : open();

  /* typed role line */
  const type = document.getElementById('type');
  const roles = ['social_media', 'content_strategy', 'short_form_video', 'promo_videos', 'sales_support'];
  if (type) {
    if (calm) type.textContent = roles.join(' · ');
    else {
      let r = 0, i = 0, del = false;
      const tick = () => {
        const word = roles[r];
        i += del ? -1 : 1; type.textContent = word.slice(0, i);
        let wait = del ? 35 : 70;
        if (!del && i === word.length) { del = true; wait = 1600; }
        else if (del && i === 0) { del = false; r = (r + 1) % roles.length; wait = 300; }
        setTimeout(tick, wait);
      };
      later(1900, tick);
    }
  }

  /* stats count up */
  document.querySelectorAll('.facts strong').forEach(el => {
    const m = el.textContent.match(/^(\d+)(.*)$/); if (!m || calm) return;
    const end = +m[1], suf = m[2]; const dur = 1400; let t0 = Infinity; later(1500, () => { t0 = performance.now(); });
    el.textContent = '0' + suf;
    const step = now => { const k = Math.min(1, Math.max(0, (now - t0) / dur)); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + suf; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });

  /* viewfinder timecode */
  const tc = document.querySelector('.vf .tc');
  if (tc) { const t0 = performance.now(); const pad = v => String(v).padStart(2, '0'); const up = () => { const s = (performance.now() - t0) / 1000; tc.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(Math.floor(s) % 60)}:${pad(Math.floor(s * 24) % 24)}`; requestAnimationFrame(up); }; up(); }

  /* chapter labels from data-ch, numbered in page order */
  let k = 0;
  document.querySelectorAll('[data-ch]').forEach(sec => {
    const h2 = sec.querySelector('h2'); if (!h2) return;
    const c = document.createElement('div'); c.className = 'chap'; c.setAttribute('data-kj-skip', '');
    c.innerHTML = `<b>${String(++k).padStart(2, '0')}</b><span>${sec.dataset.ch}</span>`;
    h2.before(c);
  });

  /* cursor glow on cards (cards are added by other scripts, so watch the whole page) */
  const SEL = '.svc,.pbcard,.row,.fprev,.sheet,.vcard,.feature';
  const mark = () => document.querySelectorAll(SEL).forEach(el => el.classList.add('glow'));
  mark(); setTimeout(mark, 800);
  document.addEventListener('pointermove', e => {
    const el = e.target.closest && e.target.closest(SEL); if (!el) return;
    const r = el.getBoundingClientRect(); el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  /* experience timeline fills as you scroll */
  const time = document.getElementById('time');
  const wa = document.querySelector('.wa');
  const onScroll = () => {
    if (time) {
      const r = time.getBoundingClientRect(), mid = innerHeight * 0.6;
      const p = Math.min(1, Math.max(0, (mid - r.top) / r.height)); time.style.setProperty('--p', p.toFixed(3));
      time.querySelectorAll('.row').forEach(row => row.classList.toggle('lit', row.getBoundingClientRect().top + 24 < mid));
    }
    if (wa) wa.classList.toggle('show', scrollY > innerHeight * 0.7);
  };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); setTimeout(onScroll, 300);

  /* reel wall: pause the clips when the hero is off screen */
  const wall = document.querySelector('.reelwall');
  if (wall) {
    const vids = [...wall.querySelectorAll('video')];
    if (calm) vids.forEach(v => { v.removeAttribute('autoplay'); v.pause(); });
    else new IntersectionObserver(es => es.forEach(e => vids.forEach(v => e.isIntersecting ? v.play().catch(() => {}) : v.pause()))).observe(wall);
  }
})();
