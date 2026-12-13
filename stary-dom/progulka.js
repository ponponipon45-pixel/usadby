'use strict';
// Прогулка по домам. Каждое фото комнаты считаем коробкой: пол, потолок, стены, дальняя стена.
// Камера идёт внутрь этой коробки, в дверном проёме уже видна следующая комната.
// b: дальняя стена на фото [лево, верх, право, низ] в долях; v: точка схода; f: глубина;
// c: куда смотрим по ширине [в начале, в конце] (важно на телефоне, там виден кусок фото)
// vyhod: dver = в проём на фото p, stena = мимо сруба в соседнюю комнату, verh = на этаж выше
const NAR = [-9, -9, 10];
const PROGULKI = {
  dom1: [
    { n: 'd1-fasad', ar: 1.518, nar: .735, v: [.46, .6], f: .9, c: [.575, .5], y: [.43, .5], zum: .82, zumT: .98, hod: .1, t: '', vyhod: { tip: 'dver', p: [.293, .545, .338, .672] } },
    { n: 'd1-prihozhaya', ar: .79, b: [.385, .218, 1.06, .645], v: [.7, .44], f: .52, c: [.5, .56], t: 'Прихожая', s: 'Скамья, вешалка, зеркало. Прямо перед вами кухня.', vyhod: { tip: 'dver', p: [.565, .283, .872, .633] } },
    { n: 'd1-kuhnya', ar: 1.333, b: [.385, .345, .7, .612], v: [.53, .47], f: .6, c: [.36, .55], t: 'Кухня-столовая', s: 'Длинный стол, газовая плита, микроволновка, стиральная машина.', vyhod: { tip: 'dver', p: [.397, .362, .432, .608] } },
    { n: 'd1-gostinaya', ar: 1.333, b: [.42, .365, .905, .6], v: [.66, .46], f: .62, c: [.3, .62], t: 'Гостиная', s: 'Стол с лавками из толстых досок, диваны и телевизор.', vyhod: { tip: 'stena' } },
    { n: 'd1-spalnya1', ar: 1.333, b: [.085, .32, .42, .6], v: [.17, .46], f: .62, c: [.28, .6], t: 'Первая спальня', s: 'Три односпальные кровати, кресло и три окна.', vyhod: { tip: 'stena' } },
    { n: 'd1-spalnya2', ar: 1.333, b: [.565, .26, .845, .585], v: [.72, .45], f: .62, c: [.3, .68], hod: .2, t: 'Вторая спальня', s: 'Двуспальная кровать, ещё одна односпальная, комод и кресло.' },
  ],
  dom2: [
    { n: 'd2-fasad', ar: 1.333, nar: .8, v: [.6, .68], f: .9, c: [.42, .55], y: [.46, .5], zum: .96, zumT: .98, hod: .08, t: '', vyhod: { tip: 'dver', p: [.6, .5, .715, .785] } },
    { n: 'd2-veranda', ar: 1.006, b: [.1, .26, .92, .93], v: [.5, .7], f: .7, c: [.56, .42], y: [.72, .55], hod: .06, t: 'Веранда', s: 'Стол и лавки под крышей. Дождь ужину не помешает.', vyhod: { tip: 'dver', p: [.14, .46, .245, .985] } },
    { n: 'd2-prihozhaya', ar: .75, b: [.1, .17, .62, .6], v: [.47, .42], f: .52, c: [.42, .55], t: 'Прихожая', s: 'Окна углом, лавка и большой шкаф с зеркалом.', vyhod: { tip: 'stena' } },
    { n: 'd2-gostinaya', ar: 1.333, b: [.35, .3, .69, .56], v: [.51, .45], f: .6, c: [.26, .62], t: 'Гостиная', s: 'Стол для большой компании, угловой диван и телевизор.', vyhod: { tip: 'stena' } },
    { n: 'd2-kuhnya', ar: 1.333, b: [.215, .205, .81, .665], v: [.475, .46], f: .62, c: [.45, .52], t: 'Кухня', s: 'В той же комнате, с окном во двор. Холодильник, посуда, стиральная машина.', vyhod: { tip: 'verh' } },
    { n: 'd2-koridor', ar: .75, b: [.35, .318, .492, .505], v: [.42, .43], f: .52, c: [.5, .45], t: 'Второй этаж', s: 'По лестнице наверх, под крышу. Здесь спальни.', vyhod: { tip: 'dver', p: [.358, .342, .446, .5] } },
    { n: 'd2-spalnya1', ar: 1.333, b: [.29, .1, 1.3, .7], v: [.6, .42], f: .7, c: [.24, .6], t: 'Спальня с широкой кроватью', s: 'Под скатом крыши, с окном и диванчиком.', vyhod: { tip: 'stena' } },
    { n: 'd2-spalnya2', ar: 1.333, b: [.33, .39, .79, .6], v: [.58, .45], f: .62, c: [.3, .66], hod: .2, t: 'Спальня на двоих', s: 'Две отдельные кровати и небольшой диван.' },
  ],
  banya: [
    { n: 'b-predbannik', ar: 1.333, b: [.47, .17, 1.02, .7], v: [.66, .42], f: .66, c: [.36, .62], t: 'Комната отдыха', s: 'Длинный стол с лавками и маленькие окна в срубе.', vyhod: { tip: 'stena' } },
    { n: 'b-dver', ar: .75, b: [-.04, .23, .89, .69], v: [.6, .45], f: .52, c: [.3, .5], t: 'Камин', s: 'Кирпичный, с дровами под рукой. Дверь справа ведёт в мойку.', vyhod: { tip: 'dver', p: [.482, .287, .7, .69] } },
    { n: 'b-moyka', ar: .75, b: [.215, .1, .62, .655], v: [.42, .42], f: .55, c: [.45, .45], t: 'Мойка', s: 'Тазы, лавка и войлочные шапки.', vyhod: { tip: 'stena' } },
    { n: 'b-parnaya', ar: 1.333, b: [.2, .08, .78, .41], v: [.48, .33], f: .8, c: [.2, .74], y: [.36, .5], hod: .05, t: 'Парная', s: 'Полки в три яруса: чем выше, тем жарче.' },
  ],
};

