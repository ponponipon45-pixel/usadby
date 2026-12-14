'use strict';
// Цены от Арины, 14.12.2026. На рабочем сайте их присылает сервер (api/busy.php), хозяйка меняет цены в боте.
// Тот же расчёт есть в server/api/lib.php, функция raschet(). Меняете тут, меняйте и там.
// сезоны: [сутки, доплата за гостя с шестого]; ng: [Дом-1, Дом-2] за двое суток; banya: [сеанс, следующий час]; kupel: доплата
const CENY = { nesezon: [400, 80], sezon: [450, 90], prazdnik: [500, 80], ng: [2800, 2000], banya: [150, 30], kupel: 150 };
const BAZA = 5, MAKS = 8, MIN_NOCHEY = 2, SEANS = 4, SEANS_MAKS = 10;
const cenaNg = (dom, c = CENY) => dom === 'Оба дома' ? c.ng[0] + c.ng[1] : c.ng[dom === 'Дом-2' ? 1 : 0];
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
// dom: 'Дом-1', 'Дом-2' или 'Оба дома'. Вернёт { summa, stroki: [[текст, сумма]] } или { oshibka }
function raschet(ot, po, gosti, dom, ceny = CENY) {
  const n = {}, domov = dom === 'Оба дома' ? 2 : 1; let vsego = 0;
  for (let t = Date.parse(ot); t < Date.parse(po); t += 864e5) { const s = sezonDnya(new Date(t).toISOString().slice(0, 10)); n[s] = (n[s] || 0) + 1; vsego++; }
  if (n.ng && n.ng % 2) return { oshibka: 'Новый год сдаём сразу на двое суток, с 31 декабря по 2 января.' };
  if (vsego < MIN_NOCHEY) return { oshibka: 'Дом сдаём от двух суток.' };
  if (gosti > MAKS * domov) return { oshibka: `В ${domov > 1 ? 'два дома' : 'один дом'} помещается до ${MAKS * domov} гостей.` };
  const lishnie = Math.max(0, gosti - BAZA * domov), dva = domov > 1 ? ', два дома' : '', stroki = []; let summa = 0;
  const plyus = (t, s) => { stroki.push([t, s]); summa += s; };
  if (n.ng) plyus(`Новый год, двое суток${dva}`, cenaNg(dom, ceny) * n.ng / 2);
  for (const s of ['prazdnik', 'nesezon', 'sezon']) if (n[s]) {
    plyus(`${mnogo(n[s], 'ночь', 'ночи', 'ночей')} по ${ceny[s][0]}, ${SEZON_SLOVO[s]}${dva}`, ceny[s][0] * n[s] * domov);
    if (lishnie) plyus(`${mnogo(lishnie, 'гость', 'гостя', 'гостей')} сверх ${domov > 1 ? 'десяти' : 'пяти'} по ${ceny[s][1]}, ${mnogo(n[s], 'ночь', 'ночи', 'ночей')}`, ceny[s][1] * lishnie * n[s]);
  }
  return { summa, stroki };
}
// баня: сеанс, часы сверх него и купель
function raschetBani(chasy, kupel, ceny = CENY) {
  const stroki = [[`Баня, ${mnogo(SEANS, 'час', 'часа', 'часов')}`, ceny.banya[0]]], eshe = Math.max(0, chasy - SEANS);
  if (eshe) stroki.push([`Ещё ${mnogo(eshe, 'час', 'часа', 'часов')} бани по ${ceny.banya[1]}`, ceny.banya[1] * eshe]);
  if (kupel) stroki.push(['Купель с подогревом', ceny.kupel]);
  return { summa: stroki.reduce((a, x) => a + x[1], 0), stroki };
}
if (typeof module !== 'undefined') module.exports = { raschet, raschetBani, sezonDnya, CENY };
