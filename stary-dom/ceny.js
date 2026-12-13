'use strict';
// Цены от Арины, 13.12.2026. На рабочем сайте их присылает сервер (api/busy.php), хозяйка меняет цены в боте.
// Тот же расчёт есть в server/api/lib.php, функция raschet(). Меняете тут, меняйте и там.
const CENY = { nesezon: [400, 80], sezon: [450, 90], prazdnik: [500, 80], ng: 2800, banya: 0 };
const BAZA = 5, MAKS = 10, MIN_NOCHEY = 2;
const SEZONY = {
  nesezon: { imya: 'Не сезон', kogda: '1 октября – 30 апреля' },
  sezon: { imya: 'Сезон', kogda: '1 мая – 30 сентября' },
  prazdnik: { imya: 'Праздничные дни', kogda: '2 – 7 января' },
  ng: { imya: 'Новый год', kogda: '31 декабря – 2 января' },
};
const SEZON_SLOVO = { nesezon: 'не сезон', sezon: 'сезон', prazdnik: 'праздничные дни', ng: 'Новый год' };
function sezonDnya(d) { // d: ГГГГ-ММ-ДД, ночь с этого дня на следующий
  const md = d.slice(5);
  if (md === '12-31' || md === '01-01') return 'ng';
  if (md >= '01-02' && md <= '01-07') return 'prazdnik';
  return md >= '05-01' && md <= '09-30' ? 'sezon' : 'nesezon';
}
const mnogo = (n, a, b, c) => { const t = n % 100, e = n % 10; return `${n} ${t > 10 && t < 15 ? c : e === 1 ? a : e > 1 && e < 5 ? b : c}`; };
const rub = n => `${String(n).replace(/\B(?=(\d{3})+$)/g, ' ')} BYN`;
// domov: 1 или 2. Вернёт { summa, stroki: [[текст, сумма]] } или { oshibka }
function raschet(ot, po, gosti, domov, ceny = CENY) {
  const n = {}; let vsego = 0;
  for (let t = Date.parse(ot); t < Date.parse(po); t += 864e5) { const s = sezonDnya(new Date(t).toISOString().slice(0, 10)); n[s] = (n[s] || 0) + 1; vsego++; }
  if (n.ng && n.ng % 2) return { oshibka: 'Новый год сдаём сразу на двое суток, с 31 декабря по 2 января.' };
  if (vsego < MIN_NOCHEY) return { oshibka: 'Дом сдаём от двух суток.' };
  if (gosti > MAKS * domov) return { oshibka: `В ${domov > 1 ? 'два дома' : 'один дом'} помещается до ${MAKS * domov} гостей.` };
  const lishnie = Math.max(0, gosti - BAZA * domov), dva = domov > 1 ? ', два дома' : '', stroki = []; let summa = 0;
  const plyus = (t, s) => { stroki.push([t, s]); summa += s; };
  if (n.ng) plyus(`Новый год, двое суток${dva}`, ceny.ng * domov * n.ng / 2);
  for (const s of ['prazdnik', 'nesezon', 'sezon']) if (n[s]) {
    plyus(`${mnogo(n[s], 'ночь', 'ночи', 'ночей')} по ${ceny[s][0]}, ${SEZON_SLOVO[s]}${dva}`, ceny[s][0] * n[s] * domov);
    if (lishnie) plyus(`${mnogo(lishnie, 'гость', 'гостя', 'гостей')} сверх ${domov > 1 ? 'десяти' : 'пяти'} по ${ceny[s][1]}, ${mnogo(n[s], 'ночь', 'ночи', 'ночей')}`, ceny[s][1] * lishnie * n[s]);
  }
  return { summa, stroki };
}
if (typeof module !== 'undefined') module.exports = { raschet, sezonDnya, CENY };
