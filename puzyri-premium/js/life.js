/* Обитатели Дривят: птицы, светлячки, рыба, стрекоза, пузырьки и круги на воде.
   Всё лёгкое: несколько DOM-элементов с CSS-анимацией, появляются редко и только в видимых секциях. */
(() => {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const $ = (s, r = document) => r.querySelector(s);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const NS = 'http://www.w3.org/2000/svg';
  const visible = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)), { threshold: 0.15 });
  const add = (parent, cls, html, style = {}, ttl = 12000) => {
    const el = document.createElement('div');
    el.className = 'life ' + cls; el.setAttribute('aria-hidden', 'true');
    if (html) el.innerHTML = html;
    Object.assign(el.style, style);
    parent.appendChild(el);
    setTimeout(() => el.remove(), ttl);
    return el;
  };
  const every = (fn, min, max) => { const tick = () => { if (!document.hidden) fn(); setTimeout(tick, rnd(min, max)); }; setTimeout(tick, rnd(min * 0.3, min * 0.8)); };

  const hero = $('.hero'), lake = $('.lake__media');
  [hero, lake, $('.about'), $('.amen'), $('.info'), $('.reviews')].forEach(el => el && io.observe(el));
  const nightHero = () => matchMedia('(max-width:700px), (max-width:1100px) and (orientation:portrait)').matches;

  /* птицы: клин из четырёх «галочек» пролетает над озером (дневной кадр) */
  const birdSvg = '<svg viewBox="0 0 120 40"><path d="M10 22 q6 -7 12 0 q6 -7 12 0"/><path d="M40 12 q5 -6 10 0 q5 -6 10 0"/><path d="M66 26 q5 -6 10 0 q5 -6 10 0"/><path d="M92 16 q4 -5 8 0 q4 -5 8 0"/></svg>';
  every(() => {
    if (!visible.has(hero) || nightHero()) return;
    add(hero, 'birds', birdSvg, { top: rnd(10, 24) + '%' }, 27000);
  }, 16000, 30000);

  /* светлячки над травой на ночном кадре */
  if (hero) {
    for (let i = 0; i < 7; i++) {
      const f = add(hero, 'fly fly-night', '', {
        left: rnd(8, 92) + '%', top: rnd(34, 62) + '%',
        '--d': rnd(7, 12).toFixed(1) + 's', '--dl': rnd(0, 6).toFixed(1) + 's',
        '--x': rnd(-40, 40).toFixed(0) + 'px', '--y': rnd(-50, -15).toFixed(0) + 'px',
      }, 9e9);
      f.dataset.night = '1';
    }
    const syncFlies = () => hero.querySelectorAll('.fly-night').forEach(f => { f.style.display = nightHero() ? '' : 'none'; });
    syncFlies(); addEventListener('resize', syncFlies);
  }

  /* рыба плеснула: дуга над водой и два круга в начале и в конце */
  const fishSvg = '<svg viewBox="0 0 46 24"><path d="M3 12 Q14 2 30 10 L40 4 L37 12 L40 20 L30 14 Q14 22 3 12 Z"/><circle cx="11" cy="11" r=".9" fill="#fff" stroke="none"/></svg>';
  const ripple = (parent, x, y, color, size = 90, delay = 0) => {
    const r = document.createElement('span');
    r.className = 'ring'; r.setAttribute('aria-hidden', 'true');
    Object.assign(r.style, { left: x + 'px', top: y + 'px', '--s': size + 'px', '--rc': color, '--rd': delay + 's' });
    parent.appendChild(r); setTimeout(() => r.remove(), 1700 + delay * 1000);
  };
  every(() => {
    if (!lake || !visible.has(lake) || getComputedStyle(lake).display === 'none') return;
    const w = lake.clientWidth, h = lake.clientHeight;
    const x = rnd(w * 0.15, w * 0.7), y = rnd(h * 0.55, h * 0.8);
    add(lake, 'fish', fishSvg, { left: x + 'px', top: y + 'px' }, 1800);
    ripple(lake, x + 14, y + 24, 'rgba(255,255,255,.7)', 70);
    setTimeout(() => { ripple(lake, x + 92, y + 30, 'rgba(255,255,255,.7)', 110); ripple(lake, x + 92, y + 30, 'rgba(255,255,255,.5)', 160, .25); }, 1500);
  }, 7000, 13000);

  /* стрекоза: изредка пролетает по светлой секции по плавной кривой */
  const dflySvg = '<svg viewBox="0 0 34 34"><path d="M17 5 V31"/><circle cx="17" cy="5" r="2"/><ellipse class="w" cx="9" cy="11" rx="8" ry="2.6"/><ellipse class="w" cx="25" cy="11" rx="8" ry="2.6"/><ellipse class="w" cx="10" cy="16" rx="7" ry="2.2"/><ellipse class="w" cx="24" cy="16" rx="7" ry="2.2"/></svg>';
  every(() => {
    const light = [$('.about'), $('.amen'), $('.info')].filter(el => el && visible.has(el));
    if (!light.length || !CSS.supports('offset-path', 'path("M0 0 L1 1")')) return;
    const sec = light[Math.floor(Math.random() * light.length)];
    const w = sec.clientWidth, h = Math.min(sec.clientHeight, 600), top = rnd(40, Math.max(60, h - 200));
    const ltr = Math.random() > 0.5, x0 = ltr ? -40 : w + 40, x1 = ltr ? w + 40 : -40;
    const path = `path("M${x0} ${top} C ${w * 0.3} ${top - 120}, ${w * 0.55} ${top + 140}, ${w * 0.7} ${top - 20} S ${x1} ${top + 60}, ${x1} ${top}")`;
    add(sec, 'dfly', dflySvg, { left: '0', top: '0', offsetPath: path }, 9200);
  }, 18000, 32000);

  /* пузырьки: по одному у края светлых секций (усадьба зовётся «Пузыри») */
  every(() => {
    const light = [$('.about'), $('.amen'), $('.reviews'), $('.info')].filter(el => el && visible.has(el));
    if (!light.length) return;
    const sec = light[Math.floor(Math.random() * light.length)];
    const sz = rnd(6, 14), edgeLeft = Math.random() > 0.5;
    const n = Math.random() > 0.6 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      add(sec, 'bub', '', {
        width: sz * (1 - i * 0.25) + 'px', height: sz * (1 - i * 0.25) + 'px',
        left: (edgeLeft ? rnd(1, 7) : rnd(93, 98)) + '%', top: rnd(60, 90) + '%',
        animationDelay: i * 0.5 + 's', '--d': rnd(6, 9).toFixed(1) + 's', '--x': rnd(-14, 14).toFixed(0) + 'px',
      }, 11000);
    }
  }, 2600, 5200);

  /* круги на воде от касания или клика в любом месте страницы */
  const dark = el => !!el.closest('.hero,.gallery,.book,.foot,.menu,.lake__media,.road .map');
  addEventListener('pointerdown', e => {
    if (e.target.closest('input,textarea,select,dialog')) return;
    const c = dark(e.target) || e.target.closest('figure,.g-item,.house__strip') ? 'rgba(255,255,255,.85)' : 'rgba(29,74,96,.6)';
    const host = document.body;
    const x = e.clientX + scrollX, y = e.clientY + scrollY;
    ripple(host, x, y, c, 70); ripple(host, x, y, c, 120, .12);
    host.lastElementChild.classList.add('ring--tap'); host.lastElementChild.previousElementSibling.classList.add('ring--tap');
  }, { passive: true });
})();