(() => {
  const VERT = 'attribute vec2 a;varying vec2 S;uniform float ra;void main(){S=vec2(a.x*.5*ra,-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const FRAG = `precision highp float;varying vec2 S;uniform float ra,q,dol,sv,ser;uniform int tip;uniform vec2 sd,sm;uniform sampler2D A,B,K;
uniform vec4 ab,bb,pr;uniform vec4 av,bv;uniform vec4 ac,bc;uniform vec3 am,bm;uniform float wc,ww;
vec4 k(sampler2D t,vec2 s,vec4 b,vec4 v,vec4 c,vec3 m,out vec2 p){
 vec2 r=vec2(v.w,1.),V=v.xy*r;vec3 d=vec3((c.xy*r+s*c.z-V)/v.z,1.);
 d.xy+=vec2(d.x==0.?1e-5:0.,d.y==0.?1e-5:0.);
 vec2 lo=(b.xy*r-V)/v.z,hi=(b.zw*r-V)/v.z;
 vec2 w=(mix(lo,hi,step(0.,d.xy))-m.xy)/d.xy;
 float l=min(1.-m.z,min(w.x,w.y));vec3 P=m+d*l;p=(V+v.z*P.xy/P.z)/r;
 return texture2D(t,clamp(p,.002,.998));}
vec3 brus(vec2 u){u.y=abs(fract(u.y*.5)*2.-1.);float e=min(u.x,1.-u.x);vec3 c=texture2D(K,vec2(u.x,u.y*.98+.01)).rgb;return mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.78,.72,.66),ser)*smoothstep(0.,.1,e);}
void main(){vec2 p,o;vec4 a=k(A,S,ab,av,ac,am,p);
 if(tip==1){float e=.0015+.004*q;vec2 g=smoothstep(pr.xy-e,pr.xy+e,p)*(1.-smoothstep(pr.zw-e,pr.zw+e,p));
  vec4 b=k(B,(S-sd)/sm,bb,bv,bc,bm,o);a=mix(a,vec4(b.rgb*sv,1.),g.x*g.y*dol);}
 else if(tip>1){float x=tip==2?S.x:S.y,y=tip==2?S.y:S.x;vec4 b=k(B,S,bb,bv,bc,bm,o);
  bool pos=tip==2?x>wc:x<wc;if(pos)a=b;
  float u=(x-wc)/ww+.5,t=1.-smoothstep(0.,.16,abs(x-wc)-ww*.5);a.rgb*=1.-.5*t;
  if(u>0.&&u<1.)a=vec4(brus(vec2(u,y/(ww*3.2)+.5+wc*.12)),1.);}
 gl_FragColor=vec4(a.rgb*a.a,a.a);}`;

  const tiho = matchMedia('(prefers-reduced-motion: reduce)');
  const pl = x => x * x * (3 - 2 * x), mezh = (a, b, t) => a + (b - a) * t, zazh = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const STOIM = .5, IDEM = .75; // сколько экранов листать: стоим в комнате и идём в следующую
  const mysh = { x: 0, y: 0 }; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mysh.x = e.clientX / innerWidth - .5; mysh.y = e.clientY / innerHeight - .5; } }, { passive: true });
  const put = n => `img/${n}.webp`;

  class Progulka {
    constructor(el) {
      this.el = el; this.k = PROGULKI[el.dataset.progulka]; this.sc = el.querySelector('.scena'); this.cv = el.querySelector('canvas');
      this.nebo = el.querySelector('.nebo'); this.zag = el.querySelector('.zag-neba'); this.niz = el.querySelector('.hero-niz'); this.pod = el.querySelector('.podpis');
      this.h = this.pod.querySelector('.p-t'); this.p = this.pod.querySelector('.p-s'); this.rels = el.querySelector('.rels');
      this.tek = -1; this.cur = null; this.tx = {}; this.est = {}; this.nach = [];
      let s = 0; this.k.forEach((r, i) => { this.nach.push(s); s += STOIM + (r.vyhod ? IDEM : 0); }); this.vsego = s;
      this.k.forEach((r, i) => {
        if (!r.t) return; const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', r.t); b.title = r.t; b.innerHTML = '<i></i><i></i>';
        b.onclick = () => this.k_komnate(i); r.kn = b; this.rels.append(b);
      });
      if (tiho.matches || !this.gl_nachat()) return this.prosto();
      el.style.setProperty('--ekr', this.vsego); el.classList.add('idet');
      el.querySelector('[data-voyti]')?.addEventListener('click', () => this.k_komnate(1));
      this.cv.addEventListener('click', () => { if (this.tek >= 0) window.otkrytFoto?.(this.k[this.tek].n); });
      new IntersectionObserver(e => { this.vidno = e[0].isIntersecting; if (this.vidno) { this.gruzit(); this.krutit(); } }, { rootMargin: '60% 0px' }).observe(el);
      this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.prosto(); });
      new ResizeObserver(() => { this.razmer = null; this.krutit(); }).observe(this.sc);
    }
    // без WebGL или с выключенной анимацией: обычная лента фото с подписями
    prosto() {
      this.mertv = true; this.el.classList.remove('idet'); this.el.classList.add('prosto');
      const l = document.createElement('div'); l.className = 'lenta';
      this.k.forEach(r => { if (!r.t) return; const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<img loading="lazy" src="${put(r.n)}" alt=""><b></b><span></span>`; b.children[0].alt = r.t; b.children[1].textContent = r.t; b.children[2].textContent = r.s; b.onclick = () => window.otkrytFoto?.(r.n); l.append(b); });
      this.el.append(l);
    }
    gl_nachat() {
      const gl = this.gl = this.cv.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) return false;
      const pr = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(h)); return false; } gl.attachShader(pr, h); }
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false; gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      this.u = {}; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const x = gl.getActiveUniform(pr, i); this.u[x.name] = gl.getUniformLocation(pr, x.name); }
      ['A', 'B', 'K'].forEach((x, i) => gl.uniform1i(this.u[x], i));
      this.pusto = this.tekstura(null); return true;
    }
    tekstura(bm) {
      const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      if (bm) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bm); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([43, 36, 30, 255]));
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    }
    async odno(n) {
      if (this.est[n]) return; this.est[n] = 1;
      try {
        const bl = await (await fetch(put(n))).blob(); let bm;
        try { bm = await createImageBitmap(bl, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
        catch { bm = new Image(); bm.src = URL.createObjectURL(bl); await bm.decode(); }
        this.tx[n] = this.tekstura(bm); bm.close?.(); this.gryaz = true; this.krutit();
      } catch { this.est[n] = 0; }
    }
    async gruzit() { // сначала ближайшие комнаты
      if (this.gruzim) return; this.gruzim = true;
      const i = Math.max(0, this.gde(this.tsel()).i), por = [...this.k.keys()].sort((a, b) => Math.abs(a - i - .2) - Math.abs(b - i - .2));
      await this.odno(this.k[por[0]].n); this.odno('srub'); for (const j of por.slice(1)) await this.odno(this.k[j].n);
    }
    H() { return this.sc.clientHeight; }
    tsel() { const r = this.el.getBoundingClientRect(); return zazh(-r.top / this.H(), 0, this.vsego); }
    gde(s) { let i = this.k.length - 1; while (i && s < this.nach[i]) i--; const d = s - this.nach[i], r = this.k[i]; return { i, st: zazh(d / STOIM), q: r.vyhod ? zazh((d - STOIM) / IDEM) : 0 }; }
    k_komnate(i) { scrollTo({ top: scrollY + this.el.getBoundingClientRect().top + (this.nach[i] + STOIM * .5) * this.H(), behavior: 'smooth' }); }
    krutit() { if (!this.zapl && this.vidno && !this.mertv) { this.zapl = true; requestAnimationFrame(t => this.kadr(t)); } }

    // вид камеры в комнате r: st = сколько простояли, e = насколько ушли к выходу
    vid(r, st, e, vh, sh) {
      const uz = zazh((1.15 - this.ra) / .6), zum = mezh(r.zum || .95, r.zumT || .95, uz), k = Math.min(1, r.ar / this.ra) * zum;
      const pol = this.ra * k / r.ar / 2, shag = uz < .05 ? .25 : 1; // на широком экране почти не вертим головой
      let cx = mezh(.5, mezh(r.c[0], r.c[1], pl(st)), shag), cy = r.y ? mezh(r.y[0], r.y[1], uz) : .5;
      if (r.nar) cx = mezh(r.c[0], mezh(r.c[1], mezh(r.c[1], r.vyhod.p[0], .25), st), uz);
      cx = zazh(cx, pol, 1 - pol); cy = zazh(cy, k / 2, 1 - k / 2);
      let m = [sh[0], sh[1], (r.hod || .12) * pl(st)];
      if (vh) { m[0] += vh; }
      return { cx, cy, k, m };
    }
    kadr(t) {
      this.zapl = false; if (!this.vidno || this.mertv) return;
      const dt = Math.min(.05, (t - (this.t0 || t)) / 1000); this.t0 = t;
      const c = this.tsel(); if (this.cur === null || Math.abs(c - this.cur) > 2.2) this.cur = c; this.cur += (c - this.cur) * (1 - Math.exp(-dt * 7.5));
      const gl = this.gl, u = this.u;
      if (!this.razmer) { const w = this.sc.clientWidth, h = this.sc.clientHeight, d = Math.min(devicePixelRatio || 1, w < 800 ? 1.75 : 1.5); this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); this.ra = w / h; this.razmer = [w, h]; gl.viewport(0, 0, this.cv.width, this.cv.height); gl.uniform1f(u.ra, this.ra); }
      const { i, st, q } = this.gde(this.cur), r = this.k[i], s = this.k[i + 1];
      this.mx = mezh(this.mx || 0, mysh.x, .05); this.my = mezh(this.my || 0, mysh.y, .05);
      const T = t / 1000, sh = [this.mx * .05 + .014 * Math.sin(T * .41) + .006 * Math.sin(T * .97), this.my * .025 + .006 * Math.sin(T * .53 + 1)];
      const a = this.vid(r, st, q, 0, sh); let b = null, tip = 0;
      const V = [r.v[0] * r.ar, r.v[1]];
      if (q > 0 && s) {
        b = this.vid(s, 0, 0, 0, sh);
        if (r.vyhod.tip === 'dver') {
          tip = 1; const p = r.vyhod.p, e = pl(q), w = (p[2] - p[0]) * r.ar, h = p[3] - p[1];
          const kon = Math.min(w / this.ra, h) / a.k * .94, nach = 1 - a.m[2], d = nach * Math.pow(kon / nach, e);
          const tx = ((p[0] + p[2]) / 2 * r.ar - V[0]) / r.f, ty = ((p[1] + p[3]) / 2 - V[1]) / r.f, g = pl(zazh(q * 1.15));
          a.m = [mezh(a.m[0], tx, g), mezh(a.m[1], ty, g), 1 - d];
          const pol = this.ra * a.k / r.ar / 2; a.cx = mezh(a.cx, r.v[0], g); a.cy = mezh(a.cy, r.v[1], g);
          // где сейчас проём на экране
          const X = x => ((x * r.ar - V[0]) / r.f - a.m[0]) / d * r.f, Y = y => ((y - V[1]) / r.f - a.m[1]) / d * r.f;
          const naE = (v, o, n) => (v + V[n] - o * (n ? 1 : r.ar)) / a.k;
          const x0 = naE(X(p[0]), a.cx, 0), x1 = naE(X(p[2]), a.cx, 0), y0 = naE(Y(p[1]), a.cy, 1), y1 = naE(Y(p[3]), a.cy, 1);
          const m = Math.min(1, Math.max((x1 - x0) / this.ra, y1 - y0)), os = 1 - Math.pow(m, 4);
          gl.uniform2f(u.sd, (x0 + x1) / 2 * os, (y0 + y1) / 2 * os); gl.uniform2f(u.sm, m, m);
          gl.uniform4f(u.pr, ...p); gl.uniform1f(u.dol, pl(zazh(r.nar ? (q - .22) / .34 : (q - .26) / .16))); gl.uniform1f(u.sv, r.nar ? mezh(.25, 1, pl(zazh((q - .45) / .55))) : mezh(.7, 1, q));
        } else {
          const e = pl(q); tip = r.vyhod.tip === 'verh' ? 3 : 2; const ww = tip === 2 ? Math.min(.5, .24 + this.ra * .14) : .34, kr = (tip === 2 ? this.ra : 1) / 2 + ww * .52;
          gl.uniform1f(u.ww, ww); gl.uniform1f(u.wc, tip === 2 ? mezh(kr, -kr, e) : mezh(-kr, kr, e));
          const ax = tip === 2 ? 0 : 1; a.m[ax] += (ax ? -.16 : .2) * e; b.m[ax] += (ax ? .16 : -.2) * (1 - e);
        }
      }
      const post = (pre, r, v) => {
        const bx = r.nar ? [NAR[0], NAR[1], NAR[2], r.nar] : r.b; gl.uniform4f(u[pre + 'b'], ...bx); gl.uniform4f(u[pre + 'v'], r.v[0], r.v[1], r.f, r.ar);
        gl.uniform4f(u[pre + 'c'], v.cx, v.cy, v.k, 0); gl.uniform3f(u[pre + 'm'], ...v.m);
      };
      post('a', r, a); if (b) post('b', s, b); else post('b', r, a);
      gl.uniform1f(u.ser, this.el.dataset.progulka === 'dom1' ? .85 : 0); gl.uniform1i(u.tip, tip); gl.uniform1f(u.q, q);
      [[0, this.tx[r.n]], [1, s && this.tx[s.n]], [2, this.tx.srub]].forEach(([n, x]) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x || this.pusto); });
      if (this.tx[r.n] || i) { gl.drawArrays(gl.TRIANGLES, 0, 3); if (!this.pokaz) { this.pokaz = true; this.el.classList.add('gotova'); } }
      this.oblik(i, st, q, a, r);
      this.krutit();
    }
    // небо, заголовок, подпись и окошки-комнаты
    oblik(i, st, q, a, r) {
      const hod = i ? 1 : zazh(st * .4 + q * 1.6);
      if (this.nebo && hod !== this.hod) {
        this.hod = hod; const e = pl(hod);
        this.nebo.style.transform = `scale(${1.04 + e * .12})`; this.nebo.style.visibility = this.zag.style.visibility = i ? 'hidden' : '';
        this.zag.style.transform = `translateY(${(e * 14).toFixed(2)}vh) scale(${1 + e * .1})`; this.zag.style.opacity = 1 - zazh(q * 3 - .4);
        if (this.niz) { const o = 1 - zazh(st * 1.5 + q * 4); this.niz.style.opacity = o; this.niz.style.transform = `translateY(${(1 - o) * 30}px)`; this.niz.style.visibility = o < .02 ? 'hidden' : ''; }
      }
      const tek = q > .55 && this.k[i + 1] ? i + 1 : i; if (tek === this.tek) return; this.tek = tek;
      const x = this.k[tek]; this.el.classList.toggle('vnutri', !!x.t); this.k.forEach((y, j) => { y.kn?.classList.toggle('svetit', j <= tek); y.kn?.setAttribute('aria-current', String(j === tek)); });
      if (!x.t) return; clearTimeout(this.tp); this.pod.classList.add('smena'); this.tp = setTimeout(() => { this.h.textContent = x.t; this.p.textContent = x.s; this.pod.classList.remove('smena'); }, 230);
    }
  }
  document.querySelectorAll('[data-progulka]').forEach(el => { el.progulka = new Progulka(el); });
})();
