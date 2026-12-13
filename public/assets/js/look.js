// «Build your look» — конфигуратор (treatments): только 6 услуг и цен с Fresha (window.MB_LOOK из build.py). Итог = сумма цен, время = сумма минут.
// Глаз-SVG: ресницы перерисовываются «ресничка за ресничкой» (DrawSVG stagger): natural / Classic (длиннее к внешнему углу) / Luxury (веера) / Lift (изгиб вверх);
// бровь: shaping = контур, henna = заливка. Список итога — GSAP Flip.
const MB = window.MB || {}, g = window.gsap, D = window.MB_LOOK || { s: {} };
const form = document.querySelector('[data-look-form]'), sum = document.querySelector('[data-look-sum]');
const totEl = document.querySelector('[data-look-total]'), timeEl = document.querySelector('[data-look-time]');
const eye = document.querySelector('.le'), lashes = eye ? [...eye.querySelectorAll('.le-l')] : [];
const bO = eye && eye.querySelector('.le-brow-o'), bF = eye && eye.querySelector('.le-brow-f');
const bez = (t, a, b, c, d) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
const P = [[60, 170], [140, 236], [260, 236], [340, 170]];
function lashPath(k, n, mode) {
  const t = .04 + .92 * k / (n - 1);
  const x = bez(t, P[0][0], P[1][0], P[2][0], P[3][0]), y = bez(t, P[0][1], P[1][1], P[2][1], P[3][1]);
  const dx = 3 * ((1 - t) ** 2 * (P[1][0] - P[0][0]) + 2 * (1 - t) * t * (P[2][0] - P[1][0]) + t * t * (P[3][0] - P[2][0]));
  const dy = 3 * ((1 - t) ** 2 * (P[1][1] - P[0][1]) + 2 * (1 - t) * t * (P[2][1] - P[1][1]) + t * t * (P[3][1] - P[2][1]));
  const l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;   // нормаль наружу (вниз)
  const tx = dx / l, ty = dy / l;
  let L = 12 + 4 * t; if (mode === 'classic') L = 18 + 20 * t; if (mode === 'luxury') L = 20 + 18 * t; if (mode === 'lift') L = 16 + 12 * t;
  const f = (a, len) => { const ex = x + (nx * Math.cos(a) + tx * Math.sin(a)) * len, ey = y + (ny * Math.cos(a) + ty * Math.sin(a)) * len; return [ex, ey]; };
  if (mode === 'lift') {   // лифт: изгиб вниз и вверх-наружу
    const [mx, my] = f(.2, L * .55); const ex = mx + tx * L * .35, ey = my - L * .55;
    return `M${x.toFixed(1)} ${y.toFixed(1)}Q${mx.toFixed(1)} ${(my + 6).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  }
  if (mode === 'luxury') {   // веер из 3 волокон из одной точки
    return [-.32, 0, .32].map(a => { const [ex, ey] = f(a + .25 * t, L); const [cx, cy] = f(a * .4, L * .5); return `M${x.toFixed(1)} ${y.toFixed(1)}Q${(cx + tx * 3).toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`; }).join('');
  }
  const [ex, ey] = f(.35 * t, L); const [cx, cy] = f(.05, L * .5);
  return `M${x.toFixed(1)} ${y.toFixed(1)}Q${(cx + tx * 4).toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}
let lastMode = null;
function drawEye(lash, brow) {
  const mode = lash || 'natural';
  if (mode !== lastMode) {
    lashes.forEach((p, k) => p.setAttribute('d', lashPath(k, lashes.length, mode)));
    eye.dataset.mode = mode;
    if (g && !MB.RM && window.DrawSVGPlugin) g.fromTo(lashes, { drawSVG: '0%' }, { drawSVG: '100%', duration: .45, ease: 'power2.out', stagger: .03 });
    lastMode = mode;
  }
  const sh = brow.includes('shape'), he = brow.includes('henna');
  if (g && !MB.RM) { g.to(bO, { opacity: sh || he ? 1 : .25, duration: .4 }); g.to(bF, { opacity: he ? 1 : 0, duration: .5 }); }
  else { bO.style.opacity = sh || he ? 1 : .25; bF.style.opacity = he ? 1 : 0; }
}
const fmtM = m => m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`;
function update(anim = true) {
  if (!form) return;
  const fd = new FormData(form), lash = fd.get('lash') || '', brow = fd.get('brow') || '', lip = fd.get('lip');
  const ids = [lash, ...brow.split('+'), lip || ''].filter(Boolean);
  const state = g && window.Flip && anim && !MB.RM ? window.Flip.getState(sum.children) : null;
  sum.innerHTML = '';
  let tot = 0, mn = 0, mx = 0, from = false;
  ids.forEach(id => { const s = D.s[id]; if (!s) return; tot += s.p; mn += s.m; mx += id === 'luxury' ? 90 : s.m; from = from || s.from;
    const li = document.createElement('li'); li.dataset.flipId = id; li.innerHTML = `<b></b><span></span>`; li.querySelector('b').textContent = s.n; li.querySelector('span').textContent = (s.from ? D.from + ' ' : '') + '€' + s.p + ' · ' + s.d; sum.append(li); });
  if (!ids.length) { const li = document.createElement('li'); li.className = 'ls-empty'; li.textContent = D.empty; sum.append(li); }
  totEl.textContent = (from ? D.from + ' ' : '') + '€' + tot;
  timeEl.textContent = !mn ? '0 min' : mn === mx ? fmtM(mn) : fmtM(mn) + '–' + fmtM(mx);
  if (state) window.Flip.from(state, { duration: .5, ease: 'power3.out', absolute: true, onEnter: els => g.fromTo(els, { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: .45 }), onLeave: els => g.to(els, { opacity: 0, duration: .2 }) });
  if (g && anim && !MB.RM) g.fromTo(totEl, { scale: 1.15 }, { scale: 1, duration: .5, ease: 'back.out(3)' });
  if (eye) drawEye(lash, brow);
}
if (form) { form.addEventListener('change', () => update(true)); form.addEventListener('submit', e => e.preventDefault()); update(false); }
