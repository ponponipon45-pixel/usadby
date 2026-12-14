'use strict';
// Зима: блок виден с ноября по февраль, сам появляется и сам уходит. Крыша под снегом, гирлянда, ёлка и камин нарисованы кодом.
// Ёлка и камин срисованы с фото хозяйки: шпиль, мишура двух цветов, белый горшок; кирпич, полка с часами, рога.
(() => {
const z = $('#zima'), den = segodnya(), m = chisla(den)[1];
if (m > 2 && m < 11) return;
z.hidden = false; $$('[data-zimoy]').forEach(e => e.hidden = false); $$('[data-ne-zimoy]').forEach(e => e.hidden = true);
// после 31 декабря Новый год уже не продаём, остаются зимние выходные
const god = m > 2 ? chisla(den)[0] : 0; if (!god) { $('#z-ng').hidden = true; z.classList.add('bez-ng'); }

/* ---------- кнопки ---------- */
$('#ng-kn').onclick = () => {
  if (forma.classList.contains('sdano')) zanovo();
  const a = `${god}-12-31`, b = `${god + 1}-01-02`, zan = () => net(a) || net(plus(a, 1));
  if (zan() && dom() !== 'Оба дома') { const bylo = dom(), drugoy = bylo === 'Дом-1' ? 'Дом-2' : 'Дом-1'; forma.elements.dom.value = drugoy; if (zan()) forma.elements.dom.value = bylo; smenaDoma(); }
  mes = [god, 11]; { const s = narisovat(); setka.replaceWith(s); setka = s; }
  if (zan()) { ot = po = null; skazat('Извините, на Новый год уже занято. Посмотрите праздничные дни, со 2 по 7 января.', true); }
  else { ot = a; po = b; skazat(`Новый год: ${period(a, b)}, двое суток. ${svobodno()}`); }
  obnovit(true); $('#kal').scrollIntoView({ behavior: tiho.matches ? 'auto' : 'smooth', block: 'center' });
};
$('#zv-kn').onclick = () => $('#blizh').click();

/* ---------- рисуем ---------- */
const sluch = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const f = v => v.toFixed(1), LAMPY = ['#ffd257', '#fff0c4', '#ef6a4e', '#9ccbd6'];
// пушистая полоса вдоль кривой: из неё и мишура, и еловая гирлянда
function puh(tochka, shagov, dl, cveta, r, shir = 1.6) {
  const p = cveta.map(() => '');
  for (let i = 0; i <= shagov; i++) { const [x, y] = tochka(i / shagov), a = r() * 6.283, l = dl * (.55 + r() * .6); p[i % cveta.length] += `M${f(x - Math.cos(a) * l * .35)} ${f(y - Math.sin(a) * l * .35)}l${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)}`; }
  return cveta.map((c, i) => `<path d="${p[i]}" stroke="${c}" stroke-width="${shir}" stroke-linecap="round" fill="none"/>`).join('');
}
const lampa = (x, y, c, s = 1, u = 0) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(u)}) scale(${s})"><g class="zl" style="--c:${c}"><circle class="zo" cy="9" r="21" opacity=".1"/><circle class="zo" cy="9" r="13" opacity=".2"/><rect x="-3" y="-2" width="6" height="6" rx="1.500" fill="#1b3a2e"/><path class="zk" d="M-4 4C-6 8-5 13 0 17C5 13 6 8 4 4Z"/></g></g>`;
const shar = (x, y, r, c, t) => `<g transform="translate(${f(x)} ${f(y)})"><path d="M0-${r + 11}V-${r}" stroke="#16130f" stroke-width="1.200"/><circle r="${r}" fill="${c}"/><path d="M${f(-r * .8)} ${f(r * .6)}A${r} ${r} 0 0 0 ${r} 0A${f(r * 1.25)} ${f(r * 1.25)} 0 0 1 ${f(-r * .8)} ${f(r * .6)}Z" fill="${t}"/><path d="M${f(-r * .55)} ${f(-r * .2)}A${f(r * .6)} ${f(r * .6)} 0 0 1 ${f(-r * .1)} ${f(-r * .58)}" stroke="#fffaf0" stroke-width="1.800" stroke-linecap="round" fill="none" opacity=".8"/><rect x="-3" y="-${r + 3.5}" width="6" height="4.500" rx="1" fill="#c9a24a"/></g>`;

