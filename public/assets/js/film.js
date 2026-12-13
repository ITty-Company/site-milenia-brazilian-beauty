// Фильм «Fio a fio.»: один день рабочего стола Milenia Brazilian Beauty — 7 кадров k1–k7 + клипы c1–c6 (скраб по скроллу, mp4 -g 1).
// Механика — ijssalon-boschdijk/film.js. Список клипов приходит из build.py (window.FILM): есть клип → скраб, нет → ken-burns + растворение кадров.
// 13.12: все 6 клипов LTX — брак (руки/склейки), поэтому весь фильм = ken-burns + растворение. HUD: «FIO 0X / 07», веер (+1 ресничка на главу), волна-прогресс Copacabana.
const MB = window.MB || {};
const ATM = [['#efe6dc', '#c9b49c', '#f8f2ea'], ['#f1e5d6', '#c7ad8e', '#fbf3e8'], ['#f2e2cf', '#c3a684', '#fbf0e2'], ['#f0dcc4', '#bb9a74', '#faecd8'],
             ['#eed3b3', '#b38c62', '#f8e3c8'], ['#e9be8a', '#9c6c3a', '#f6d29c'], ['#2a3340', '#1B2530', '#f3d9b0']];
const NK = 7, HOLD = .55, UNITS = NK * HOLD + (NK - 1);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };

