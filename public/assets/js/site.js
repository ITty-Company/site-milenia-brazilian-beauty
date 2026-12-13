// Milenia Brazilian Beauty — site.js: Lenis + motion-kit, заголовки «Fio a fio» (буквы из штрихов-ресниц), шапка «Linha dos cílios» (прогресс = ресницы),
// шторка «Copacabana» (волнистые полосы + веко), курсор «Pinça», прелоадер-глаз (честный счёт), недельная сетка часов (Europe/Amsterdam), ?demo=1 / ?fp= / ?bancada=.
// Механика (прелоадер, шторка между страницами, демо/стоп-кадры, ленивый импорт фильма/3D) — из ijssalon-boschdijk/site.js; приёмы — свои (_notes/SECTIONS.md).
import { MK } from '/assets/vendor/motion-kit.js';
const g = window.gsap, ST = window.ScrollTrigger;
const html = document.documentElement, body = document.body;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOB = matchMedia('(max-width: 760px)').matches;
const Q = new URLSearchParams(location.search);
const DEMO = Q.has('demo'), FP = Q.get('fp'), BA = Q.get('bancada'), PP = BA != null ? BA : (DEMO ? null : Q.get('p'));
if (BA != null && !DEMO && document.querySelector('#bancada')) body.classList.add('bancada-solo');   // ?bancada=0.45 — только 3D-сцена, поза зафиксирована
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const MB = window.MB = window.MB || {};
const CFG = window.MB_CFG || { lang: 'en', cur: {} };
Object.assign(MB, { RM, MOB, Q, CFG, PP, SOLO: BA != null });
if (RM) html.classList.add('rm');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const rnd = (a, b) => a + Math.random() * (b - a);
if (g) g.registerPlugin(...[ST, window.SplitText, window.Flip, window.ScrambleTextPlugin, window.DrawSVGPlugin].filter(Boolean));
const NS = 'http://www.w3.org/2000/svg';

/* ── «Fio a fio»: каждая буква — пучок 3–6 волосяных штрихов, которые веером сходятся с разных углов к букве (как пинцет собирает volume-веер)
      и «склеиваются» в неё; над строкой рисуется C-curl, за ним буквы чуть приподнимаются (lift). Обратный скролл — штрихи расходятся. ── */
function ffPrep(h) {
  if (h._ff) return h._ff;
  const t = $('.ff-t', h); const label = t.textContent.replace(/\s+/g, ' ').trim();
  h.setAttribute('aria-label', label);
  const chars = [], strokes = [];
  const wrap = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(document.createTextNode(' ')); return; }
          const ws = document.createElement('span'); ws.className = 'ffw'; ws.setAttribute('aria-hidden', 'true');
          [...w].forEach(ch => {
            const c = document.createElement('span'); c.className = 'ffc'; c.textContent = ch;
            const n2 = 3 + (Math.random() * 3 | 0);
            for (let k = 0; k < n2; k++) { const i = document.createElement('i'); i.className = 'ffh'; i.style.left = (25 + Math.random() * 50) + '%'; c.append(i); strokes.push(i); }
            ws.append(c); chars.push(c);
          });
          frag.append(ws);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) wrap(n);
    });
  };
  wrap(t);
  const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('class', 'ff-curl'); sv.setAttribute('viewBox', '0 0 400 30'); sv.setAttribute('preserveAspectRatio', 'none'); sv.setAttribute('aria-hidden', 'true');
  sv.innerHTML = '<path d="M4 26C90 26 250 22 330 12S392 2 396 4"/>'; h.append(sv);
  const curl = sv.firstChild;
  const S = h._ff = { t, chars, strokes, curl };
  h.classList.add('ff-ready');
  return S;
}
function fio(h, show = true, instant = false) {
  if (!h) return;
  if (RM || !g) { h.classList.add('is-in', 'ff-ready'); return; }
  const S = ffPrep(h); if (h._tl) h._tl.kill(); clearTimeout(h._done);
  const tl = h._tl = g.timeline();
  const done = () => { if (!h._shown) return; g.set(S.chars, { opacity: 1, y: 0 }); g.set(S.strokes, { opacity: 0 }); };
  if (show) {
    h._shown = 1; h.classList.add('is-in');
    // r2: вся сборка ≤ 0.6 с (критик r1): штрихи сходятся 0.32 с, буквы проявляются 0.12–0.45, curl параллельно
    tl.set(S.strokes, { opacity: 0, x: () => rnd(-30, 30), y: () => rnd(-36, 18), rotate: () => rnd(-70, 70), scaleY: () => rnd(1.1, 1.6) }, 0)
      .set(S.chars, { opacity: 0, y: -4 }, 0)
      .to(S.strokes, { opacity: 1, duration: .1 }, 0)
      .to(S.strokes, { x: 0, y: 0, rotate: () => rnd(-6, 6), scaleY: 1, duration: .32, ease: 'expo.out', stagger: { amount: .1 } }, 0)
      .to(S.chars, { opacity: 1, duration: .16, ease: 'power1.out', stagger: { amount: .18 } }, .12)
      .to(S.strokes, { opacity: 0, duration: .18 }, .3)
      .fromTo(S.curl, { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: .3, ease: 'power2.inOut' }, .1)
      .to(S.chars, { y: 0, duration: .25, ease: 'back.out(2.5)', stagger: { amount: .1 } }, .3)
      .to(S.curl, { drawSVG: '100% 100%', duration: .25, ease: 'power2.in' }, .45).add(done);
    h._done = setTimeout(done, 900);
  } else {
    h._shown = 0;
    tl.to(S.chars, { opacity: 0, duration: instant ? 0 : .3, stagger: instant ? 0 : .01 }, 0)
      .set(S.strokes, { opacity: 0 }, 0).add(() => h.classList.remove('is-in'));
    if (!instant) tl.fromTo(S.strokes, { opacity: .8, x: 0, y: 0 }, { opacity: 0, x: () => rnd(-40, 40), y: () => rnd(-40, 20), rotate: () => rnd(-70, 70), duration: .45, ease: 'power2.out' }, 0);
  }
  if (instant) tl.progress(1);
  return tl;
}
MB.fio = fio;

