'use strict';
// Живность и движение: небо и сумерки, спил и колесо катятся от прокрутки, птицы над крышей, светлячки, лампы у брони.
(() => {
const sl = (a, b) => a + Math.random() * (b - a), spat = t => new Promise(r => setTimeout(r, t));

/* ---------- блоки появляются один раз ---------- */
const poy = $$('.poy');
if (tiho.matches) poy.forEach(e => e.classList.add('est'));
else { const o = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('est'); o.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); poy.forEach(e => o.observe(e)); }

/* ---------- лампы: провод висит дугами, свет идёт по очереди ---------- */
const lampy = $('#lampy'), bron = $('#bron'); let shirina = 0;
function povesit() {
  const W = lampy.clientWidth; if (!W || W === shirina) return; shirina = W;
  const uzko = W < 721, dug = Math.max(1, Math.round(W / 480)), na = 4, L = W / dug, y0 = -6, prov = uzko ? 34 : 52, m = uzko ? .8 : 1.1; let d = '', l = '', n = 0;
  for (let i = 0; i < dug; i++) {
    d += `M${(i * L).toFixed(1)} ${y0}Q${((i + .5) * L).toFixed(1)} ${y0 + prov * 2} ${((i + 1) * L).toFixed(1)} ${y0}`;
    for (let j = 0; j < na; j++) { const t = (j + .5) / na, y = y0 + prov * 4 * t * (1 - t); l += `<g class="lampa" transform="translate(${((i + t) * L).toFixed(1)} ${y.toFixed(1)}) scale(${m})"><g class="halo" fill="#ffd257"><circle cy="31" r="46" opacity=".07"/><circle cy="31" r="30" opacity=".11"/></g><path d="M0-1V8" stroke="#5c646c" stroke-width="2"/><rect x="-5" y="7" width="10" height="11" rx="2" fill="#5c646c"/><path class="kolba" stroke-width="1.5" d="M-4.5 18C-5 23-11 26-11 33.500A11 11 0 0 0 11 33.500C11 26 5 23 4.500 18Z"/><path class="nit" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" d="M-2.500 19L-4 31L-1.500 27L0 32L1.500 27L4 31L2.500 19"/></g>`; n++; }
  }
  lampy.innerHTML = `<path d="${d}" fill="none" stroke="#5c646c" stroke-width="2.5"/>${l}`;
  if (bron.classList.contains('svetlo')) $$('.lampa', lampy).forEach(x => x.classList.add('gorit'));
}
async function zazhech() {
  if (bron.classList.contains('svetlo')) return;
  for (const x of $$('.lampa', lampy)) { x.classList.add('gorit'); if (!tiho.matches) await spat(innerWidth < 721 ? 190 : 120); }
  bron.classList.add('svetlo');
}
povesit(); addEventListener('resize', povesit);
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); zazhech(); } }, { rootMargin: '0px 0px -45% 0px' }).observe($('#vecher'));

if (tiho.matches) return;

/* ---------- что катится и качается от прокрутки ---------- */
let geroyH = $('#geroy').offsetHeight; addEventListener('resize', () => geroyH = $('#geroy').offsetHeight);
const kat = $$('[data-kat]').map(el => ({ el, r: el.parentElement, vpravo: el.dataset.kat === 'prav', x: null })), par = $$('[data-par]').map(el => ({ el, r: el.parentElement, k: +el.dataset.par, x: null })), kach = $$('[data-kach]').map(el => ({ el, r: el.parentElement, x: null }));
let idet = false;
// первый экран: небо и название чуть отстают от дома. Бронь: сумерки переходят в ночь, пока блок въезжает на экран
const nebo = $('.nebo'), zag = $('.geroy h1'), zakat = $$('.zakat'), vech = $('#vecher'); let temno = -1;
function kadr() {
  const h = innerHeight; let dalshe = false;
  if (scrollY < geroyH) { const y = scrollY; nebo.style.translate = `0 ${(y * .16).toFixed(1)}px`; zag.style.translate = `0 ${(y * .24).toFixed(1)}px`; }
  { const n = Math.min(1, Math.max(0, (h * .92 - vech.getBoundingClientRect().top) / (h * .74))), q = +(n * n * (3 - 2 * n)).toFixed(3); if (q !== temno) { temno = q; zakat.forEach(z => z.style.opacity = 1 - q); } }
  const k = o => { const q = o.r.getBoundingClientRect(); if (q.bottom < -80 || q.top > h + 80) { o.x = null; return null; } return Math.min(1, Math.max(0, (h - q.top) / (h + q.height))); };
  const tuda = (o, c) => { o.x = o.x === null ? c : o.x + (c - o.x) * .14; if (Math.abs(c - o.x) > .15) dalshe = true; else o.x = c; return o.x; };
  for (const o of kat) { const p = k(o); if (p === null) continue; // путь равен длине окружности, поэтому не скользит
    const d = o.el.clientWidth || o.el.getBoundingClientRect().width, W = o.r.clientWidth, x = tuda(o, (o.vpravo ? p : 1 - p) * (W + d * .6) - d * .8); o.el.style.transform = `translateX(${x.toFixed(1)}px) rotate(${(x / (Math.PI * d) * 360).toFixed(1)}deg)`; }
  for (const o of par) { const p = k(o); if (p === null) continue; o.el.style.translate = `0 ${tuda(o, (p - .5) * h * o.k * 2).toFixed(1)}px`; o.el.style.rotate = `${(o.x * .09).toFixed(2)}deg`; }
  for (const o of kach) { const p = k(o); if (p === null) continue; o.el.style.rotate = `${tuda(o, Math.sin(p * 9) * 16).toFixed(2)}deg`; }
  idet = dalshe; if (dalshe) requestAnimationFrame(kadr);
}
const tolk = () => { if (!idet) { idet = true; requestAnimationFrame(kadr); } };
addEventListener('scroll', tolk, { passive: true }); addEventListener('resize', tolk); tolk();

