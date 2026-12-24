/* Intro ad. Runs only when the head script set html.intro. Resolves window.kjIntro when it ends or is skipped.
   It autoplays muted (the only autoplay browsers allow); "Tap for sound" unmutes it in place. */
(function () {
  const root = document.documentElement, el = document.getElementById('intro');
  if (!root.classList.contains('intro') || !el) { if (el) el.remove(); return; }
  try { sessionStorage.setItem('kj-intro', '1'); } catch (e) {}
  let done, finished = false;
  window.kjIntro = new Promise(r => { done = r; });
  const v = el.querySelector('video'), bar = el.querySelector('.prog i'), snd = el.querySelector('.snd'), lb = snd.querySelector('.lb');
  const wide = innerWidth / innerHeight > 1;
  v.poster = wide ? 'reel/ad-land.jpg?v=4' : 'reel/ad-port.jpg?v=4';
  v.src = wide ? 'reel/ad-land.mp4?v=4' : 'reel/ad-port.mp4?v=4';
  v.muted = true;
  v.play().catch(() => {});
  /* if the video cannot start (data saver, blocked), do not hold the visitor on a black screen */
  const stall = setTimeout(() => { if (v.currentTime < 0.1) finish(); }, 6000);
  const tick = () => { if (finished) return; if (v.duration) bar.style.width = (v.currentTime / v.duration * 100) + '%'; requestAnimationFrame(tick); };
  tick();
  const setSound = on => { v.muted = !on; snd.setAttribute('aria-pressed', String(on)); lb.textContent = on ? 'Sound on' : 'Tap for sound'; if (on) v.play().catch(() => {}); };
  snd.addEventListener('click', () => setSound(v.muted));
  el.querySelector('.skip').addEventListener('click', finish);
  v.addEventListener('ended', finish);
  v.addEventListener('error', finish);
  addEventListener('keydown', e => { if (!finished && e.key === 'Escape') finish(); });
  function finish() {
    if (finished) return; finished = true; clearTimeout(stall);
    el.classList.add('out');
    const v0 = v.volume, f0 = performance.now();
    const fade = () => { const k = Math.min(1, (performance.now() - f0) / 700); v.volume = v0 * (1 - k); if (k < 1) requestAnimationFrame(fade); else v.pause(); };
    fade();
    setTimeout(() => { root.classList.remove('intro'); el.remove(); done(); }, 650);
  }
})();