/* ── шторка «Copacabana»: волнистые полосы jabuticaba/areia бегут волной слева направо; на новой странице «веко» открывается сверху вниз ── */
const CC = $('.cc'), CS = $$('.cc-s'), CT = $('.cc-t'), CF = $('.cc-fan');
function ccIn() {
  let t = null; try { t = sessionStorage.getItem('cc'); sessionStorage.removeItem('cc'); } catch (e) {}
  if (!CC || !g || !t || RM) return false;
  html.classList.add('cc-on'); CT.textContent = t;
  g.set(CS, { scaleX: 1, transformOrigin: '0% 50%' }); g.set(CC, { clipPath: 'ellipse(160% 160% at 50% 100%)' }); g.set(CT, { opacity: 1, y: 0 });
  g.timeline({ delay: 0, onComplete: () => { html.classList.remove('cc-on'); g.set(CC, { clearProps: 'clipPath' }); } })
    .to(CF, { scaleY: .1, duration: .12, yoyo: true, repeat: 1, transformOrigin: '50% 40%' }, 0)
    .to(CT, { opacity: 0, y: -14, duration: .2 }, .05)
    .to(CC, { clipPath: 'ellipse(160% 0% at 50% 100%)', duration: .55, ease: 'power3.inOut' }, .12);
  return true;
}
function isInternal(a) {
  const h = a.getAttribute('href'); if (!h || h.startsWith('#') || a.target || a.hasAttribute('download') || /^(tel|mailto|https?:)/.test(h)) return false;
  let u; try { u = new URL(h, location.href); } catch (e) { return false; }
  return u.origin === location.origin && u.pathname !== location.pathname;
}
function go(href, title) {
  if (RM || !g || !CC) { location.href = href; return; }
  title = title || 'Milenia Brazilian Beauty'; CT.textContent = title;
  try { sessionStorage.setItem('cc', title); } catch (e) {}
  let done = false; const nav = () => { if (!done) { done = true; location.href = href; } };
  html.classList.add('cc-on');
  g.set(CC, { clipPath: 'none' }); g.set(CS, { scaleX: 0, transformOrigin: '0% 50%' }); g.set(CT, { opacity: 0, y: 14 });
  g.timeline().to(CS, { scaleX: 1, duration: .36, ease: 'power3.inOut', stagger: { each: .03, from: 'end' } }, 0)
    .fromTo(CF, { drawSVG: '0%' }, { drawSVG: '100%', duration: .25 }, .18)
    .to(CT, { opacity: 1, y: 0, duration: .18, ease: 'back.out(2)' }, .2).add(nav, .46);
  setTimeout(nav, 1200);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  if (!isInternal(a)) {
    const h = a.getAttribute('href') || '';
    let hash = h.startsWith('#') ? h.slice(1) : null;
    if (!hash && h.includes('#')) { try { const u = new URL(h, location.href); if (u.pathname === location.pathname) hash = u.hash.slice(1); } catch (er) {} }
    if (hash) { const t = document.getElementById(hash); if (t && MB.lenis) { e.preventDefault(); closeMenu(); MB.lenis.scrollTo(t, { offset: -90 }); } }
    return;
  }
  e.preventDefault(); closeMenu(); go(a.href, a.dataset.rt);
});
addEventListener('pageshow', e => { if (e.persisted && CC) html.classList.remove('cc-on'); });

