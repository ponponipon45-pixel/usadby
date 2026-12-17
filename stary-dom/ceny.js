'use strict';
// Цены от Арины, 16.12.2026. На рабочем сайте их присылает сервер (api/busy.php), хозяйка меняет цены в боте.
// Тот же расчёт есть в server/api/lib.php, функция raschet(). Меняете тут, меняйте и там.
// сезоны: [сутки, доплата за гостя с шестого]; без цифры Дом-1, с «2» Дом-2
// akciya: [Дом-1, Дом-2] за сутки, если гостей один или двое (кроме Нового года)
// ng: [Дом-1, Дом-2] за двое суток; banya: [3 часа, каждый следующий час]; banya6: за сеанс, если гостей больше пяти; kupel: доплата
const CENY = {
  nesezon: [400, 80], sezon: [450, 90], prazdnik: [500, 80],
  nesezon2: [350, 70], sezon2: [400, 70], prazdnik2: [450, 70],
  akciya: [200, 200], ng: [2800, 2000], banya: [150, 50], banya6: 30, kupel: 150,
};
const BAZA = 5, MAKS = 8, MIN_NOCHEY = 2, SEANS = 3, SEANS_MAKS = 10, AKCIYA_DO = 2;
const cenaNg = (dom, c = CENY) => dom === 'Оба дома' ? c.ng[0] + c.ng[1] : c.ng[dom === 'Дом-2' ? 1 : 0];
// цена сезона для дома: [сутки, доплата]
const cenaSez = (s, dom, c = CENY) => c[dom === 'Дом-2' ? s + '2' : s];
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
const mnogo = (n, a, b, c) => { const t = n % 100, e = n % 10; return `${n} ${t > 10 && t < 15 ? c : e === 1 ? a : e > 1 && e < 5 ? b : c}`; };
const rub = n => `${String(n).replace(/\B(?=(\d{3})+$)/g, ' ')} BYN`;
// dom: 'Дом-1', 'Дом-2' или 'Оба дома'. Вернёт { summa, stroki: [[текст, сумма]] } или { oshibka }
// Оба дома: каждый по своей цене; гости сверх десяти делятся пополам, нечётный в Дом-1
function raschet(ot, po, gosti, dom, ceny = CENY) {
  const n = {}, oba = dom === 'Оба дома', domov = oba ? 2 : 1; let vsego = 0;
  for (let t = Date.parse(ot); t < Date.parse(po); t += 864e5) { const s = sezonDnya(new Date(t).toISOString().slice(0, 10)); n[s] = (n[s] || 0) + 1; vsego++; }
  if (n.ng && n.ng % 2) return { oshibka: 'Новый год сдаём сразу на двое суток, с 31 декабря по 2 января.' };
  if (vsego < MIN_NOCHEY) return { oshibka: 'Дом сдаём от двух суток.' };
  if (gosti > MAKS * domov) return { oshibka: `В ${oba ? 'два дома' : 'один дом'} помещается до ${MAKS * domov} гостей.` };
  const lishnie = Math.max(0, gosti - BAZA * domov), stroki = []; let summa = 0;
  const plyus = (t, s) => { stroki.push([t, s]); summa += s; };
  const akciya = !oba && gosti <= AKCIYA_DO;
  if (n.ng) plyus(`Новый год, двое суток${oba ? ', два дома' : ''}`, cenaNg(dom, ceny) * n.ng / 2);
  for (const s of ['prazdnik', 'nesezon', 'sezon']) if (n[s]) {
    const noch = mnogo(n[s], 'ночь', 'ночи', 'ночей');
    if (akciya) { const a = ceny.akciya[dom === 'Дом-2' ? 1 : 0]; plyus(`${noch} по ${a}, акция для ${gosti === 1 ? 'одного' : 'двоих'}`, a * n[s]); continue; }
    if (!oba) {
      const [c, d] = cenaSez(s, dom, ceny);
      plyus(`${noch} по ${c}, ${SEZON_SLOVO[s]}`, c * n[s]);
      if (lishnie) plyus(`${mnogo(lishnie, 'гость', 'гостя', 'гостей')} сверх пяти по ${d}, ${noch}`, d * lishnie * n[s]);
      continue;
    }
    const [c1, d1] = cenaSez(s, "Дом-1", ceny), [c2, d2] = cenaSez(s, "Дом-2", ceny);
    plyus(`${noch}, ${SEZON_SLOVO[s]}: Дом-1 по ${c1}, Дом-2 по ${c2}`, (c1 + c2) * n[s]);
    if (lishnie) {
      const v1 = Math.ceil(lishnie / 2), v2 = lishnie - v1;
      plyus(`${mnogo(lishnie, 'гость', 'гостя', 'гостей')} сверх десяти, ${noch}`, (d1 * v1 + d2 * v2) * n[s]);
    }
  }
  return { summa, stroki };
}
// баня: 3 часа, часы сверх них, доплата за компанию больше пяти и купель
function raschetBani(chasy, kupel, gosti = 1, ceny = CENY) {
  const stroki = [[`Баня, ${mnogo(SEANS, 'час', 'часа', 'часов')}`, ceny.banya[0]]], eshe = Math.max(0, chasy - SEANS);
  if (eshe) stroki.push([`Ещё ${mnogo(eshe, 'час', 'часа', 'часов')} бани по ${ceny.banya[1]}`, ceny.banya[1] * eshe]);
  if (gosti > BAZA) stroki.push([`Баня, компания больше ${BAZA} человек`, ceny.banya6]);
  if (kupel) stroki.push(['Купель с подогревом', ceny.kupel]);
  return { summa: stroki.reduce((a, x) => a + x[1], 0), stroki };
}
if (typeof module !== 'undefined') module.exports = { raschet, raschetBani, sezonDnya, CENY, SEANS };