function elka() {
  const r = sluch(31), C = 210, ya = [[58, 168, 60, 5], [112, 246, 96, 7], [172, 328, 126, 8], [238, 410, 152, 9], [306, 490, 176, 11], [380, 566, 196, 12]];
  const yarus = ([a, b, w, n], dy = 0) => { const t = Array.from({ length: n + 1 }, (_, i) => { const u = 1 - 2 * i / n; return [C + w * u, b + dy + 16 * (1 - u * u) - 8]; });
    return [`M${C} ${a + dy}Q${f(C + w * .26)} ${f(a + dy + (b - a) * .66)} ${f(t[0][0])} ${f(t[0][1])}` + t.slice(1).map(([x, y], i) => `Q${f((x + t[i][0]) / 2)} ${f((y + t[i][1]) / 2 - 24)} ${f(x)} ${f(y)}`).join('') + `Q${f(C - w * .26)} ${f(a + dy + (b - a) * .66)} ${C} ${a + dy}Z`, t]; };
  let s = '', igly = '', vetki = '';
  for (let i = ya.length - 1; i >= 0; i--) {
    const [a, b] = ya[i], [d, t] = yarus(ya[i]), [ten] = yarus(ya[i], 13);
    s += `<path d="${ten}" fill="#16352a"/><path d="${d}" fill="${i % 2 ? '#24543f' : '#2a5f49'}"/>`; igly = vetki = '';
    for (const [x, y] of t) { const x0 = C + (x - C) * .3, y0 = a + (b - a) * .5, cx = C + (x - C) * .72, cy = y0 + (y - y0) * .62, Q = q => [(1 - q) ** 2 * x0 + 2 * q * (1 - q) * cx + q * q * x, (1 - q) ** 2 * y0 + 2 * q * (1 - q) * cy + q * q * (y - 4)]; vetki += `M${f(x0)} ${f(y0)}Q${f(cx)} ${f(cy)} ${f(x)} ${f(y - 4)}`;
      for (let q = .2; q < .97; q += .13) { const [px, py] = Q(q), [nx, ny] = Q(q + .03), g = Math.atan2(ny - py, nx - px); for (const k of [-.75, .75]) { const l = 9 + r() * 4; igly += `M${f(px)} ${f(py)}l${f(Math.cos(g + k) * l)} ${f(Math.sin(g + k) * l)}`; } } }
    s += `<path d="${vetki}${igly}" stroke="#5b9a7b" stroke-opacity=".5" stroke-width="1.500" stroke-linecap="round" fill="none"/>`;
  }
  // мишура и лампочки: дуги от края до края, ниже середины
  const duga = (x1, y1, x2, y2, pr) => t => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + pr * 4 * t * (1 - t)];
  const ser = ['#eef0e8', '#b9c4c2', '#8f9d9c'], zol = ['#f4c94f', '#e8b42f', '#b27f12'];
  [[162, 172, 254, 196, 14, ser, 70], [132, 268, 300, 232, 26, zol, 120], [96, 330, 316, 372, 28, ser, 160], [74, 462, 352, 410, 34, zol, 200], [42, 508, 372, 546, 24, ser, 220]].forEach(([a, b, c, d, pr, cv, n]) => s += puh(duga(a, b, c, d, pr), n, 13, cv, r));
  const l = []; [[176, 138, 236, 150, 10, 3], [150, 222, 280, 206, 20, 5], [110, 296, 306, 318, 26, 6], [92, 404, 336, 376, 34, 7], [56, 478, 364, 494, 30, 8], [40, 562, 384, 566, 14, 8]].forEach(([a, b, c, d, pr, n], k) => { const g = duga(a, b, c, d, pr); s += `<path d="M${a} ${b}Q${f((a + c) / 2)} ${f((b + d) / 2 + pr * 2)} ${c} ${d}" fill="none" stroke="#10271f" stroke-width="1.400"/>`; for (let i = 0; i < n; i++) { const [x, y] = g((i + .5) / n); l.push(lampa(x, y, LAMPY[(i + k) % 4], .92, (r() - .5) * 30)); } });
  const kr = ['#b3301f', '#7f1d12'], zo = ['#e8b42f', '#b27f12'], be = ['#f4f1e8', '#cfc8b6'];
  const shary = [[178, 190, 8, kr], [262, 214, 9, zo], [124, 262, 10, kr], [226, 286, 10, be], [306, 296, 9, kr], [170, 366, 11, zo], [270, 348, 10, kr], [84, 428, 11, be], [222, 452, 11, kr], [340, 446, 11, zo], [130, 528, 12, kr], [276, 530, 12, be], [50, 586, 11, zo], [204, 594, 12, zo], [358, 590, 11, kr]].map(([x, y, q, c]) => shar(x, y, q, ...c)).join('');
  const gorshok = `<path d="M158 618H262L250 700Q210 708 170 700Z" fill="#f1ede2"/><path d="M182 626Q176 664 184 701M210 628V704M240 626Q244 664 236 701" stroke="#cfc8b6" stroke-width="2.500" fill="none" stroke-linecap="round"/>${puh(t => [154 + 112 * t, 618], 70, 17, ['#fffdf6', '#e6e1d3'], r, 2)}`;
  const shpil = '<path d="M210 4L213 26H207Z" fill="#dfe5e2"/><circle cx="210" cy="33" r="7.500" fill="#b9c4c2"/><circle cx="210" cy="47" r="5" fill="#eef0e8"/><path d="M206 51H214L216 72H204Z" fill="#b9c4c2"/><path d="M206 30A6 6 0 0 1 210 28" stroke="#fff" stroke-width="1.800" stroke-linecap="round" fill="none"/>';
  return `<svg viewBox="0 0 420 712"><path d="M200 560H220L222 625H198Z" fill="#5b3f27"/>${s}${shpil}${shary}${l.reverse().join('')}${gorshok}</svg>`;
}