/* ── мобильное меню: ссылки «вырастают» из линии века ── */
const burger = $('.hd-burger'), mnav = $('#mnav');
function closeMenu() { if (!mnav || !mnav.classList.contains('is-open')) return; mnav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); setTimeout(() => mnav.hidden = true, 600); MB.lenis && MB.lenis.start(); }
if (burger && mnav) {
  burger.addEventListener('click', () => {
    if (mnav.classList.contains('is-open')) return closeMenu();
    mnav.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => mnav.classList.add('is-open'))); burger.setAttribute('aria-expanded', 'true'); MB.lenis && MB.lenis.stop();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
}

/* ── курсор «Pinça»: две тонкие линии-пинцет; над ссылками смыкаются в точку, над карточками услуг раскрывают веер из 5 штрихов ── */
const DARK = '.ft,.ab-n,.mo,.rv,.pre,.k3-end,.klab,.vi-steps,.cap-c';
function cursor() {
  if (RM || !g || !matchMedia('(pointer:fine)').matches) return;
  const P = $('.pz'), T = $('.pz-t'); if (!P) return;
  html.classList.add('has-pz'); addEventListener('mousemove', () => g.set(P, { opacity: 1 }), { once: true });
  const x = g.quickTo(P, 'x', { duration: .16, ease: 'power3' }), y = g.quickTo(P, 'y', { duration: .16, ease: 'power3' });
  let lx = 0;
  addEventListener('mousemove', e => { x(e.clientX); y(e.clientY); P.style.setProperty('--v', clamp((e.clientX - lx) / 40, -1, 1).toFixed(2)); lx = e.clientX; }, { passive: true });
  const L = CFG.cur || {};
  MB.cursorLabel = k => { if (k && L[k]) { T.textContent = L[k]; P.classList.add('has-t', 'is-fan'); } else P.classList.remove('has-t', 'is-fan'); };
  document.addEventListener('mouseover', e => {
    P.classList.toggle('on-dark', !!e.target.closest(DARK));
    P.classList.remove('is-link', 'is-fan', 'has-t');
    const card = e.target.closest('[data-fan-card]');
    const el = e.target.closest('[data-cursor],a,button,select,label,input,textarea');
    if (el) { const k = el.dataset && el.dataset.cursor; P.classList.add('is-link'); if (k && L[k]) { T.textContent = L[k]; P.classList.add('has-t'); } }
    else if (card) { P.classList.add('is-fan'); T.textContent = L.look || ''; P.classList.add('has-t'); }
  });
  document.addEventListener('mouseleave', () => g.set(P, { opacity: 0 })); document.addEventListener('mouseenter', () => g.set(P, { opacity: 1 }));
}

/* ── шапка «Linha dos cílios»: 40 ресничек под плашкой вырастают по мере прокрутки страницы ── */
function header() {
  const hd = $('[data-hd]'); if (!hd) return; const ls = $$('.hd-lash path:not(.hd-lid)', hd); let lastN = -1;
  const on = y => {
    const max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? clamp(y / max) : 0;
    const n = Math.round(p * ls.length);
    if (n !== lastN) { ls.forEach((l, k) => l.classList.toggle('on', k < n)); lastN = n; }
    hd.classList.toggle('is-solid', y > 40);
  };
  if (MB.lenis) MB.lenis.on('scroll', l => on(l.scroll)); else addEventListener('scroll', () => on(scrollY), { passive: true });
  on(scrollY);
}

