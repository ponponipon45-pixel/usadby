/* Пузыри Premium: меню, галерея с лайтбоксом, карта, расчёт и бронь, анимации (GSAP). */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Куда слать заявку. Пусто = демо: заявка не уходит, показываем, как она придёт в Telegram.
     При запуске сюда ставится адрес Cloudflare Worker (POST /book), токен бота живёт только в воркере. */
  const BOT = '';
  const PRICE = 110; // от 110 BYN за дом в сутки, цена зависит от сезона
  const HOUSES = {
    '6': { name: 'Дом с камином', cap: 6, count: 1 },
    '5': { name: 'Дом с террасой', cap: 5, count: 1 },
    both: { name: 'Оба дома', cap: 11, count: 2 },
  };

  /* ---------- шапка и нижняя панель ---------- */
  const nav = $('#nav'), hero = $('.hero'), mbar = $('#mbar'), book = $('#book');
  let pastHero = false, atBook = false;
  const syncBars = () => {
    nav.classList.toggle('is-solid', pastHero);
    mbar.classList.toggle('is-on', pastHero && !atBook);
  };
  new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; syncBars(); }, { rootMargin: '-72px 0px 0px 0px' }).observe(hero);
  new IntersectionObserver(([e]) => { atBook = e.isIntersecting; syncBars(); }, { threshold: 0.05 }).observe(book);

  /* ---------- меню на телефоне ---------- */
  const burger = $('#burger'), menu = $('#menu');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('is-open')); $('a', menu).focus(); }
    else { menu.classList.remove('is-open'); setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 350); }
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { setMenu(false); burger.focus(); } });

  /* ---------- галерея: фильтр ---------- */
  const masonry = $('#masonry');
  const items = $$('.g-item', masonry);
  $$('.chip[data-filter]').forEach(chip => chip.addEventListener('click', () => {
    const f = chip.dataset.filter;
    $$('.chip[data-filter]').forEach(c => { const on = c === chip; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
    const apply = () => items.forEach(it => { it.hidden = f !== 'all' && it.dataset.group !== f; });
    if (reduce) return apply();
    masonry.classList.add('is-swap');
    setTimeout(() => { apply(); masonry.classList.remove('is-swap'); if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 250);
  }));

  /* ---------- лайтбокс: клавиши, свайп, стрелки ---------- */
  const lb = $('#lb'), lbImg = $('#lbImg'), lbCount = $('#lbCount');
  let set = [], idx = 0, opener = null;
  const show = (i, dir = 0) => {
    idx = (i + set.length) % set.length;
    const it = set[idx], img = $('img', it);
    const swap = () => {
      lbImg.src = it.getAttribute('href');
      lbImg.alt = img.alt;
      lbImg.style.transform = '';
      lbImg.classList.remove('is-out');
    };
    if (reduce || !dir) swap();
    else { lbImg.classList.add('is-out'); lbImg.style.transform = `translateX(${dir * -24}px)`; setTimeout(swap, 180); }
    lbCount.textContent = `${idx + 1} / ${set.length}`;
    [1, -1].forEach(d => { const n = set[(idx + d + set.length) % set.length]; if (n) new Image().src = n.getAttribute('href'); });
  };
  const openLb = (group, start, from) => {
    set = items.filter(it => !group || group === 'all' || it.dataset.group === group);
    if (!set.length) return;
    opener = from || document.activeElement;
    lb.showModal();
    document.body.style.overflow = 'hidden';
    show(Math.max(0, start), 0);
    requestAnimationFrame(() => lb.classList.add('is-in'));
  };
  const closeLb = () => {
    lb.classList.remove('is-in');
    setTimeout(() => { lb.close(); document.body.style.overflow = ''; opener && opener.focus(); }, reduce ? 0 : 250);
  };
  items.forEach(it => it.addEventListener('click', e => {
    e.preventDefault();
    const visible = items.filter(x => !x.hidden);
    const activeGroup = $('.chip.is-on').dataset.filter;
    openLb(activeGroup, visible.indexOf(it), it);
  }));
  $$('[data-open-group]').forEach(b => b.addEventListener('click', () => {
    const g = b.dataset.openGroup, name = b.dataset.openName;
    const groupItems = items.filter(it => it.dataset.group === g);
    const start = name ? groupItems.findIndex(it => it.getAttribute('href').includes(`/${name}-`)) : 0;
    openLb(g, start, b);
  }));
  $('#lbClose').addEventListener('click', closeLb);
  $('#lbPrev').addEventListener('click', () => show(idx - 1, -1));
  $('#lbNext').addEventListener('click', () => show(idx + 1, 1));
  lb.addEventListener('cancel', e => { e.preventDefault(); closeLb(); });
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1, 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1, -1); }
  });
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb__fig')) closeLb(); });
  let sx = 0, sy = 0, swiping = false;
  const fig = $('.lb__fig');
  fig.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; swiping = true; });
  fig.addEventListener('pointerup', e => {
    if (!swiping) return; swiping = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
  fig.addEventListener('pointercancel', () => { swiping = false; });

  /* ---------- карта: грузим только по нажатию (не ловит прокрутку и не тормозит страницу) ---------- */
  const map = $('#map'), cover = $('#mapCover'), frame = $('iframe', map);
  cover.addEventListener('click', () => { frame.src = frame.dataset.src; map.classList.add('is-live'); frame.focus(); });

  /* ---------- расчёт и бронь ---------- */
  const form = $('#bookForm'), done = $('#done');
  const f = form.elements;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  f.from.min = iso(today); f.to.min = iso(new Date(today.getTime() + 864e5));
  const nights = () => {
    if (!f.from.value || !f.to.value) return 0;
    const n = Math.round((new Date(f.to.value) - new Date(f.from.value)) / 864e5);
    return n > 0 ? n : 0;
  };
  const plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k > 1 && k < 5 ? b : k === 1 ? a : c; };
  const fmt = v => new Date(v).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  const extras = () => $$('input[name=extra]:checked', form).map(x => x.value);

  const setErr = (field, msg) => {
    const el = typeof field === 'string' ? f[field] : field;
    const box = $('#' + el.id + '-err');
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (box) box.textContent = msg || '';
  };

  const guestsBox = $('#guests-err');
  const checkCapacity = () => {
    const h = HOUSES[f.house.value], g = +f.guests.value || 0;
    $('.guest-fix', form)?.remove();
    if (g > h.cap) {
      setErr('guests', f.house.value === 'both' ? `В двух домах до ${h.cap} гостей.` : `${h.name} вмещает до ${h.cap} гостей.`);
      if (f.house.value !== 'both' && g <= 11) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'guest-fix'; b.textContent = 'Выбрать оба дома';
        b.addEventListener('click', () => { form.querySelector('input[name=house][value=both]').checked = true; update(); f.guests.focus(); });
        guestsBox.after(b);
      }
      return false;
    }
    if (f.guests.getAttribute('aria-invalid') === 'true') setErr('guests', '');
    return true;
  };

  let shown = PRICE, raf = 0;
  const totalEl = $('#sumTotal');
  const tween = v => {
    cancelAnimationFrame(raf);
    const from = shown; shown = v;
    if (reduce || from === v) { totalEl.textContent = `от ${v} BYN`; return; }
    const t0 = performance.now();
    const step = t => {
      const k = Math.min(1, (t - t0) / 500), e = 1 - Math.pow(1 - k, 3);
      totalEl.textContent = `от ${Math.round(from + (v - from) * e)} BYN`;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  const update = () => {
    const h = HOUSES[f.house.value], n = nights(), g = +f.guests.value || 0;
    $('#sumHouse').textContent = h.name;
    $('#sumDates').textContent = n ? `${fmt(f.from.value)} – ${fmt(f.to.value)}, ${n} ${plural(n, 'ночь', 'ночи', 'ночей')}` : 'Выберите даты заезда и выезда';
    const nn = n || 1, sum = PRICE * nn * h.count;
    const lines = [
      [`Проживание: ${PRICE} BYN × ${nn} ${plural(nn, 'ночь', 'ночи', 'ночей')}${h.count > 1 ? ' × 2 дома' : ''}`, `${sum} BYN`],
      ['Гостей', `${g} из ${h.cap}`],
      ...extras().map(x => [x, 'по запросу']),
    ];
    $('#sumLines').innerHTML = lines.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    tween(sum);
    checkCapacity();
  };

  form.addEventListener('change', update);
  form.addEventListener('input', e => { if (e.target.name === 'guests' || e.target.name === 'from' || e.target.name === 'to') update(); });
  f.from.addEventListener('change', () => {
    if (!f.from.value) return;
    const next = new Date(new Date(f.from.value).getTime() + 864e5);
    f.to.min = iso(next);
    if (!f.to.value || f.to.value <= f.from.value) f.to.value = iso(next);
    setErr('from', ''); update();
  });
  $$('[data-step]', form).forEach(b => b.addEventListener('click', () => {
    f.guests.value = Math.min(11, Math.max(1, (+f.guests.value || 1) + +b.dataset.step)); update();
  }));
  $$('[data-pick]').forEach(a => a.addEventListener('click', () => {
    const r = form.querySelector(`input[name=house][value="${a.dataset.pick}"]`); if (r) { r.checked = true; update(); }
  }));

  /* телефон: белорусский номер форматируем как +375 29 123-45-67, остальные страны пропускаем как есть */
  const phone = f.phone;
  phone.addEventListener('focus', () => { if (!phone.value) phone.value = '+375 '; });
  phone.addEventListener('blur', () => { if (phone.value.trim() === '+375') phone.value = ''; });
  phone.addEventListener('input', () => {
    let d = phone.value.replace(/\D/g, '');
    if (d.startsWith('80') && d.length > 2) d = '375' + d.slice(2);
    if (!d.startsWith('375')) { phone.value = (phone.value.trim().startsWith('+') ? '+' : '') + d; return; }
    d = d.slice(3, 12);
    let s = '+375 ' + d.slice(0, 2);
    if (d.length > 2) s += ' ' + d.slice(2, 5);
    if (d.length > 5) s += '-' + d.slice(5, 7);
    if (d.length > 7) s += '-' + d.slice(7, 9);
    phone.value = s;
    if (phone.getAttribute('aria-invalid') === 'true') validatePhone();
  });
  const validatePhone = () => {
    const v = phone.value.trim(), digits = v.replace(/\D/g, '');
    const by = /^\+375 (25|29|33|44) \d{3}-\d{2}-\d{2}$/.test(v);
    const other = v.startsWith('+') && !v.startsWith('+375') && digits.length >= 10 && digits.length <= 15;
    setErr('phone', by || other ? '' : 'Укажите номер полностью, например +375 29 123-45-67.');
    return by || other;
  };
  phone.addEventListener('blur', () => { if (phone.value) validatePhone(); });

  const validate = () => {
    let ok = true, first = null;
    const bad = (el, msg) => { setErr(el, msg); ok = false; first = first || (typeof el === 'string' ? f[el] : el); };
    ['from', 'to', 'name'].forEach(k => setErr(k, ''));
    if (!f.from.value) bad('from', 'Выберите дату заезда.');
    else if (f.from.value < iso(today)) bad('from', 'Дата заезда уже прошла.');
    if (!f.to.value) bad('to', 'Выберите дату выезда.');
    else if (f.from.value && f.to.value <= f.from.value) bad('to', 'Выезд должен быть позже заезда.');
    else if (nights() > 30) bad('to', 'Больше 30 ночей обсудим лично, позвоните нам.');
    if (!checkCapacity()) { ok = false; first = first || f.guests; }
    if (f.name.value.trim().length < 2) bad('name', 'Напишите, как к Вам обращаться.');
    if (!validatePhone()) { ok = false; first = first || phone; }
    if (first) first.focus();
    return ok;
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#formErr'); err.textContent = '';
    if (f.website.value) return;
    if (!validate()) { err.textContent = 'Проверьте поля, отмеченные выше.'; return; }
    const h = HOUSES[f.house.value], n = nights(), ex = extras();
    const payload = {
      kind: 'stay', house: h.name, from: f.from.value, to: f.to.value, nights: n, guests: +f.guests.value,
      extras: ex, name: f.name.value.trim(), phone: phone.value.trim(), via: f.via.value,
      comment: f.comment.value.trim(), estimate: PRICE * n * h.count, website: f.website.value,
    };
    const btn = $('#submitBtn');
    if (BOT) {
      btn.disabled = true; btn.textContent = 'Отправляем…';
      try {
        const r = await fetch(BOT + '/book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        if (!r.ok) throw new Error(r.status);
      } catch {
        btn.disabled = false; btn.textContent = 'Отправить заявку';
        err.textContent = 'Не получилось отправить. Позвоните нам: +375 29 292-05-82.';
        return;
      }
    }
    $('#tgMsg').textContent =
      `Новая заявка с сайта\n${h.name}\n${fmt(payload.from)} – ${fmt(payload.to)}, ${n} ${plural(n, 'ночь', 'ночи', 'ночей')}\nГостей: ${payload.guests}` +
      (ex.length ? `\nДополнительно: ${ex.join(', ')}` : '') +
      `\nПо сайту: от ${payload.estimate} BYN\n${payload.name}, ${payload.phone}\nСвязаться: ${payload.via}` +
      (payload.comment ? `\n${payload.comment}` : '');
    form.hidden = true; done.hidden = false; done.focus();
    done.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (window.gsap && !reduce) gsap.from(done.children, { y: 16, autoAlpha: 0, duration: .6, stagger: .08, ease: 'power3.out' });
  });
  $('#again').addEventListener('click', () => {
    form.reset(); done.hidden = true; form.hidden = false;
    $('#submitBtn').disabled = false; $('#submitBtn').textContent = 'Отправить заявку';
    $$('[aria-invalid]', form).forEach(el => setErr(el, ''));
    update(); f.from.focus();
  });
  update();

  /* ---------- анимации: вход героя, проявление фото, параллакс озера, расстояния ---------- */
  const motion = () => {
    const root = document.documentElement;
    if (reduce || !window.gsap || !window.ScrollTrigger) { root.classList.remove('js-motion'); return; }
    gsap.registerPlugin(ScrollTrigger);

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.fromTo('.hero__img', { scale: 1.12 }, { scale: 1, duration: 2.2, ease: 'power2.out' }, 0)
      .fromTo('[data-hero-line]', { yPercent: 105, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.1, stagger: .12 }, .2)
      .fromTo('[data-hero]', { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .9, stagger: .1 }, .55)
      .add(() => root.classList.remove('js-motion'));

    gsap.to('.hero__img', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    $$('.reveal').forEach(fig => {
      const img = $('img', fig);
      gsap.fromTo(fig, { clipPath: 'inset(14% 0% 14% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power3.inOut',
        scrollTrigger: { trigger: fig, start: 'top 85%', once: true },
      });
      gsap.fromTo(img, { scale: 1.14 }, { scale: 1, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: fig, start: 'top 85%', once: true } });
    });

    gsap.fromTo('.parallax img', { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.lake__media', start: 'top bottom', end: 'bottom top', scrub: true } });

    gsap.from('#dist li', { y: 24, autoAlpha: 0, duration: .8, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: '#dist', start: 'top 82%', once: true } });

    addEventListener('load', () => ScrollTrigger.refresh());
  };
  try { motion(); } catch (e) { document.documentElement.classList.remove('js-motion'); }
})();