function kamin() {
  const r = sluch(7), cv = ['#8f4d38', '#7d4231', '#9b5a42', '#85493a', '#6b3c30', '#54372f']; let b = '';
  for (let j = 0; j < 12; j++) for (let x = 18 - (j % 2) * 25; x < 322; x += 50) { const a = Math.max(18, x), c = Math.min(322, x + 47), y = 196 + j * 17.5; if (c - a < 6) continue;
    const y2 = y + 15; if (y2 > 246 && a < 250 && c > 90) { if (a < 90 && 90 - a > 5) b += `<rect x="${a}" y="${y}" width="${90 - a}" height="15" rx="1.500" fill="${cv[r() * 6 | 0]}"/>`; if (c > 250 && c - 250 > 5) b += `<rect x="250" y="${y}" width="${c - 250}" height="15" rx="1.500" fill="${cv[r() * 6 | 0]}"/>`; continue; }
    b += `<rect x="${a}" y="${y}" width="${c - a}" height="15" rx="1.500" fill="${cv[r() * 6 | 0]}"/>`; }
  const rog = 'M163 128C150 112 118 112 100 88C86 69 92 44 82 20M124 106C112 112 96 110 84 102M102 90C92 88 78 82 70 70M90 58C80 54 72 46 68 34M98 84C106 70 110 56 106 40';
  const poleno = (x, y, w, u) => `<g transform="translate(${x} ${y}) rotate(${u})"><rect x="0" y="-9" width="${w}" height="18" rx="8" fill="#4d3524"/><path d="M14-3H${w - 16}M22 4H${w - 10}" stroke="#34231a" stroke-width="2" stroke-linecap="round"/><ellipse cx="${w - 4}" cy="0" rx="6" ry="9" fill="#b98a55"/><ellipse cx="${w - 4}" cy="0" rx="3" ry="5" fill="none" stroke="#8a6540" stroke-width="1.500"/></g>`;
  const yaz = (k, x, w, h, c) => `<path class="yaz y${k}" style="transform-origin:${x}px 384px" fill="${c}" d="M${x - w} 384C${f(x - w * 1.2)} ${f(384 - h * .42)} ${f(x - w * .2)} ${f(384 - h * .55)} ${f(x - w * .1)} ${384 - h}C${f(x + w * .5)} ${f(384 - h * .7)} ${f(x + w * 1.35)} ${f(384 - h * .4)} ${x + w} 384Z"/>`;
  return `<svg viewBox="0 0 340 424"><g class="zhar" fill="#ffb347"><ellipse cx="170" cy="350" rx="168" ry="150" opacity=".05"/><ellipse cx="170" cy="356" rx="126" ry="112" opacity=".07"/></g>
<g fill="none" stroke="#b79b72" stroke-linecap="round" stroke-linejoin="round" stroke-width="7"><path d="${rog}"/><path d="${rog}" transform="matrix(-1 0 0 1 340 0)"/></g><path d="M156 122Q170 112 184 122L180 146Q170 158 160 146Z" fill="#e6dcc6"/><path d="M163 132l3 4M177 132l-3 4" stroke="#3b3028" stroke-width="3" stroke-linecap="round"/>
<rect x="18" y="194" width="304" height="212" fill="#3f332c"/>${b}
<rect x="90" y="246" width="160" height="160" fill="#14100d"/><path d="M90 406V246H250V406" fill="none" stroke="#2b2825" stroke-width="9"/><path d="M96 252H244" stroke="#4a4540" stroke-width="2"/>
<g class="ogon">${yaz(1, 138, 22, 78, '#c9481d')}${yaz(2, 196, 24, 88, '#c9481d')}${yaz(3, 168, 30, 116, '#e2701d')}${yaz(2, 146, 15, 58, '#f2a42b')}${yaz(1, 190, 16, 62, '#f2a42b')}${yaz(3, 168, 18, 82, '#f7bf3d')}${yaz(1, 168, 9, 46, '#ffe9ad')}<g fill="#ffd257"><circle class="isk i1" cx="150" cy="330" r="2"/><circle class="isk i2" cx="186" cy="320" r="1.700"/><circle class="isk i3" cx="170" cy="310" r="2"/></g></g>
${poleno(112, 392, 78, -7)}${poleno(150, 384, 82, 9)}${poleno(118, 397, 104, 0)}
<path d="M4 174H336V188Q336 194 330 194H10Q4 194 4 188Z" fill="#8a6540"/><path d="M4 186H336V188Q336 194 330 194H10Q4 194 4 188Z" fill="#5f4128"/><path d="M30 179H120M150 182H230M256 179H310" stroke="#6d4b2a" stroke-width="1.600" stroke-linecap="round"/>
<g><path d="M262 174V132Q262 122 281 116Q300 122 300 132V174Z" fill="#54341f"/><path d="M256 174H306V168H256Z" fill="#3f2717"/><circle cx="281" cy="143" r="13.500" fill="#fbf1d2"/><circle cx="281" cy="143" r="13.500" fill="none" stroke="#c9a24a" stroke-width="2"/><path d="M281 143V134M281 143L276.500 133.500" stroke="#26231f" stroke-width="1.800" stroke-linecap="round"/></g>
<g><rect x="42" y="140" width="10" height="34" rx="2" fill="#f4f1e8"/><rect x="62" y="150" width="10" height="24" rx="2" fill="#f4f1e8"/><g class="ogon"><path class="yaz y2" style="transform-origin:47px 139px" d="M47 122C53 131 51 139 47 139C43 139 41 131 47 122Z" fill="#ffd257"/><path class="yaz y1" style="transform-origin:67px 149px" d="M67 132C73 141 71 149 67 149C63 149 61 141 67 132Z" fill="#ffd257"/></g></g>
${puh(t => [26 + 78 * t, 172 - 7 * Math.sin(t * 3.14)], 46, 15, ['#2a5f49', '#3f7d62', '#1d4335'], r, 2)}${[[40, 169], [58, 164], [80, 168], [92, 171]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.600" fill="#b3301f"/>`).join('')}
<path d="M0 404H340V418Q340 424 334 424H6Q0 424 0 418Z" fill="#4a4540"/><path d="M0 404H340V409H0Z" fill="#5f5952"/></svg>`;
}

// крыша со снегом и еловая гирлянда зависят от ширины экрана
const sneg = $('.z-sneg', z), gir = $('.z-gir', z); let W0 = 0, gorit = false;
function krysha() {
  const W = z.clientWidth; if (W < 200 || W === W0) return; W0 = W; const r = sluch(5), uz = W < 721, k = uz ? .72 : 1;
  const n = Math.max(5, Math.round(W / (uz ? 92 : 150))), L = W / n, v = Array.from({ length: n + 1 }, () => (16 + r() * 22) * k), N = Math.round(W / (uz ? 26 : 36)), l = W / N, niz = Array.from({ length: N + 1 }, () => (80 + r() * 12) * k);
  let d = `M0 ${f(v[0])}`; for (let i = 0; i < n; i++) d += `C${f((i + .5) * L)} ${f(v[i])} ${f((i + .5) * L)} ${f(v[i + 1])} ${f((i + 1) * L)} ${f(v[i + 1])}`;
  const kray = dy => { let s = `L${W} ${f(niz[N] + dy)}`; for (let i = N; i > 0; i--) s += `Q${f((i - .5) * l)} ${f((niz[i] + niz[i - 1]) / 2 + 15 * k + dy)} ${f((i - 1) * l)} ${f(niz[i - 1] + dy)}`; return s + 'Z'; };
  let led = ''; for (let i = 0; i < N; i++) if (r() < .62) { const x = (i + .5) * l, y = (niz[i] + niz[i + 1]) / 2 + 5 * k; for (let j = 0, q = 1 + (r() * 2.6 | 0); j < q; j++) { const a = x + (j - (q - 1) / 2) * 8 * k, h = (12 + r() * 30) * k; led += `M${f(a - 3 * k)} ${f(y)}L${f(a)} ${f(y + h)}L${f(a + 3 * k)} ${f(y)}Z`; } }
  sneg.innerHTML = `<rect y="${f(70 * k)}" width="${W}" height="${f(34 * k)}" fill="#1d1916"/><path d="${led}" fill="#cfe0e8"/><path d="${d}${kray(5 * k)}" fill="#c3d2da"/><path d="${d}${kray(-3 * k)}" fill="#fbfcf8"/>`;
  const dug = Math.max(2, Math.round(W / 380)), D = W / dug, pr = uz ? 26 : 40, y0 = 8; let g = '', s = '';
  for (let i = 0; i < dug; i++) { const t = q => [(i + q) * D, y0 + pr * 4 * q * (1 - q)]; g += puh(t, Math.round(D * .62), uz ? 15 : 20, ['#2f6b52', '#24543f', '#4a8a6c'], r, 1.9);
    for (let j = 0; j < 4; j++) { const [x, y] = t((j + .5) / 4); s += lampa(x, y + 2, LAMPY[(i * 4 + j) % 4], uz ? .95 : 1.2, (r() - .5) * 22); } for (let j = 1; j < 4; j++) { const [x, y] = t(j / 4); s += `<circle cx="${f(x - 4)}" cy="${f(y + 1)}" r="4" fill="#b3301f"/><circle cx="${f(x + 4)}" cy="${f(y + 4)}" r="4" fill="#8f2418"/>`; } }
  gir.innerHTML = g + s; if (gorit) $$('.zl', gir).forEach(x => x.classList.add('gorit'));
}
krysha(); addEventListener('resize', krysha);
$('.z-elka', z).innerHTML = elka(); $('.z-kamin', z).innerHTML = kamin();

/* ---------- огни зажигаются, когда долистали, один раз ---------- */
async function zazhech(gde, pauza) { for (const x of $$('.zl', gde)) { x.classList.add('gorit'); if (!tiho.matches) await jdat(pauza); } if (!tiho.matches) mercat(gde); }
const kogda = (el, porog, delo) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); delo(); } }, { threshold: porog }).observe(el);
kogda(gir, .6, async () => { await zazhech(gir, innerWidth < 721 ? 90 : 60); gorit = true; });
kogda($('.z-elka', z), .3, () => zazhech($('.z-elka', z), 70));
kogda($('.z-kamin', z), .35, () => $('.z-kamin', z).classList.add('topitsya'));
// вне экрана огонь и мерцание стоят
let vidno = false; new IntersectionObserver(([e]) => { vidno = e.isIntersecting; z.classList.toggle('spit', !vidno); }).observe(z);
async function mercat(gde) { for (; ;) { await jdat(700 + Math.random() * 1500); if (!vidno || document.hidden) continue; const l = $$('.zl.gorit', gde), x = l[Math.random() * l.length | 0]; if (!x) continue; x.classList.remove('gorit'); await jdat(520); x.classList.add('gorit'); } }

/* ---------- редкий снег: не больше трёх-четырёх снежинок, каждая сама по себе, над камином тает ---------- */
if (!tiho.matches) (async () => {
  const sl = (a, b) => a + Math.random() * (b - a), kam = $('.z-kamin', z); let letyat = 0;
  const upast = async () => {
    const q = z.getBoundingClientRect(), k = kam.getBoundingClientRect(), W = z.clientWidth, r = sl(13, 24), x = sl(14, W - 40), niz = z.offsetHeight - 46;
    // начинает под крышей, а если крыша уже выше экрана, то чуть выше видимого места
    const y0 = Math.max(W < 721 ? 96 : 150, -q.top - 30); let y1 = Math.min(niz, y0 + innerHeight * sl(.85, 1.15)), taet = y1 < niz;
    const kl = k.left - q.left, kv = k.top - q.top; if (x > kl - 50 && x < kl + k.width + 30 && y1 > kv - 30) { y1 = kv - sl(10, 70); taet = true; }
    if (y1 - y0 < 160) return;
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.setAttribute('class', 'z-snezh zn'); el.setAttribute('width', r); el.setAttribute('height', r); el.innerHTML = '<use href="#m-sneg" width="100%" height="100%"/>'; z.append(el); letyat++;
    const n = 6, kach = sl(14, 34), f = sl(0, 6), ug = sl(-160, 160), o = sl(.45, .8), kadry = Array.from({ length: n + 1 }, (_, i) => ({ transform: `translate(${(x + Math.sin(f + i * 1.5) * kach).toFixed(1)}px,${(y0 + (y1 - y0) * i / n).toFixed(1)}px) rotate(${(ug * i / n).toFixed(0)}deg)`, opacity: i === 0 || i === n ? 0 : i === n - 1 && taet ? o * .7 : o, easing: 'cubic-bezier(.42,.2,.58,.8)' }));
    await el.animate(kadry, { duration: (y1 - y0) / sl(52, 78) * 1000 }).finished.catch(() => { }); el.remove(); letyat--;
  };
  for (; ;) { await jdat(sl(1400, 5600)); if (vidno && !document.hidden && letyat < (innerWidth < 721 ? 3 : 4)) upast(); }
})();
})();