/* ── недельная сетка часов: сегодня + «сейчас» по Europe/Amsterdam ── */
function week() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const get = t => (parts.find(p => p.type === t) || {}).value;
  const di = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(get('weekday')), hm = +get('hour') + +get('minute') / 60;
  $$('[data-day]').forEach(li => li.classList.toggle('is-today', +li.dataset.day === di));
  $$('[data-week]').forEach(w => {
    const li = $(`[data-day="${di}"]`, w), now = $('[data-now]', w), nt = $('[data-now-t]', w);
    let open = false;
    if (li && li.dataset.h) { const [a, b] = li.dataset.h.split('-').map(s => +s.slice(0, 2) + +s.slice(3) / 60); open = hm >= a && hm < b; }
    if (nt) nt.textContent = (open ? CFG.open : CFG.shut) + ' · ' + (CFG.today || '') + ' ' + String(get('hour')).padStart(2, '0') + ':' + get('minute');
    if (now) now.classList.toggle('is-open', open);
    if (li) { const tr = $('.wk-track', li); if (tr && hm >= 9 && hm <= 17) { const m = document.createElement('i'); m.className = 'wk-dot'; m.style.setProperty('--x', ((hm - 9) / 8).toFixed(3)); tr.append(m); } }
  });
}

/* ── эффекты секций ── */
function sections() {
  if (!g || !ST) return;
  const heads = $$('.ff').filter(h => !h.closest('.cap') && !h.closest('.k3-end'));
  heads.forEach(h => { if (RM) { h.classList.add('is-in', 'ff-ready'); return; } ffPrep(h); ST.create({ trigger: h, start: 'top 88%', onEnter: () => fio(h, true), onLeaveBack: () => fio(h, false) }); });
  if (!RM && 'IntersectionObserver' in window) {   // страховка: заголовок в кадре 1.6 с → доигран
    const io = new IntersectionObserver(es => es.forEach(en => { const h = en.target; clearTimeout(h._fb); if (!en.isIntersecting) return;
      h._fb = setTimeout(() => { if (!h._shown) fio(h, true); }, 1600); }), { threshold: .4 });
    heads.forEach(h => io.observe(h));
  }
  if (RM) return;
  // манифест: слова загораются по скраб-скроллу, гигантская ресничка рисуется
  $$('.mf').forEach(m => {
    const ws = $$('.mw', m);
    ST.create({ trigger: m, start: 'top 70%', end: 'bottom 75%', scrub: true, onUpdate: s => { const n = Math.round(s.progress * ws.length * 1.1); ws.forEach((w, k) => w.classList.toggle('on', k < n)); } });
    $$('[data-mf-lash]', m).forEach((p, k) => g.fromTo(p, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', scrollTrigger: { trigger: m, start: 'top 80%', end: 'bottom 60%', scrub: true } }));
  });
  // прайс: полосы-минуты растут, на конце загибается curl
  $$('.pr-r').forEach(r => {
    g.fromTo($('.pr-bar i', r), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: r, start: 'top 90%', end: 'top 55%', scrub: true } });
    g.fromTo($('.pr-bar path', r), { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', scrollTrigger: { trigger: r, start: 'top 62%', end: 'top 50%', scrub: true } });
  });
  // 5.0: две гигантские строки навстречу
  $$('.rv').forEach(s => {
    g.fromTo($('.rv-a span', s), { xPercent: 0 }, { xPercent: -30, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'bottom top', scrub: true } });
    g.fromTo($('.rv-b span', s), { xPercent: -30 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'bottom top', scrub: true } });
    g.from($('.rv-card', s), { y: 80, rotate: -3, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 65%' } });
  });
  // недельная сетка: бары вырастают по дням
  $$('[data-week]').forEach(w => g.from($$('.wk-bar', w), { scaleX: 0, transformOrigin: '0 50%', duration: .9, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: w, start: 'top 80%' } }));
  // лента Copacabana: текст бежит по волне от скролла
  $$('[data-cp]').forEach(tp => ST.create({ trigger: tp.closest('section'), start: 'top bottom', end: 'bottom top', onUpdate: s => tp.setAttribute('startOffset', (-s.progress * 900).toFixed(1)) }));
  // плашка ресниц (treatments): ряды вырастают
  $$('.tile').forEach(t => g.from($$('.tl-r path', t), { scaleY: 0, transformOrigin: '50% 100%', transformBox: 'fill-box', duration: .6, ease: 'back.out(3)', stagger: .004, scrollTrigger: { trigger: t, start: 'top 85%' } }));
  // bento: заливка açaí из точки входа курсора
  $$('[data-fill]').forEach(el => {
    const set = e => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%'); };
    el.addEventListener('mouseenter', e => { set(e); el.classList.add('is-fill'); }); el.addEventListener('mouseleave', e => { set(e); el.classList.remove('is-fill'); });
  });
  // футер: буквы вордмарка поднимаются скраб-скроллом
  const ft = $('[data-ft]');
  if (ft) g.fromTo($$('.ft-word > span', ft), { yPercent: 60, opacity: .1 }, { yPercent: 0, opacity: 1, ease: 'none', stagger: .08, scrollTrigger: { trigger: $('.ft-word', ft), start: 'top bottom', end: 'bottom bottom', scrub: true } });
  // факты-флажки: лёгкое покачивание
  $$('.flags li').forEach((li, k) => g.to(li, { rotate: k % 2 ? 1.2 : -1.2, duration: 2.2 + k * .2, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
  // шаги записи (visit): веер шага раскрывается
  $$('.st-fan').forEach(f => g.from($$('path:not(.fan-lid)', f), { drawSVG: '0%', duration: .6, stagger: .06, scrollTrigger: { trigger: f, start: 'top 85%', containerAnimation: hzAnim() } }));
  // 404: ресничка срывается с века и ложится на «пол»
  if ($('.nf-svg')) g.timeline({ delay: .5, repeat: -1, repeatDelay: 1.4 })
    .set('.nf-fall', { x: 190, y: 100, rotate: 0, opacity: 1 })
    .to('.nf-fall', { x: 205, y: 140, rotate: 50, duration: .6, ease: 'power1.in' })
    .to('.nf-fall', { x: 175, y: 176, rotate: 100, duration: .6, ease: 'sine.inOut' })
    .to('.nf-fall', { x: 196, y: 196, rotate: 88, duration: .5, ease: 'bounce.out' })
    .to('.nf-fall', { opacity: 0, duration: .4, delay: 1 });
}
function hzAnim() { const s = ST.getAll().find(s => s.vars && s.vars.pin && s.trigger && s.trigger.matches && s.trigger.matches('[data-horizontal]')); return s ? s.animation : undefined; }

/* ── прелоадер (только главная, раз за сессию): закрытый глаз, 7 ресниц дорисовываются по честному счёту, глаз «моргает» ── */
function preloader(fromCC) {
  let seen = false; try { seen = !!sessionStorage.getItem('mb_seen'); } catch (e) {}
  const pre = $('.pre');
  if (!pre) return Promise.resolve();
  if (seen || fromCC || !g || FP != null || PP != null) { pre.remove(); return Promise.resolve(); }
  try { sessionStorage.setItem('mb_seen', '1'); } catch (e) {}
  const fast = RM, quick = DEMO;
  const n = $('.pre-n', pre), ls = $$('.pre-l', pre);
  ls.forEach(l => { const L = l.getTotalLength ? l.getTotalLength() : 60; l.style.strokeDasharray = L; l.style.strokeDashoffset = L; l._L = L; });
  const parts = { fonts: 0, film: 0, draw: 0 };
  document.fonts && document.fonts.ready.then(() => parts.fonts = 1);
  (MB.filmReady || Promise.resolve()).then(() => parts.film = 1);
  let fr = 0, lastT = performance.now(); const cnt = t => { if (t - lastT < 34) fr++; lastT = t; if (fr < 24) requestAnimationFrame(cnt); else parts.draw = 1; }; requestAnimationFrame(cnt);
  const t0 = performance.now(); let shown = 0, skip = false;
  if (!fast) setTimeout(() => { const s = () => skip = true; addEventListener('wheel', s, { once: true, passive: true }); addEventListener('touchstart', s, { once: true, passive: true }); addEventListener('keydown', s, { once: true }); }, 1000);
  return new Promise(res => {
    const tick = () => {
      const el = performance.now() - t0, target = Math.min(1, parts.fonts * .3 + parts.film * .4 + parts.draw * .3);
      shown += Math.min(1 / 30, (target - shown) * .12);
      if (target >= 1 && shown > .99) shown = 1;
      if (el > (quick ? 1400 : 4500) || skip || fast) shown = 1;
      n.textContent = String(Math.round(shown * 100)).padStart(3, '0');
      ls.forEach((l, k) => { const f = clamp(shown * 7 - k); l.style.strokeDashoffset = (l._L * (1 - f)).toFixed(1); });
      if (shown >= 1 && el > (fast ? 0 : 500)) {
        g.timeline({ onComplete: () => pre.remove() })
          .to($('.pre-eye', pre), { scaleY: .15, duration: fast ? .01 : .12, yoyo: true, repeat: 1, transformOrigin: '50% 50%', ease: 'power2.in' })
          .to($('.pre-in', pre), { y: -24, opacity: 0, duration: fast ? .01 : .3 }, fast ? 0 : .3)
          .to(pre, { clipPath: 'ellipse(160% 0% at 50% 0%)', duration: fast ? .01 : .8, ease: 'power3.inOut' }, fast ? 0 : .4);
        setTimeout(res, fast ? 0 : 600); MB.preDone = true; return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}

/* ── демо и стоп-кадры ── */
const topOf = el => el.getBoundingClientRect().top + scrollY;
function scrollToY(y) { if (MB.lenis) MB.lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); }
function stops() {
  const film = $('#film'), k = $('#bancada');
  if (FP != null && film) scrollToY(topOf(film) + Math.min(1, +FP) * (film.offsetHeight - innerHeight) + (+FP >= 1 ? innerHeight * .55 : 0));
  if (PP != null && k && !MB.SOLO) scrollToY(topOf(k) + (+PP) * (k.offsetHeight - innerHeight));
}
function demo() {
  const len = +(Q.get('len') || 40), film = $('#film'), k = $('#bancada');
  const H = document.documentElement.scrollHeight - innerHeight;
  const fEnd = film ? topOf(film) + film.offsetHeight - innerHeight : H * .4, kTop = k ? topOf(k) : H * .45, kEnd = k ? topOf(k) + k.offsetHeight - innerHeight : H * .7;
  const KS = film ? [[0, 0], [1.5, 0], [len * .42, fEnd], [len * .47, kTop], [len * .82, kEnd], [len * .84, kEnd], [len, H]] : [[0, 0], [1, 0], [len, H]];
  const ss = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const t0 = performance.now(); window.__demo = { t: 0, len };
  const f = () => {
    const t = (performance.now() - t0) / 1000; window.__demo.t = t; let y = H;
    for (let i = 0; i < KS.length - 1; i++) if (t <= KS[i + 1][0]) { const a = KS[i], b = KS[i + 1]; y = a[1] + (b[1] - a[1]) * ss((t - a[0]) / ((b[0] - a[0]) || 1)); break; }
    scrollToY(y); if (t < len) requestAnimationFrame(f); else window.__demo.done = true;
  };
  f();
}

/* ── старт ── */
async function start() {
  const fromCC = ccIn();
  if (g) { try { MK.init(); } catch (e) { console.warn('MK', e); } MB.lenis = MK.lenis; }
  if (MB.lenis) MB.lenis.stop();
  header(); cursor(); try { week(); } catch (e) { console.warn('week', e); }
  const film = $('[data-film]');
  if (film && !MB.SOLO) { try { const m = await import('/assets/js/film.js?v=' + ((window.MB_V || {}).film || '')); m.initFilm(film); } catch (e) { console.warn('film', e); } }
  if (MB.filmReady && ST) MB.filmReady.then(() => { ST.refresh(); if (FP != null || PP != null) stops(); });
  try { sections(); } catch (e) { console.warn('sections', e); }
  if ($('[data-look]')) { try { await import('/assets/js/look.js?v=' + ((window.MB_V || {}).look || '')); } catch (e) { console.warn('look', e); } }
  const kEls = $$('[data-bancada]');
  if (kEls.length) {
    const load = () => import('/assets/js/bancada3d.js?v=' + ((window.MB_V || {}).bancada3d || '')).then(m => kEls.forEach(el => m.initBancada(el, el.dataset.bancada))).catch(e => { console.warn('bancada3d', e); kEls.forEach(el => el.classList.add('no-gl')); });
    if (PP != null || DEMO || !film) await load(); else load();   // r3: 3D грузится и прогревает шейдеры во время прелоадера
  }
  await preloader(fromCC);
  body.classList.remove('is-locked'); if (MB.lenis) MB.lenis.start();
  const hero = $('.cap.is-on .ff'); if (hero) fio(hero, true);
  if (ST) { ST.refresh(); setTimeout(() => ST.refresh(), 800); }
  if (location.hash) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) setTimeout(() => MB.lenis ? MB.lenis.scrollTo(t, { offset: -90, immediate: true }) : t.scrollIntoView(), 300); }
  if (FP != null || PP != null) { setTimeout(stops, 300); setTimeout(stops, 1300); setTimeout(stops, 2600); }
  if (DEMO) setTimeout(demo, 400);
  dispatchEvent(new Event('mb:ready'));
}
start();
