/* Shared demo enhancements: animated booking calendar, photo viewer,
   summer/winter hero, live preview of the owner's Telegram request.
   Each site themes it with CSS variables (see enhance.css). */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };
  const fmt = d => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

  /* ---------------- calendar ---------------- */
  (() => {
    const box = $('#days'); if (!box) return;
    const MONTHS = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const BUSY = (window.BUSY_RANGES || []).map(([s, e]) => [new Date(s + 'T00:00'), new Date(e + 'T00:00')]);
    const busy = d => BUSY.some(([s, e]) => d >= s && d < e);
    const rangeBusy = (s, e) => BUSY.some(([x, y]) => x < e && s < y);
    let cur = new Date(today.getFullYear(), today.getMonth(), 1), a = null, b = null, grid = box, hintT;

    const wrap = document.createElement('div'); wrap.className = 'days-wrap';
    box.parentNode.insertBefore(wrap, box); wrap.appendChild(box);
    const hint = document.createElement('div'); hint.className = 'cal-hint'; hint.setAttribute('aria-live', 'polite');
    const sum = document.createElement('div'); sum.className = 'cal-sum'; sum.setAttribute('aria-live', 'polite');
    const legend = wrap.parentNode.querySelector('.legend');
    wrap.after(hint); (legend || hint).after(sum);
    const title = $('#month'), prev = $('#prev'), next = $('#next'), input = $('#dates');

    const say = t => { hint.textContent = t; hint.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => hint.classList.remove('on'), 2600); };
    const no = el => { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); };

    function build(month) {
      const g = document.createElement('div'); g.className = 'days';
      ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].forEach(h => g.insertAdjacentHTML('beforeend', '<div class="h">' + h + '</div>'));
      const off = (month.getDay() + 6) % 7; for (let i = 0; i < off; i++) g.insertAdjacentHTML('beforeend', '<div></div>');
      const n = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
      for (let i = 1; i <= n; i++) {
        const d = new Date(month.getFullYear(), month.getMonth(), i);
        const el = document.createElement('div'); el.className = 'd'; el.dataset.t = +d;
        el.innerHTML = '<span>' + i + '</span>';
        if (d < today) el.classList.add('past');
        else if (busy(d)) { el.classList.add('busy'); el.setAttribute('aria-disabled', 'true'); el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', fmt(d) + ', занято'); }
        else { el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', fmt(d)); }
        g.appendChild(el);
      }
      return g;
    }
    function paint() {
      let k = 0;
      $$('.d', grid).forEach(el => {
        const t = +el.dataset.t, on = (a && t === +a) || (b && t === +b), mid = a && b && t > +a && t < +b;
        if (mid && !el.classList.contains('mid')) el.style.setProperty('--i', k++); else if (mid) k++;
        el.classList.toggle('on', !!on); el.classList.toggle('mid', !!mid);
        el.classList.toggle('start', !!(a && t === +a && b)); el.classList.toggle('end', !!(b && t === +b));
        el.setAttribute('aria-pressed', on || mid ? 'true' : 'false');
      });
      if (input) input.value = !a ? '' : b ? fmt(a) + ' – ' + fmt(b) : 'Заезд ' + fmt(a);
      if (a && b) {
        const n = Math.round((b - a) / 864e5);
        sum.innerHTML = '<b>' + n + ' ' + plural(n, 'ночь', 'ночи', 'ночей') + '</b><span>Стоимость посчитаем по ценам хозяев</span>';
        sum.classList.add('on');
      } else if (a) { sum.innerHTML = '<span>Теперь выберите день выезда</span>'; sum.classList.add('on'); }
      else sum.classList.remove('on');
      document.dispatchEvent(new CustomEvent('calchange', { detail: { a, b } }));
      prev && (prev.disabled = cur <= new Date(today.getFullYear(), today.getMonth(), 1));
    }
    function pick(el) {
      if (!el || el.classList.contains('past')) return;
      if (el.classList.contains('busy')) { no(el); say('Этот день уже занят, выберите другой'); return; }
      const d = new Date(+el.dataset.t);
      if (a && (+d === +a || (b && +d === +b))) { a = b = null; }
      else if (!a || b) { a = d; b = null; }
      else if (d > a && !rangeBusy(a, d)) b = d;
      else if (d > a) { no(el); say('Между этими датами есть занятые дни'); a = d; b = null; }
      else { a = d; b = null; }
      paint();
    }
    function go(dir) {
      const nm = new Date(cur.getFullYear(), cur.getMonth() + dir, 1);
      if (dir < 0 && nm < new Date(today.getFullYear(), today.getMonth(), 1)) return;
      cur = nm;
      $$('.days', wrap).forEach(g => { if (g !== grid) g.remove(); });
      const old = grid, fresh = build(cur);
      const h0 = wrap.offsetHeight;
      old.removeAttribute('id'); fresh.id = 'days';
      wrap.appendChild(fresh); grid = fresh; paint();
      if (title) title.textContent = MONTHS[cur.getMonth()] + ' ' + cur.getFullYear();
      if (RM) { old.remove(); return; }
      old.style.cssText = 'position:absolute;left:0;right:0;top:0';
      const h1 = fresh.offsetHeight;
      const o = { duration: 360, easing: 'cubic-bezier(.22,.8,.24,1)' };
      old.style.pointerEvents = 'none';
      old.animate([{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(' + (-dir * 36) + '%)', opacity: 0 }], { ...o, fill: 'forwards' });
      setTimeout(() => old.remove(), o.duration + 30);
      fresh.animate([{ transform: 'translateX(' + (dir * 36) + '%)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], o);
      wrap.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], o);
      title && title.animate([{ opacity: 0, transform: 'translateY(' + (dir * 6) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
    }
    wrap.addEventListener('click', e => pick(e.target.closest('.d')));
    wrap.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.d')) { e.preventDefault(); pick(e.target.closest('.d')); } });
    prev && (prev.onclick = () => go(-1)); next && (next.onclick = () => go(1));
    let sx = 0, sy = 0;
    wrap.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    wrap.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1); }, { passive: true });

    const first = build(cur); first.id = 'days'; box.replaceWith(first); grid = first;
    if (title) title.textContent = MONTHS[cur.getMonth()] + ' ' + cur.getFullYear();
    paint();
    // live busy dates from the bot backend: [['2026-12-20','2026-12-22'], ...]
    window.calAddBusy = list => {
      (list || []).forEach(([s, e]) => BUSY.push([new Date(s + 'T00:00'), new Date(e + 'T00:00')]));
      if (a && (busy(a) || (b && rangeBusy(a, b)))) a = b = null;
      const fresh = build(cur); fresh.id = 'days'; grid.replaceWith(fresh); grid = fresh; paint();
    };
    window.calRange = () => (a && b ? [a, b] : null);
  })();

  /* ---------------- photo viewer ---------------- */
  (() => {
    const imgs = $$('section img, figure.hero-r img').filter(i => !i.closest('[data-nolb]'));
    if (!imgs.length) return;
    imgs.forEach(i => { i.classList.add('zoomable'); i.setAttribute('tabindex', '0'); i.setAttribute('role', 'button'); });
    const lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Просмотр фото');
    lb.innerHTML = '<div class="lb-bg"></div><img class="lb-img" alt=""><button class="lb-x" aria-label="Закрыть">×</button><button class="lb-p" aria-label="Предыдущее фото">‹</button><button class="lb-n" aria-label="Следующее фото">›</button><div class="lb-cap"></div>';
    document.body.appendChild(lb);
    const big = $('.lb-img', lb), cap = $('.lb-cap', lb);
    let idx = 0, open = false, zoom = false, lastFocus;
    const fit = img => {
      const pad = innerWidth < 700 ? 12 : 56, vw = innerWidth - pad * 2, vh = innerHeight - pad * 2 - 40;
      const r = (img.naturalWidth || 4) / (img.naturalHeight || 3); let w = vw, h = w / r; if (h > vh) { h = vh; w = h * r; }
      return { left: (innerWidth - w) / 2, top: (innerHeight - h - 40) / 2, width: w, height: h };
    };
    const place = r => Object.assign(big.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    const flip = (from, to) => [{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})` }, { transform: 'none' }];
    const setCap = () => { cap.textContent = (imgs[idx].alt || '') + '   ' + (idx + 1) + ' / ' + imgs.length; };
    function show(i, fromEl) {
      idx = (i + imgs.length) % imgs.length; const src = imgs[idx]; zoom = false; big.classList.remove('z');
      big.src = src.currentSrc || src.src; big.alt = src.alt; setCap();
      const to = fit(src); place(to);
      if (fromEl && !RM) big.animate(flip(fromEl.getBoundingClientRect(), to), { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    function openAt(i) {
      lastFocus = document.activeElement; open = true; lb.classList.add('on'); document.documentElement.classList.add('lb-lock');
      show(i, imgs[i]); $('.lb-x', lb).focus();
    }
    function close() {
      if (!open) return; open = false; const src = imgs[idx], r = src.getBoundingClientRect(), to = big.getBoundingClientRect();
      lb.classList.remove('on'); document.documentElement.classList.remove('lb-lock');
      const vis = r.bottom > 0 && r.top < innerHeight;
      if (!RM && vis) big.animate([{ transform: 'none' }, { transform: `translate(${r.left - to.left}px,${r.top - to.top}px) scale(${r.width / to.width},${r.height / to.height})` }], { duration: 360, easing: 'cubic-bezier(.4,0,.2,1)' });
      lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
    }
    function step(dir) {
      if (RM) return show(idx + dir);
      big.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-dir * 60}px)`, opacity: 0 }], { duration: 160, easing: 'ease-in' }).onfinish = () => {
        show(idx + dir); big.animate([{ transform: `translateX(${dir * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
      };
    }
    imgs.forEach((im, i) => { im.addEventListener('click', () => openAt(i)); im.addEventListener('keydown', e => { if (e.key === 'Enter') openAt(i); }); });
    $('.lb-x', lb).onclick = close; $('.lb-bg', lb).onclick = close;
    $('.lb-p', lb).onclick = () => step(-1); $('.lb-n', lb).onclick = () => step(1);
    addEventListener('keydown', e => { if (!open) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    big.addEventListener('dblclick', e => toggleZoom(e));
    let tapT = 0; big.addEventListener('touchend', e => { const n = Date.now(); if (n - tapT < 300) { toggleZoom(e.changedTouches[0]); e.preventDefault(); } tapT = n; });
    function toggleZoom(p) { zoom = !zoom; const r = big.getBoundingClientRect(); big.style.transformOrigin = ((p.clientX - r.left) / r.width * 100) + '% ' + ((p.clientY - r.top) / r.height * 100) + '%'; big.classList.toggle('z', zoom); }
    big.addEventListener('pointermove', e => { if (!zoom) return; const r = big.getBoundingClientRect(); big.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%'; });
    let sx = 0, sy = 0; lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener('touchend', e => { if (zoom) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close(); else if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1); }, { passive: true });
    addEventListener('resize', () => { if (open) place(fit(imgs[idx])); });
  })();

  /* ---------------- summer / winter ---------------- */
  $$('[data-season]').forEach(group => {
    const img = $(group.dataset.season), capEl = group.dataset.cap ? $(group.dataset.cap) : null; if (!img) return;
    $$('button', group).forEach(btn => btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-pressed') === 'true') return;
      $$('button', group).forEach(x => x.setAttribute('aria-pressed', x === btn ? 'true' : 'false'));
      const src = btn.dataset.src, layer = img.cloneNode(); layer.src = src; layer.alt = btn.dataset.alt || img.alt; layer.classList.add('season-layer');
      img.after(layer);
      const done = () => { img.src = src; img.alt = layer.alt; layer.remove(); };
      if (RM) done(); else layer.animate([{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 700, easing: 'ease-out' }).onfinish = done;
      if (capEl && btn.dataset.caption) { capEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).onfinish = () => { capEl.textContent = btn.dataset.caption; capEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); }; }
    }));
  });

  /* ---------------- owner's request preview ---------------- */
  (() => {
    const p = $('.tgp'); if (!p) return;
    const map = { house: '#house', extra: '#extra', banya: '#banyaOpt', name: '#fname', guests: '#guests', phone: '#phone', dates: '#dates' };
    const val = k => { const el = $(map[k]); if (!el) return ''; return el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : el.value.trim(); };
    const upd = () => $$('[data-f]', p).forEach(s => { const v = val(s.dataset.f); const nv = v || s.dataset.ph || '…'; if (s.textContent !== nv) { s.textContent = nv; s.classList.toggle('empty', !v); if (!RM) s.animate([{ backgroundColor: 'var(--tgp-flash)' }, { backgroundColor: 'transparent' }], { duration: 700 }); } });
    document.addEventListener('input', upd); document.addEventListener('change', upd); document.addEventListener('calchange', upd); upd();
    $$('.tgp-btns button', p).forEach(bn => bn.addEventListener('click', () => { const st = $('.tgp-status', p); st.textContent = bn.dataset.say; st.classList.add('on'); }));
  })();

  /* ---------------- review carousel arrows ---------------- */
  $$('.revs').forEach(r => {
    const track = $('.revs-track', r), pb = $('.revs-p', r), nb = $('.revs-n', r); if (!track) return;
    const by = dir => track.scrollBy({ left: dir * track.clientWidth * .85, behavior: RM ? 'auto' : 'smooth' });
    pb && (pb.onclick = () => by(-1)); nb && (nb.onclick = () => by(1));
    const st = () => { pb && (pb.disabled = track.scrollLeft < 8); nb && (nb.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 8); };
    track.addEventListener('scroll', st, { passive: true }); addEventListener('resize', st); st();
  });
})();