/* ---------- птицы над крышей ---------- */
const geroy = $('#geroy'), stai = $('#stai'), fasad = $('#fasad'), ptica = $('#ptica');
let vidno = true; new IntersectionObserver(([e]) => { vidno = e.isIntersecting; nebo.style.animationPlayState = vidno ? 'running' : 'paused'; }).observe(geroy);
const ptitsaSvg = '<svg viewBox="0 0 44 40"><path class="kr2" fill="#57565a" d="M19 22C20 14 25 6 35 1C33 9 30 16 25 23Z"/><path fill="currentColor" d="M6 21.5L9.500 20C11 18.200 14 18 16 19C21 19.600 26 20.600 30 21.500L41 19.500L35 22.800L40 27L29 24.300C24 26 16 26 12 24.200C9.800 23.600 9 22.600 6 21.500Z"/><path class="kr1" fill="currentColor" d="M16 22C15 14 10 5 2 0C13 2 23 10 26 23Z"/></svg>';
function vzmah(el) { // крылья: несколько взмахов и планирование
  const f = [[0, 1], [.1, -.55], [.2, 1], [.3, -.55], [.4, 1], [.5, -.55], [.62, .8], [.86, .62], [1, 1]].map(([offset, y]) => ({ offset, transform: `scaleY(${y})`, easing: 'ease-in-out' }));
  return $$('.kr1,.kr2', el).map(k => k.animate(f, { duration: 1350, iterations: Infinity, delay: -sl(0, 1300) }));
}
// летит по точкам [x, y]; клюв смотрит влево, вправо отражаем
async function letit(tochki, ms, m, sloy = stai, easing = 'linear') {
  const el = document.createElement('span'), vpr = tochki.at(-1)[0] > tochki[0][0]; el.className = 'let'; el.innerHTML = ptitsaSvg; sloy.append(el); vzmah(el);
  const a = el.animate(tochki.map(([x, y]) => ({ transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${vpr ? -m : m},${m})` })), { duration: ms, easing, fill: 'both' });
  try { await a.finished; } catch { } el.remove();
}
function put(x0, y0, x1, y1, volna, n = 24) { const f = sl(0, 6); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * 7 + f) * volna * Math.sin(t * Math.PI)]; }); }
async function staya() {
  for (await spat(1600); ; await spat(sl(9000, 19000))) {
    if (!vidno || document.hidden) continue;
    const W = geroy.clientWidth, H = fasad.offsetHeight, v = Math.random() < .5, n = 1 + Math.floor(sl(0, 3)), y = H * sl(.1, .24), k = W < 721 ? .74 : 1;
    await Promise.all(Array.from({ length: n }, async (_, i) => { await spat(i * sl(260, 520)); const dy = i * sl(12, 26); await letit(put(v ? -50 : W + 20, y + dy, v ? W + 20 : -50, y * sl(.6, 1.2) + dy, 16), (W < 721 ? 6200 : 10500) * sl(.9, 1.1), k * sl(.72, .95)); }));
  }
}
// одна садится на конёк; коснулись, улетела
function konyok() { // точка на скате крыши в кадре, с учётом обрезки фото
  const W = fasad.offsetWidth, H = fasad.offsetHeight, m = Math.max(W / 2600, H / 1713), [px, py] = getComputedStyle(fasad).objectPosition.split(' ').map(v => parseFloat(v) / 100); return [fasad.offsetLeft + (W - 2600 * m) * px + 2600 * m * U[0], fasad.offsetTop + (H - 1713 * m) * py + 1713 * m * U[1]];
}
const U = [.655, .3640];
ptica.innerHTML = '<div class="sidit"><svg viewBox="0 0 64 64"><path d="M28 52l-1 11M36 52l-1 11" stroke="#26231f" stroke-width="2.4" stroke-linecap="round"/><path fill="#34322f" d="M2 27L12 23C13 13 22 7 31 10C37 12 40 17 42 23C47 31 54 39 63 49L60 53L49 49C43 55 33 57 25 53C14 47 11 37 12 29Z"/><path fill="#e9e4d6" d="M13 30C14 34 17 35 20 34C27 37 33 44 36 54C32 55 28 54 25 53C15 47 12 38 13 30Z"/><path fill="#1f1d1b" d="M27 27C37 27 47 36 57 48C46 47 33 43 27 27Z"/><circle cx="20" cy="20" r="2.200" fill="#fffdf4"/></svg></div>';
const sidit = $('.sidit', ptica), telo = $('svg', sidit); let spugnuli = () => { };
const stat = () => { const [x, y] = konyok(); ptica.style.transform = `translate(${x}px,${y}px)`; }; stat(); addEventListener('resize', stat);
sidit.addEventListener('click', () => spugnuli());
(async () => {
  for (await spat(2600); ; await spat(sl(14000, 26000))) {
    if (!vidno || document.hidden) continue;
    const W = geroy.clientWidth, k = W < 721 ? .8 : .95; let [x, y] = konyok(); const sx = x - 24, sy = y - 36;
    await letit([[W + 30, y * .35], [W * .75 + x * .25, y * .5], [x + (W - x) * .25, y * .78], [sx + 26, sy - 6], [sx, sy]], 2600, k, geroy, 'cubic-bezier(.3,.5,.5,1)');
    stat(); sidit.classList.add('tut');
    const konets = Date.now() + sl(15000, 26000); let pora = false; const klik = new Promise(r => spugnuli = () => { pora = true; r(); });
    while (!pora && Date.now() < konets) { // вертится и подпрыгивает
      await Promise.race([spat(sl(1300, 3800)), klik]); if (pora) break;
      telo.animate(Math.random() < .6 ? [{ transform: 'rotate(0)' }, { transform: 'rotate(-9deg)', offset: .3 }, { transform: 'rotate(-9deg)', offset: .7 }, { transform: 'rotate(0)' }] : [{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }], { duration: sl(260, 620), easing: 'ease-in-out' });
    }
    sidit.classList.remove('tut'); [x, y] = konyok();
    await letit([[x - 24, y - 36], [x - 60, y - 70], [x - W * .22, y * .5], [-60, y * .12]], 2300, k, geroy, 'cubic-bezier(.4,.1,.8,.7)');
  }
})(); staya();

/* ---------- светлячки у вечернего дома ---------- */
const vecher = $('#vecher'); let noch = false; new IntersectionObserver(([e]) => noch = e.isIntersecting).observe(vecher);
for (let i = 0; i < (innerWidth < 721 ? 5 : 8); i++) (async () => {
  const s = document.createElement('i'); s.className = 'svetlyak'; vecher.append(s);
  for (let x = sl(.04, .96), y = sl(.62, .92); ; await spat(sl(900, 5200))) {
    if (!noch || document.hidden) { await spat(700); continue; }
    const W = vecher.clientWidth, H = vecher.clientHeight, x2 = Math.min(.97, Math.max(.03, x + sl(-.09, .09))), y2 = Math.min(.94, Math.max(.56, y + sl(-.1, .1))), xm = (x + x2) / 2 + sl(-.03, .03), ym = (y + y2) / 2 + sl(-.05, .05), p = sl(.55, 1);
    const T = (a, b, o) => ({ transform: `translate(${(a * W).toFixed(1)}px,${(b * H).toFixed(1)}px)`, opacity: o, easing: 'ease-in-out' });
    await s.animate([T(x, y, 0), { ...T((x + xm) / 2, (y + ym) / 2, p), offset: .25 }, { ...T(xm, ym, p * .35), offset: .5 }, { ...T((xm + x2) / 2, (ym + y2) / 2, p), offset: .72 }, T(x2, y2, 0)], { duration: sl(4200, 7600) }).finished; x = x2; y = y2;
  }
})();
})();
