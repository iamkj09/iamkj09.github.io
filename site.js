/* Site settings you can change:
   - AVAILABILITY.status: 'open' shows a green badge, 'busy' shows an amber one, 'hidden' hides it.
   - AVAILABILITY.text: the badge words for each language.
   To add a language: add it to LANGS and put a matching lang/<code>.json file next to this one. */
const AVAILABILITY = {
  status: 'open',
  text: { en: ['Open for new clients', 'Available'], fil: ['Tumatanggap ng bagong kliyente', 'Bukas'] }
};
const LANGS = { en: 'English', fil: 'Filipino' };

(function () {
  const root = document.documentElement;
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const nav = document.querySelector('nav .wrap');

  /* availability badge */
  let badge = null;
  if (nav && AVAILABILITY.status !== 'hidden') {
    badge = document.createElement('span');
    badge.className = 'kj-avail' + (AVAILABILITY.status === 'busy' ? ' busy' : '');
    badge.setAttribute('data-kj-skip', '');
    const brand = nav.querySelector('b');
    brand ? brand.after(badge) : nav.prepend(badge);
  }
  const setBadge = lang => {
    if (!badge) return;
    const t = AVAILABILITY.text[lang] || AVAILABILITY.text.en;
    badge.innerHTML = '<span class="l"></span><span class="s"></span>';
    badge.querySelector('.l').textContent = t[0];
    badge.querySelector('.s').textContent = t[1];
    badge.title = t[0];
  };

  /* controls */
  const ctrl = document.createElement('span');
  ctrl.className = 'kj-ctrl';
  ctrl.setAttribute('data-kj-skip', '');
  const sel = document.createElement('select');
  sel.setAttribute('aria-label', 'Language');
  for (const [code, name] of Object.entries(LANGS)) { const o = document.createElement('option'); o.value = code; o.textContent = code === 'en' ? 'EN' : code.toUpperCase(); o.title = name; sel.append(o); }
  const tb = document.createElement('button');
  tb.type = 'button';
  const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
  ctrl.append(sel, tb);
  if (nav) nav.append(ctrl);

  /* theme */
  const LABEL = { en: ['Switch to light mode', 'Switch to dark mode'], fil: ['Lumipat sa light mode', 'Lumipat sa dark mode'] };
  let lang = 'en';
  const theme = () => root.dataset.theme === 'light' ? 'light' : 'dark';
  const paintThemeBtn = () => { const dark = theme() === 'dark'; tb.innerHTML = dark ? SUN : MOON; const l = (LABEL[lang] || LABEL.en)[dark ? 0 : 1]; tb.setAttribute('aria-label', l); tb.title = l; };
  tb.addEventListener('click', () => { root.dataset.theme = theme() === 'dark' ? 'light' : 'dark'; store.set('kj-theme', root.dataset.theme); paintThemeBtn(); });

  /* language: swaps exact text matches from lang/<code>.json, keeps the English to switch back */
  const orig = new Map(); const origAttr = new Map(); const setVal = new WeakMap(); let dict = null; let applying = false; let obs = null;
  const ATTRS = ['placeholder', 'aria-label', 'title'];
  const skip = n => { const e = n.nodeType === 1 ? n : n.parentElement; return !e || e.closest('script,style,pre,code,textarea,[data-kj-skip],svg'); };
  const key = s => s.replace(/\s+/g, ' ').trim();
  function swapText(node) {
    if (skip(node)) return;
    const base = orig.has(node) ? orig.get(node) : node.nodeValue;
    const k = key(base); if (!k) return;
    let t = dict && dict[k];
    if (!t && dict) { const m = k.match(/^(\d+\.\s+)(.+)$/); if (m && dict[m[2]]) t = m[1] + dict[m[2]]; }
    if (t) { if (!orig.has(node)) orig.set(node, base); const lead = base.match(/^\s*/)[0], tail = base.match(/\s*$/)[0]; const nv = lead + t + tail; if (node.nodeValue !== nv) node.nodeValue = nv; setVal.set(node, nv); }
  }
  function swapAttrs(el) {
    if (skip(el)) return;
    for (const a of ATTRS) { if (!el.hasAttribute(a)) continue; const m = origAttr.get(el) || {}; const base = a in m ? m[a] : el.getAttribute(a); const t = dict && dict[key(base)]; if (t) { m[a] = base; origAttr.set(el, m); el.setAttribute(a, t); } }
  }
  function walk(rootNode) {
    const w = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) swapText(n);
    if (rootNode.querySelectorAll) rootNode.querySelectorAll('[placeholder],[aria-label],[title]').forEach(swapAttrs);
  }
  function restore() {
    for (const [n, v] of orig) if (n.isConnected) n.nodeValue = v;
    for (const [el, m] of origAttr) for (const a in m) el.setAttribute(a, m[a]);
    orig.clear(); origAttr.clear();
  }
  let titleEn = document.title;
  async function setLang(code) {
    lang = LANGS[code] ? code : 'en';
    sel.value = lang; root.lang = lang === 'en' ? 'en' : lang; store.set('kj-lang', lang);
    if (obs) { obs.disconnect(); obs = null; }
    restore(); document.title = titleEn;
    if (lang !== 'en') {
      try { dict = await (await fetch('lang/' + lang + '.json', { cache: 'force-cache' })).json(); } catch (e) { dict = null; }
      if (dict) {
        walk(document.body);
        if (dict[key(titleEn)]) document.title = dict[key(titleEn)];
        obs = new MutationObserver(ms => { if (applying) return; applying = true; for (const m of ms) { if (m.type === 'characterData') { if (setVal.get(m.target) === m.target.nodeValue) continue; orig.delete(m.target); swapText(m.target); } else m.addedNodes.forEach(n => n.nodeType === 3 ? swapText(n) : n.nodeType === 1 && walk(n)); } applying = false; });
        obs.observe(document.body, { childList: true, subtree: true, characterData: true });
      }
    } else dict = null;
    setBadge(lang); paintThemeBtn();
  }
  sel.addEventListener('change', () => setLang(sel.value));
  setLang(store.get('kj-lang') || 'en');
})();

/* Visitor analytics (GoatCounter, no cookies) plus click events for the main calls to action. */
(function () {
  if (!/kylejuaneza\.online$/.test(location.hostname)) return;
  const s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js';
  s.setAttribute('data-goatcounter', 'https://kylejuaneza.goatcounter.com/count');
  document.head.appendChild(s);
  const kinds = [[/cal\.com/, 'book-call'], [/^mailto:/, 'email'], [/wa\.me/, 'whatsapp'], [/Kyle-Juaneza-CV\.pdf/, 'cv-download']];
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    const k = kinds.find(([re]) => re.test(a.getAttribute('href'))); if (!k) return;
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'click-' + k[1], title: (a.textContent || '').trim().slice(0, 60), event: true });
  }, true);
})();