export function initFilm(sec) {
  const F = window.FILM || { k: [], c: [] };
  const mob = matchMedia('(max-width: 760px)').matches, RM = !!MB.RM;
  const cv = sec.querySelector('.film-cv'), ctx = cv.getContext('2d', { alpha: false });
  const caps = [...sec.querySelectorAll('.cap')], imp = sec.querySelector('.film-imp'), chn = sec.querySelector('[data-chn]'), dp = sec.querySelector('[data-dp]');
  const lashes = [...sec.querySelectorAll('.hf path:not(.fan-lid)')], hw = sec.querySelector('[data-hw]'), hint = sec.querySelector('.film-hint');
  const DP = caps.map(c => (c.querySelector('.lbl') || {}).textContent.split('· ').pop());
  const WORD = (window.MB_CFG || {}).fio || 'FIO';
  let dirty = true;
  const imgs = Array.from({ length: NK }, (_, i) => {
    const k = F.k && F.k[i]; if (!k) return null;
    const im = new Image(); im.decoding = 'async'; im.src = k.d;   // r2: и на mobile — полный кадр 1600 (кроп -m был размыт), якорь — низ (стол) im._ok = false;
    im.onload = () => { im._ok = true; dirty = true; }; im.onerror = () => { im._ok = false; };
    return im;
  });
  MB.filmReady = new Promise(res => { const f = imgs[0]; if (!f) return res(); if (f.complete && f.naturalWidth) return res(); f.addEventListener('load', res); f.addEventListener('error', res); setTimeout(res, 3500); });
  const vids = Array.from({ length: NK - 1 }, (_, i) => (F.c && F.c[i]) ? { src: F.c[i].mp4, el: null, ok: false } : null);
  function loadClip(i) {
    const v = vids[i]; if (!v || v.el) return;
    const el = v.el = document.createElement('video');
    el.muted = true; el.playsInline = true; el.preload = 'auto'; el.setAttribute('muted', ''); el.setAttribute('playsinline', '');
    el.addEventListener('loadeddata', () => { v.ok = true; dirty = true; });
    el.addEventListener('seeked', () => { dirty = true; });
    el.addEventListener('error', () => { v.ok = false; });
    el.src = v.src; el.load();
  }
  let dpr = 1, ps = 0, vis = true, last = performance.now(), TS = 0, lastLife = 0;
  function size() { dpr = Math.min(devicePixelRatio || 1, mob ? 1.5 : 1.75); cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); dirty = true; }
  addEventListener('resize', size); size();
  let MX = 0, MY = 0, mxs = 0, mys = 0, LAST = null;
  if (!mob && !RM) addEventListener('pointermove', e => { MX = e.clientX / innerWidth - .5; MY = e.clientY / innerHeight - .5; }, { passive: true });
  function cover(src, sw, sh, scale = 1, ox = 0, oy = 0, alpha = 1, main = false) {
    if (!sw || !sh) return;
    const cw = cv.width, ch = cv.height, r = Math.max(cw / sw, ch / sh) * scale * (mob ? 1.12 : 1), dw = sw * r, dh = sh * r;
    const x = (cw - dw) / 2 + ox * cw - mxs * cw * .008, y = (mob ? (ch - dh) * .96 : (ch - dh) / 2) + oy * ch - mys * ch * .006;
    ctx.globalAlpha = alpha; ctx.drawImage(src, x, y, dw, dh); ctx.globalAlpha = 1;
    if (main) LAST = { x, y, dw, dh };
  }
  // r2: живое движение внутри кадра — пыль в луче окна, свечение кольцевой лампы, мягкий луч (по главам)
  const RING = [[.25, .22], [.256, .24], [.265, .24], [.244, .25], [.268, .23], [.232, .33], [.235, .32]];
  const GLOW = [0, .55, .75, .6, .6, .1, 1], DUST = [.5, .75, .6, .7, .8, 1, .12], BEAM = [.25, .35, .3, .35, .45, .9, 0];
  const motes = Array.from({ length: mob ? 34 : 70 }, () => ({ x: Math.random() * .42, y: .08 + Math.random() * .75, s: .4 + Math.random() * 1.4, v: .2 + Math.random() * .8, p: Math.random() * 6 }));
  function life(ci, mixNext, tsec) {
    if (!LAST || RM) return;
    const { x, y, dw, dh } = LAST, lerp = (a, b) => a + (b - a) * mixNext, n = Math.min(6, ci + 1);
    const g = lerp(GLOW[ci], GLOW[n]), d = lerp(DUST[ci], DUST[n]), b = lerp(BEAM[ci], BEAM[n]);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    if (b > .01) {   // луч из окна слева
      const gr = ctx.createLinearGradient(x, y, x + dw * .55, y + dh * .75);
      gr.addColorStop(0, `rgba(255,236,200,${(.22 * b * (.85 + .15 * Math.sin(tsec * .7))).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,236,200,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x, y + dh * .05); ctx.lineTo(x + dw * .12, y + dh * .02); ctx.lineTo(x + dw * .62, y + dh * .95); ctx.lineTo(x + dw * .3, y + dh); ctx.closePath(); ctx.fill();
    }
    if (d > .01) motes.forEach(m => {   // пыль дрейфует в луче
      const u = (m.y - tsec * .006 * m.v) % 1, py = y + ((u + 1) % 1) * dh * .85, px = x + (m.x + .015 * Math.sin(tsec * .4 * m.v + m.p) + (1 - u) * .08) * dw;
      ctx.fillStyle = `rgba(255,246,226,${(d * .55 * (.5 + .5 * Math.sin(tsec * 1.3 + m.p))).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(px, py, m.s * (cv.width / 1400) * 1.6, 0, 6.283); ctx.fill();
    });
    const cup = ci === 5 ? 1 - mixNext : (n === 5 ? mixNext : 0);
    if (cup > .02) {   // r3: пар от чашки (k6) и тень рамы окна, ползущая по столу
      const cx = x + .38 * dw, cy = y + .7 * dh, sc = dw / 1400;
      for (let k = 0; k < 3; k++) {
        const ph = tsec * .6 + k * 2.1, al = cup * .38 * (.6 + .4 * Math.sin(ph));
        ctx.strokeStyle = `rgba(255,252,246,${al.toFixed(3)})`; ctx.lineWidth = 10 * sc; ctx.shadowColor = 'rgba(255,255,255,.6)'; ctx.shadowBlur = 12 * sc; ctx.lineCap = 'round'; ctx.beginPath();
        for (let j = 0; j <= 12; j++) { const u = j / 12, px = cx + (k - 1) * 9 * sc + Math.sin(u * 5 + ph) * 10 * sc * u, py = cy - u * 120 * sc - ((tsec * 14) % 20) * sc * .3; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = 'multiply';
      const sx = x + dw * (.18 + .03 * Math.sin(tsec * .15));
      ctx.fillStyle = `rgba(150,105,60,${(.16 * cup).toFixed(3)})`;
      for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(sx + k * dw * .17, y + dh * .66); ctx.lineTo(sx + k * dw * .17 + dw * .025, y + dh * .66); ctx.lineTo(sx + k * dw * .17 + dw * .11, y + dh); ctx.lineTo(sx + k * dw * .17 + dw * .07, y + dh); ctx.closePath(); ctx.fill(); }
      ctx.globalCompositeOperation = 'screen';
    }
    if (g > .01) {   // кольцевая лампа «дышит»
      const [rx, ry] = RING[mixNext > .5 ? n : ci], cx = x + rx * dw, cy = y + ry * dh, R = dw * .085;
      const rg = ctx.createRadialGradient(cx, cy, R * .3, cx, cy, R * 2.4);
      const fl = ci === 6 ? .7 + .2 * Math.sin(tsec * 2.3) + .1 * Math.sin(tsec * 17) * Math.sin(tsec * .9) : .85 + .15 * Math.sin(tsec * 2.1);   // r4: в главе 07 кольцо заметно мерцает
      rg.addColorStop(0, `rgba(255,248,232,${((ci === 6 ? .55 : .32) * g * fl).toFixed(3)})`); rg.addColorStop(1, 'rgba(255,248,232,0)');
      ctx.fillStyle = rg; ctx.fillRect(cx - R * 2.5, cy - R * 2.5, R * 5, R * 5);
    }
    ctx.restore();
  }
  function atmos(i, alpha = 1) {   // пока кадр грузится — атмосфера главы: песочная стена, полоса волнистой плитки, дубовый стол
    const [a, b, c] = ATM[i], cw = cv.width, ch = cv.height;
    ctx.globalAlpha = alpha;
    const gr = ctx.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, c); gr.addColorStop(.6, a); gr.addColorStop(1, b);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = 'rgba(80,50,40,.35)'; ctx.lineWidth = ch * .012; ctx.beginPath();
    for (let x = 0; x <= cw; x += 8) { const y = ch * .42 + Math.sin(x / cw * 30) * ch * .01; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    ctx.fillStyle = 'rgba(205,160,105,.9)'; ctx.fillRect(0, ch * .72, cw, ch * .28);
    ctx.globalAlpha = 1;
  }
  function frame(i, scale, ox, alpha) { const im = imgs[i]; if (im && im._ok) cover(im, im.naturalWidth, im.naturalHeight, scale, ox, 0, alpha, true); else atmos(i, alpha); }
  function seg(p) {
    let u = clamp(p) * UNITS;
    for (let i = 0; i < NK; i++) {
      if (u <= HOLD) return { i, t: 0, hold: true, h: u / HOLD };
      u -= HOLD;
      if (i < NK - 1) { if (u <= 1) return { i, t: u, hold: false }; u -= 1; }
    }
    return { i: NK - 1, t: 0, hold: true, h: 1 };
  }
  // ken-burns по главе: у каждой своя точка наезда (стол / лампа / плитка), чтобы соседние главы не были одинаковыми
  const KB = [[0, .02], [-.01, .03], [.0, .035], [.012, .03], [-.012, .03], [.0, .02], [.0, 0]];
  function draw(p) {
    const s = seg(p);
    ctx.fillStyle = '#1B2530'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (s.hold) { frame(s.i, 1 + (RM ? 0 : .025 * s.h), 0, 1); life(s.i, 0, TS); return s; }
    loadClip(s.i); loadClip(s.i + 1); loadClip(s.i + 2);
    const v = vids[s.i];
    if (v && v.ok && v.el && v.el.duration) {
      const target = s.t * (v.el.duration - .05);
      if (!v.el.seeking && Math.abs(v.el.currentTime - target) > 1 / 60) { try { v.el.currentTime = target; } catch (e) {} }
      cover(v.el, v.el.videoWidth, v.el.videoHeight, 1 + (RM ? 0 : .025 * (1 - s.t)), 0, 0, 1, true); life(s.i, s.t, TS);
      return s;
    }
    // нет клипа → ken-burns: мягкий наезд на кадр k_i (камера «подходит к столу») и растворение в k_i+1 с обратным наездом
    const t = s.t, kb = RM ? 0 : 1, [ox, oy] = KB[s.i];
    cover0(s.i, 1.025 + .07 * ss(t) * kb, ox * t * kb, oy * t * kb * .5, 1);
    // r3: мягкий вайп-маска слева направо (как свет из окна), без «предмет появился»: следующий кадр проступает за полосой света
    const a = ss((t - .2) / .6);
    if (a > 0) wipe(s.i + 1, 1.08 - .055 * ss(t) * kb, -ox * (1 - t) * kb, a);
    life(s.i, a, TS);
    return s;
  }
  const off = document.createElement('canvas'), octx = off.getContext('2d');
  function wipe(i, sc, ox, a) {
    const im = imgs[i]; if (!im || !im._ok || RM) { cover0(i, sc, ox, 0, a); return; }
    const cw = cv.width, ch = cv.height; if (off.width !== cw || off.height !== ch) { off.width = cw; off.height = ch; }
    const r = Math.max(cw / im.naturalWidth, ch / im.naturalHeight) * sc * (mob ? 1.12 : 1), dw = im.naturalWidth * r, dh = im.naturalHeight * r;
    const x = (cw - dw) / 2 + ox * cw - mxs * cw * .008, y = (mob ? (ch - dh) * .96 : (ch - dh) / 2) - mys * ch * .006;
    octx.globalCompositeOperation = 'source-over'; octx.clearRect(0, 0, cw, ch); octx.drawImage(im, x, y, dw, dh);
    const e = -.35 + a * 1.7, gr = octx.createLinearGradient(0, 0, cw, ch * .25);   // край вайпа — мягкая диагональ
    gr.addColorStop(clamp(e - .3), 'rgba(0,0,0,1)'); gr.addColorStop(clamp(e), 'rgba(0,0,0,0)');
    octx.globalCompositeOperation = 'destination-in'; octx.fillStyle = gr; octx.fillRect(0, 0, cw, ch);
    ctx.drawImage(off, 0, 0);
    if (a > .02 && a < .98) {   // полоса света на кромке
      ctx.save(); ctx.globalCompositeOperation = 'screen'; const g2 = ctx.createLinearGradient(0, 0, cw, ch * .25);
      g2.addColorStop(clamp(e - .32), 'rgba(255,240,215,0)'); g2.addColorStop(clamp(e - .15), `rgba(255,240,215,${(.28 * Math.sin(Math.PI * a)).toFixed(3)})`); g2.addColorStop(clamp(e), 'rgba(255,240,215,0)');
      ctx.fillStyle = g2; ctx.fillRect(0, 0, cw, ch); ctx.restore();
    }
    if (a >= .5) LAST = { x, y, dw, dh };
  }
  function cover0(i, sc, ox, oy, a) { const im = imgs[i]; if (im && im._ok) cover(im, im.naturalWidth, im.naturalHeight, sc, ox, oy, a, a >= .5 || !LAST); else atmos(i, a); }
  let cur = 0;
  function chapter(i) {
    if (i === cur) return;
    const next = caps[i];
    caps.forEach((c, k) => { if (k !== i && c.classList.contains('is-on')) { c.classList.remove('is-on'); MB.fio && MB.fio(c.querySelector('.ff'), false, true); } });
    if (next) { next.classList.add('is-on'); MB.fio && MB.fio(next.querySelector('.ff'), true); }
    cur = i;
  }
  const chIdx = s => s.hold ? s.i : (s.t >= .5 ? s.i + 1 : s.i);
  let lastN = -1, hwLen = 0;
  if (hw) { try { hwLen = hw.getTotalLength(); } catch (e) { hwLen = 640; } hw.style.strokeDasharray = hwLen; hw.style.strokeDashoffset = hwLen; }
  function hudUp(p, s) {
    const ci = chIdx(s);
    const txt = WORD + ' 0' + (ci + 1) + ' / 07';
    if (chn && chn.textContent !== txt) { chn.textContent = txt; if (window.gsap && !RM) window.gsap.fromTo(chn, { yPercent: -60, opacity: .2 }, { yPercent: 0, opacity: 1, duration: .45, ease: 'back.out(2.2)' }); }
    if (dp && DP[ci] && dp.textContent !== DP[ci]) dp.textContent = DP[ci];
    if (ci !== lastN) {   // +1 ресничка в веере
      lashes.forEach((el, k) => { const on = k <= ci; if (on !== el.classList.contains('on')) { el.classList.toggle('on', on); if (on && window.gsap && !RM) window.gsap.fromTo(el, { drawSVG: '0%' }, { drawSVG: '100%', duration: .6, ease: 'power2.out' }); } });
      lastN = ci;
    }
    if (hw) hw.style.strokeDashoffset = (hwLen * (1 - p)).toFixed(1);
    chapter(ci);
    sec.classList.toggle('is-dusk', ci >= 6);
    if (hint) hint.style.opacity = p > .02 ? 0 : 1;
    if (imp) imp.classList.toggle('is-on', ci === 0 && p < .05);
  }
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) { loadClip(0); loadClip(1); } }, { rootMargin: '100% 0px' }).observe(sec);
  function progress() { const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); }
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
    if (!vis) return;
    const p = progress();
    const k = RM ? 1 : 1 - Math.exp(-9 * dt), np = ps + (p - ps) * k;
    TS = now / 1000; mxs += (MX - mxs) * .06; mys += (MY - mys) * .06;
    const moving = Math.abs(np - ps) > 1e-5 || dirty;
    if (moving || (!RM && now - lastLife > 33)) { lastLife = now; ps = Math.abs(p - np) < 1e-4 ? p : np; const s = draw(ps); if (moving) hudUp(ps, s); dirty = false; }
  }
  requestAnimationFrame(loop);
  MB.film = { seg, get p() { return ps; }, clips: vids.map(v => !!v) };
}
