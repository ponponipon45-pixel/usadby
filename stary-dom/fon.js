'use strict';
// Фон: цвет плавно перетекает вместе с прокруткой, между текстом и фото разбросаны мелкие рисунки.
// Рисунки ставятся только на пустые места: под текст, кнопки и снимки не попадают.
(() => {
/* ---------- цвет ---------- */
const fon = document.createElement('div'); fon.className = 'fon'; document.body.prepend(fon);
const cvet = s => s.match(/[0-9a-f]{2}/gi).map(x => parseInt(x, 16));
// последняя ступень: перед вечерней бронью бумага чуть темнеет, как к сумеркам
const st = [...$$('[data-bg]').map(el => ({ el, c: cvet(el.dataset.bg) })), { el: $('#bron'), c: cvet('#d6c3c0') }]; let byl = '', zhd = false;
// где начинается каждый блок, меряем только при смене размеров, а не на каждом кадре
const merit = () => { for (const s of st) s.y = s.el.getBoundingClientRect().top + scrollY; krasit(); };
function krasit() {
  zhd = false; const h = innerHeight, z = h * .42; let c = st[0].c;
  for (let i = 1; i < st.length; i++) {
    const t = Math.min(1, Math.max(0, (h * .5 + z - (st[i].y - scrollY)) / (2 * z))); if (!t) break;
    const k = t * t * (3 - 2 * t); c = c.map((v, j) => v + (st[i].c[j] - v) * k);
  }
  const s = `rgb(${c.map(Math.round).join()})`; if (s !== byl) fon.style.backgroundColor = byl = s;
}
const nado = () => { if (!zhd) { zhd = true; requestAnimationFrame(krasit); } };
addEventListener('scroll', nado, { passive: true }); merit(); new ResizeObserver(merit).observe(document.body);

/* ---------- рисунки, каждый в квадрате 64 на 64 ---------- */
const luch = (n, r1, r2, p = 0) => Array.from({ length: n }, (_, i) => { const a = (i + p) / n * 2 * Math.PI; return `M${(32 + r1 * Math.cos(a)).toFixed(1)} ${(32 + r1 * Math.sin(a)).toFixed(1)}L${(32 + r2 * Math.cos(a)).toFixed(1)} ${(32 + r2 * Math.sin(a)).toFixed(1)}`; }).join('');
const vokrug = (n, d) => Array.from({ length: n }, (_, i) => `<path d="${d}" transform="rotate(${(360 / n * i).toFixed(1)} 32 32)"/>`).join('');
const R = {
  list: '<path d="M32 60V50M32 50C17 44 11 32 32 6C53 32 47 44 32 50ZM32 50V16M32 42L22 33M32 42L42 33M32 31L24.500 24M32 31L39.500 24"/>',
  elka: '<path d="M32 60C31 42 32 22 32 5M32 14L25 8M32 14L39 8M32 23L22 15M32 23L42 15M32 32L20 23M32 32L44 23M32 41L18 31M32 41L46 31M32 50L20 41M32 50L44 41"/>',
  shishka: '<path d="M32 4V12M32 12C46 14 49 30 44 43C41 52 36 57 32 60C28 57 23 52 20 43C15 30 18 14 32 12ZM19 25Q25.500 32 32 25Q38.500 32 45 25M17.500 35Q24.500 42 32 35Q39.500 42 46.500 35M21 45Q26.500 51 32 45Q37.500 51 43 45"/>',
  klyuch: '<circle cx="32" cy="15" r="10"/><circle cx="32" cy="15" r="3.500"/><path d="M32 25V59M32 57H42V51H32M32 46H39V41H32"/>',
  romashka: `<circle cx="32" cy="32" r="6.500"/>${vokrug(9, 'M32 25.500C26 18 27 9 32 5C37 9 38 18 32 25.500')}`,
  okno: '<path d="M16 16H48V50H16ZM12 16L32 6L52 16M11 50H53M32 16V50M16 31H48M11 50L14 56L18 50M22 50L25 56L29 50M35 50L39 56L42 50M46 50L50 56L53 50"/>',
  torec: '<circle cx="32" cy="32" r="26"/><circle cx="32" cy="32" r="21.500"/><path d="M33 18C42 18 47 25 46 33C45 42 39 46 31 46C23 46 18 40 18 32C18 24 24 18 33 18ZM32 26C36 26 38 29 38 32C38 36 35 38 32 38C28 38 26 35 26 32C26 28 29 26 32 26ZM32 32L47 47"/>',
  pero: '<path d="M10 58L26 40M26 40C20 24 34 9 55 7C56 28 43 45 26 40ZM26 40L48 15M33 32L32 21M33 32L45 33M40 24L40 15"/>',
  chashka: '<path d="M14 26H46V40C46 49 40 54 30 54C20 54 14 49 14 40ZM46 31H50C56 31 56 43 46 43M10 59H50M23 20C20 16 26 13 23 8M31 20C28 16 34 13 31 8M39 20C36 16 42 13 39 8"/>',
  kovsh: '<path d="M6 34H36C36 47 30 53 21 53C12 53 6 47 6 34ZM36 36L58 12M36 41L60 15M58 12L60 15M11 40Q16 44 21 40Q26 44 31 40"/>',
  shayka: '<path d="M11 24H53L49 56H15ZM12.500 33H51.500M14 48H50M21 24V18C21 13 27 13 27 18V24M37 24V18C37 13 43 13 43 18V24M25 33L26 48M39 33L38 48"/>',
  kaplya: '<path d="M32 8C40 21 47 30 47 40C47 50 40 56 32 56C24 56 17 50 17 40C17 30 24 21 32 8ZM25 41C25 46 28 49 32 49"/>',
  ryba: '<path d="M5 32C16 17 34 16 47 30L59 20C56 28 56 36 59 44L47 34C34 48 16 47 5 32ZM19 23.500C24 29 24 36 19 41M27 29Q30 32 27 35M34 28Q37 32 34 36M41 30Q43 32 41 34"/><circle cx="13" cy="30" r="1.600"/>',
  grib: '<path d="M8 32C8 18 19 9 32 9C45 9 56 18 56 32C48 37 16 37 8 32ZM25 36C26 44 24 50 22 55C27 59 37 59 42 55C40 50 38 44 39 36M20 23H25M33 17H38M41 26H45"/>',
  podkova: '<path d="M18 56C8 42 8 8 32 8C56 8 56 42 46 56L38 53C46 40 45 18 32 18C19 18 18 40 26 53ZM13.500 41L18.500 40M13 28L18 29M19 17L23 20.500M50.500 41L45.500 40M51 28L46 29M45 17L41 20.500"/>',
  yagoda: '<path d="M32 6C31 16 26 22 22 30M32 6C33 16 39 20 43 27M32 8C40 4 50 6 55 14C46 19 37 16 32 8Z"/><circle cx="21" cy="41" r="11"/><circle cx="45" cy="38" r="11"/><path d="M18 50L21 47L24 50M42 47L45 44L48 47"/>',
  sneg: vokrug(6, 'M32 32V6M32 14L25 8M32 14L39 8M32 23L26.500 18M32 23L37.500 18'),
  solnce: `<circle cx="32" cy="32" r="12"/><path d="${luch(12, 18, 26)}"/>`,
  volna: '<path d="M4 24Q11 16 18 24T32 24T46 24T60 24M4 35Q11 27 18 35T32 35T46 35T60 35M11 46Q18 38 25 46T39 46T53 46"/>',
  zvezda: '<path d="M32 12C33.500 26 38 30.500 52 32C38 33.500 33.500 38 32 52C30.500 38 26 33.500 12 32C26 30.500 30.500 26 32 12Z"/>',
  mesyats: '<path d="M42 9C28 8 15 18 15 33C15 47 26 57 40 56C45 55.500 49 53 52 50C38 50 29 41 29 30C29 20 34 13 42 9Z"/>',
  motyl: '<path d="M32 22V46M32 27C28 14 12 8 7 14C4 25 18 34 32 32M32 27C36 14 52 8 57 14C60 25 46 34 32 32M32 34C20 34 14 43 18 50C25 53 31 45 32 37M32 34C44 34 50 43 46 50C39 53 33 45 32 37M31 22Q29 15 24 12M33 22Q35 15 40 12"/>',
};
const NABOR = { '.zima': 'sneg elka zvezda shishka', '.cifry': 'list klyuch romashka okno', '#dom2': 'okno list klyuch romashka chashka pero', '#dom1': 'elka torec shishka pero list', '.slova': 'romashka chashka pero list yagoda', '#banya': 'shayka kovsh list kaplya', '#vyhodnye': 'ryba grib volna shishka list yagoda', '#vazhno': 'klyuch podkova chashka okno pero yagoda', '#ceny': 'sneg list solnce yagoda shishka romashka', '.br-forma': 'zvezda mesyats zvezda motyl', '#doroga': 'zvezda elka zvezda podkova motyl' };
{ const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'defs'); s.setAttribute('width', 0); s.setAttribute('height', 0); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = Object.entries(R).map(([k, v]) => `<symbol id="m-${k}" viewBox="0 0 64 64"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${v}</g></symbol>`).join(''); document.body.append(s); }

const sluch = z => () => { z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; // у каждого блока всегда один и тот же рисунок
const SEL = 'h2,h3,p,dt,dd,li,a,button,input,textarea,label,legend,blockquote,img,.god,.kal,.chek,.bez,.gotovo,.kadr,.ris,.put,.schet,.sezony,.zn';
function razlozhit(b, vid, nomer) {
  const o = b.getBoundingClientRect(), W = b.clientWidth, H = b.clientHeight, uz = W < 721, yach = uz ? 74 : 118, r = sluch(nomer * 7919 + 13), zan = []; if (!W || !H) return;
  const tekst = document.createRange(), zanyat = q => { if (q.width && q.height) zan.push([q.left - o.left, q.top - o.top, q.right - o.left, q.bottom - o.top, uz ? 7 : 14]); };
  for (const e of b.querySelectorAll(SEL)) { // у текста занято только там, где буквы
    if (/^(H2|H3|P|DT|DD|LI|BLOCKQUOTE)$/.test(e.tagName)) { tekst.selectNodeContents(e); for (const q of tekst.getClientRects()) zanyat(q); } else zanyat(e.getBoundingClientRect());
  }
  if (b.id === 'vyhodnye') zan.push([0, H - (uz ? 140 : 210), W, H, 0]); // тут катится колесо
  let s = '', n = Math.floor(r() * vid.length);
  for (let y = 0; y < H; y += yach) for (let x = 0; x < W; x += yach) {
    for (let k = 0; k < 7; k++) {
      const d = uz ? 24 + r() * 18 : 34 + r() * 34, cx = x + r() * yach, cy = y + r() * yach, m = d * .5;
      if (cx - m < 4 || cx + m > W - 4 || cy - m < 4 || cy + m > H - 4 || zan.some(([a, c, e, f, z]) => cx + m + z > a && cx - m - z < e && cy + m + z > c && cy - m - z < f)) continue;
      zan.push([cx - m, cy - m, cx + m, cy + m, uz ? 10 : 24]); const v = vid[n++ % vid.length], pryamo = /okno|chashka|shayka|volna|mesyats|grib/.test(v);
      s += `<use href="#m-${v}" x="${(cx - m).toFixed(1)}" y="${(cy - m).toFixed(1)}" width="${d.toFixed(1)}" height="${d.toFixed(1)}" transform="rotate(${((r() - .5) * (pryamo ? 20 : 90)).toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`; break;
    }
  }
  let g = b.querySelector(':scope>.melochi'); if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); g.setAttribute('class', 'melochi'); g.setAttribute('aria-hidden', 'true'); b.prepend(g); } g.innerHTML = s;
}
const razmer = new Map(), ochered = new Set(); let tR;
const nabl = new ResizeObserver(l => { for (const e of l) { const k = `${e.target.clientWidth}x${e.target.clientHeight}`; if (razmer.get(e.target) !== k) { razmer.set(e.target, k); ochered.add(e.target); } } clearTimeout(tR); tR = setTimeout(() => { for (const b of ochered) razlozhit(b, b._vid, b._nomer); ochered.clear(); }, 180); });
(document.fonts?.ready || Promise.resolve()).then(() => Object.entries(NABOR).forEach(([q, v], i) => { const b = $(q); if (b) { b._vid = v.split(' '); b._nomer = i + 1; nabl.observe(b); } }));
})();
