/* Av. Sibel Erol, tasarım önizlemesi. Line-drawing system, staged entrance, scroll-driven mediation line. No libraries. */
(() => {
  const d = document, root = d.documentElement;
  window.siteHazir = 1; /* head fallback removes .js if this file never runs */
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fareVar = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const mq = matchMedia('(max-width: 820px)');
  const sinir = (v, a, b) => Math.max(a, Math.min(b, v));

  /* 1. Every drawable stroke gets pathLength=1 so CSS can draw it with one keyframe. */
  d.querySelectorAll('.giris svg').forEach(svg => {
    let i = 0;
    svg.querySelectorAll('.yapi:not(.kesik), .isaret, .taraf, .c').forEach(el => {
      el.setAttribute('pathLength', '1'); el.classList.add('ciz');
      el.style.setProperty('--i', i % 14); el.style.setProperty('--d', (i * 0.09).toFixed(2) + 's'); i++;
    });
  });
  d.querySelectorAll('[data-ciz]').forEach(svg => {
    svg.querySelectorAll('path, circle:not(.dolu):not(.bulusma):not(.uc), line').forEach((el, i) => {
      if (el.classList.contains('kesik')) return;
      el.setAttribute('pathLength', '1'); el.classList.add('ciz');
      el.style.setProperty('--d', (i * 0.12).toFixed(2) + 's');
    });
  });

  /* 2. Staged entrance once fonts are ready (max 600 ms wait). */
  Promise.race([d.fonts ? d.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 600))]).then(() => requestAnimationFrame(() => root.classList.add('hazir')));

  /* 3. Home hero: phone crop around the §; the drawing's horizontal line lies on the photo's horizon (3b). */
  const art = d.querySelector('.ana .giris-cizim');
  const tum = art && art.querySelector('.k-tum');
  // Sky/sea waterline of img/ufuk-*.webp as a fraction of the image height, measured per file (EK 4, 04.12).
  const ufukOran = img => (/ufuk-1000\./.test(img.currentSrc || img.src) ? 448.3 : 450.4) / 960;
  const telefonKutu = [...d.querySelectorAll('[data-telefon]')];
  telefonKutu.forEach(s => { s.dataset.masaustu = s.getAttribute('viewBox'); s.dataset.oran = s.getAttribute('preserveAspectRatio'); });
  const kadraj = () => {
    telefonKutu.forEach(s => {
      s.setAttribute('viewBox', mq.matches ? s.dataset.telefon : s.dataset.masaustu);
      s.setAttribute('preserveAspectRatio', mq.matches ? 'xMidYMin meet' : s.dataset.oran);
    });
    if (!art) return;
    art.setAttribute('viewBox', mq.matches ? '700 140 720 620' : '0 0 1440 900');
    art.setAttribute('preserveAspectRatio', mq.matches ? 'xMidYMid meet' : 'xMidYMid slice');
  };
  /* 3b. The night-sea photo sits under the drawing, anchored at the § centre of the untranslated drawing;
     then the drawing moves so its horizontal line lies on the photo's horizon (owner 04.12). */
  const svgNokta = (svg, x, y) => {   // viewport position of an svg user point, ignoring inner group transforms
    const vb = svg.viewBox.baseVal, g = svg.getBoundingClientRect();
    const s = (/slice/.test(svg.getAttribute('preserveAspectRatio')) ? Math.max : Math.min)(g.width / vb.width, g.height / vb.height);
    let px = (g.width - vb.width * s) / 2 - vb.x * s + x * s;
    if (/^matrix\(-1/.test(getComputedStyle(svg).transform)) px = g.width - px;   // rtl mirror
    return { x: g.left + px, y: g.top + (g.height - vb.height * s) / 2 - vb.y * s + y * s, s };
  };
  const deniz = d.querySelector('.giris-deniz');
  const denizKonum = () => {
    if (!deniz || !art) return;
    const m = svgNokta(art, 1060, 450), g = deniz.parentElement.getBoundingClientRect(), img = deniz.querySelector('img');
    deniz.style.setProperty('--ux', (m.x - g.left).toFixed(1) + 'px');
    deniz.style.setProperty('--uy', (m.y - g.top).toFixed(1) + 'px');
    const ufukY = g.top + parseFloat(getComputedStyle(img).top) + ufukOran(img) * img.offsetHeight;
    tum.setAttribute('transform', `translate(0 ${((ufukY - m.y) / m.s).toFixed(2)})`);
  };
  /* 3c. Horizon band and contact header: the brass line lies on the same photo's horizon (object-fit: cover). */
  const hatlar = [...d.querySelectorAll('.ufuk-hat')].map(h => ({ h, img: h.parentElement.querySelector('img') })).filter(o => o.img);
  const hatKonum = o => {   // r includes the band's scroll parallax (--py), so the line follows the photo
    const k = o.h.parentElement.getBoundingClientRect(), r = o.img.getBoundingClientRect(), cs = getComputedStyle(o.img);
    const top = r.top - k.top;
    const sc = Math.max(r.width / 1920, r.height / 960), hd = 960 * sc, p = parseFloat(cs.objectPosition.split(' ')[1]) / 100;
    o.h.style.top = (top + (r.height - hd) * p + ufukOran(o.img) * hd - .5).toFixed(1) + 'px';
  };

  /* 4. Pointer parallax on header drawings (max 10 px) + brass light following the pointer. */
  const giris = d.querySelector('.giris');
  if (giris && !azHareket && fareVar) {
    const katman = [...giris.querySelectorAll('[data-derin]')];
    giris.addEventListener('pointermove', e => {
      const r = giris.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      katman.forEach(g => { const k = +g.dataset.derin; g.style.transform = `translate(${(-x * k).toFixed(2)}px, ${(-y * k).toFixed(2)}px)`; });
      giris.style.setProperty('--mx', (x + .5) * 100 + '%'); giris.style.setProperty('--my', (y + .5) * 100 + '%');
    });
    giris.addEventListener('pointerleave', () => katman.forEach(g => (g.style.transform = '')));
  }
  /* Sticky header area: if it is taller than the screen, stick it by its bottom edge. */
  const girisTop = () => giris && giris.style.setProperty('--giris-top', Math.min(0, innerHeight - giris.offsetHeight) + 'px');

  /* 5. Chrome: header, progress hairline, side rail. */
  const ust = d.getElementById('ust'), cubuk = d.querySelector('.ilerleme'), ray = d.querySelector('.ray');
  const rayNo = ray && ray.querySelector('.ray-no'), rayAd = ray && ray.querySelector('.ray-ad'), rayCiz = ray && ray.querySelector('.ray-cizgi');
  const bolumler = [...d.querySelectorAll('[data-bolum]')];
  let aktif = null, sonY = scrollY;
  const bolumSec = () => {
    if (!ray || !bolumler.length) return;
    const orta = innerHeight * .45; let s = bolumler[0];
    for (const b of bolumler) if (b.getBoundingClientRect().top <= orta) s = b;
    if (s !== aktif) { aktif = s; rayNo.textContent = s.dataset.bolum; rayAd.textContent = s.dataset.ad; }
    const r = s.getBoundingClientRect();
    rayCiz.style.setProperty('--p', sinir((orta - r.top) / r.height, 0, 1).toFixed(3));
  };

  /* 6. Mediation: two lines approach through four stations and become one brass line. Scroll-scrubbed, ratcheted. */
  const yollar = [...d.querySelectorAll('[data-yol]')].map(yol => {
    const ysvg = yol.querySelector('.yol-cizim'), adimlar = [...yol.querySelectorAll('.yol-adim li')];
    const o = { yol, ysvg, adimlar, Y: null, p: azHareket ? 1 : 0 };
    const el = (t, a) => { const n = d.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); ysvg.appendChild(n); return n; };
    o.kur = () => {
      ysvg.textContent = '';
      const r = ysvg.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height);
      if (!W || !H) return;
      ysvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const dikey = mq.matches, L = dikey ? H : W, G = dikey ? W : H, orta = G / 2;
      const yay = dikey ? [.42, .3, .14, 0] : [.44, .3, .14, 0];
      const duraklar = adimlar.map(li => { const b = li.getBoundingClientRect(); return dikey ? b.top - r.top + 12 : b.left - r.left; });
      const P = (a, g) => dikey ? `${g.toFixed(1)} ${a.toFixed(1)}` : `${a.toFixed(1)} ${g.toFixed(1)}`;
      const yolu = isaret => {
        let a0 = 0, g0 = orta + isaret * G * .48, s = `M${P(a0, g0)}`;
        duraklar.forEach((a, i) => { const g = orta + isaret * G * yay[i], m = (a - a0) * .55; s += ` C${P(a0 + m, g0)} ${P(a - m, g)} ${P(a, g)}`; a0 = a; g0 = g; });
        return s;
      };
      const durakEl = duraklar.map(a => el('path', { class: 'durak', d: dikey ? `M0 ${a}H${W}` : `M${a} 0V${H}` }));
      el('path', { class: 'hat golge', d: yolu(-1) }); el('path', { class: 'hat golge', d: yolu(1) });
      const A = el('path', { class: 'hat', d: yolu(-1) }), B = el('path', { class: 'hat', d: yolu(1) });
      const son = duraklar[3];
      const O = el('path', { class: 'ortak', d: `M${P(son, orta)} L${P(L - 2, orta)}` });
      const hA = el('circle', { class: 'bas', r: 3.5 }), hB = el('circle', { class: 'bas', r: 3.5 });
      const cx = dikey ? orta : son, cy = dikey ? son : orta;
      const halka = el('circle', { class: 'bir-halka', r: 12, cx, cy }), sabit = el('circle', { class: 'bir-sabit', r: 15, cx, cy }), bir = el('circle', { class: 'bir', r: 6, cx, cy });
      const tablo = p => { const n = p.getTotalLength(), t = []; for (let i = 0; i <= 160; i++) { const q = p.getPointAtLength(n * i / 160); t.push([n * i / 160, dikey ? q.y : q.x]); } return { n, t }; };
      o.Y = { L, son, duraklar, durakEl, A, B, O, hA, hB, bir, halka, sabit, tA: tablo(A), tB: tablo(B), nO: O.getTotalLength() };
      [A, B].forEach(p => { const n = p.getTotalLength(); p.style.strokeDasharray = `${n} ${n}`; });
      O.style.strokeDasharray = `${o.Y.nO} ${o.Y.nO}`;
      o.ciz();
    };
    const uzunluk = (tb, a) => { const t = tb.t; if (a <= t[0][1]) return 0; for (let i = 1; i < t.length; i++) if (t[i][1] >= a) { const f = (a - t[i - 1][1]) / ((t[i][1] - t[i - 1][1]) || 1); return t[i - 1][0] + f * (t[i][0] - t[i - 1][0]); } return tb.n; };
    o.ciz = () => {
      const Y = o.Y; if (!Y) return;
      const a = o.p * Y.L;
      const c = (path, tb, bas) => { const n = uzunluk(tb, Math.min(a, Y.son)); path.style.strokeDashoffset = (tb.n - n).toFixed(2); const q = path.getPointAtLength(n); bas.setAttribute('cx', q.x.toFixed(1)); bas.setAttribute('cy', q.y.toFixed(1)); bas.style.opacity = n > 1 && a < Y.son ? 1 : 0; };
      c(Y.A, Y.tA, Y.hA); c(Y.B, Y.tB, Y.hB);
      Y.O.style.strokeDashoffset = (Y.nO * (1 - sinir((a - Y.son) / (Y.L - Y.son), 0, 1))).toFixed(2);
      const birlesti = a >= Y.son;
      [Y.bir, Y.sabit, Y.halka].forEach(n => n.classList.toggle('var', birlesti));
      Y.duraklar.forEach((x, i) => { const ok = a >= x - 2; adimlar[i].classList.toggle('ulasti', ok); Y.durakEl[i].classList.toggle('ulasti', ok); });
    };
    o.guncelle = () => {
      const r = yol.getBoundingClientRect(), vh = innerHeight;
      const p = sinir((vh * .85 - r.top) / (r.height + vh * .15), 0, 1);
      if (p > o.p) { o.p = p; o.ciz(); }
    };
    return o;
  });

  /* 7. Statement words light up with scroll (ratcheted so the read state stays). */
  const kelimeler = [...d.querySelectorAll('[data-kelime]')].map(el => {
    const parca = (n, kap) => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const f = d.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) f.appendChild(d.createTextNode(w)); else { const s = d.createElement('span'); s.className = 'k'; s.textContent = w; f.appendChild(s); } });
        c.replaceWith(f);
      } else if (c.nodeType === 1 && !c.classList.contains('yer')) parca(c);
      else if (c.nodeType === 1) c.classList.add('k');
    });
    parca(el);
    return { el, k: [...el.querySelectorAll('.k')], p: azHareket ? 1 : 0 };
  });
  const kelimeGuncelle = () => kelimeler.forEach(o => {
    const r = o.el.getBoundingClientRect(), vh = innerHeight;
    const p = sinir((vh * .82 - r.top) / (r.height + vh * .2), 0, 1);
    if (p <= o.p) return; o.p = p;
    const n = Math.ceil(o.k.length * Math.min(1, p * 1.25));
    o.k.forEach((s, i) => s.classList.toggle('yandi', i < n));
  });
  kelimeler.forEach(o => { if (o.p === 1) o.k.forEach(s => s.classList.add('yandi')); });

  /* 8. Practice rows: a shaped preview follows the cursor with lerp (desktop pointer only). */
  const takip = d.querySelector('.takip');
  if (takip && fareVar && !azHareket) {
    const resim = [...takip.querySelectorAll('img')];
    // The preview grows out of the row's own thumbnail (right column) and leans toward the cursor vertically,
    // so it never covers the title or the description being read.
    let hx = 0, hy = 0, x = 0, y = 0, calis = false, acik = false, satir = null, cy = 0;
    const dongu = () => {
      x += (hx - x) * .16; y += (hy - y) * .16;
      takip.style.setProperty('--tx', x.toFixed(1) + 'px'); takip.style.setProperty('--ty', y.toFixed(1) + 'px');
      if (acik || Math.abs(hy - y) > .5) requestAnimationFrame(dongu); else calis = false;
    };
    const hedef = () => {
      if (!satir) return;
      const r = satir.getBoundingClientRect(), w = takip.offsetWidth, h = takip.offsetHeight, m = r.top + r.height / 2;
      hx = r.right - w; hy = m - h / 2 + sinir(cy - m, -r.height, r.height) * .35;
    };
    d.querySelectorAll('[data-onizle]').forEach(row => {
      row.addEventListener('pointerenter', e => {
        resim.forEach(im => im.classList.toggle('secili', im.dataset.ad === row.dataset.onizle));
        satir = row; cy = e.clientY; hedef();
        if (!acik) { x = hx; y = hy; }
        acik = true; takip.classList.add('acik'); root.classList.add('onizle-acik');
        takip.style.scale = '1';
        if (!calis) { calis = true; requestAnimationFrame(dongu); }
      });
      row.addEventListener('pointermove', e => { cy = e.clientY; hedef(); });
      row.addEventListener('pointerleave', () => { acik = false; satir = null; takip.classList.remove('acik'); takip.style.scale = '.6'; });
    });
    addEventListener('scroll', () => { if (acik) hedef(); }, { passive: true });
  }

  /* 9. Accordion (+) on the practice page. */
  d.querySelectorAll('.ak-dugme').forEach(b => {
    const ak = b.closest('.ak');
    b.addEventListener('click', () => { const v = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', v); ak.classList.toggle('acik', v); });
  });
  if (location.hash) { const h = d.getElementById(location.hash.slice(1)); if (h && h.classList.contains('ak')) { h.classList.add('acik'); h.querySelector('.ak-dugme').setAttribute('aria-expanded', 'true'); } }

  /* 10. Reveal on enter (also drawings, horizon band, footer wordmark). */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('var'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .01 });
  d.querySelectorAll('.gor, [data-ciz], .ufuk-bant, .dev-ad, .yollar').forEach(n => {
    if (n.classList.contains('gor')) {
      const kardes = [...n.parentElement.children].filter(c => c.classList.contains('gor'));
      const sira = kardes.indexOf(n); if (sira > 0) n.style.setProperty('--gd', Math.min(sira * .08, .4) + 's');
    }
    if (azHareket) n.classList.add('var'); else io.observe(n);
  });

  /* 11. Article table of contents follows the heading in view. */
  const toc = [...d.querySelectorAll('.icindekiler a')];
  if (toc.length) {
    const hs = toc.map(a => d.getElementById(a.getAttribute('href').slice(1)));
    const tocSec = () => { let s = 0; hs.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * .35) s = i; }); toc.forEach((a, i) => a.classList.toggle('aktif', i === s)); };
    addEventListener('scroll', tocSec, { passive: true }); tocSec();
  }

  /* 12. Scroll loop. */
  const bant = d.querySelector('.ufuk-bant img');
  const acikZemin = [...d.querySelectorAll('.kagit, .devam')];
  let bekliyor = false;
  const sabitEl = d.querySelector('.sabit-eylem'), sosyalEl = d.querySelector('.sosyal');
  const kaydir = () => {
    bekliyor = false;
    const y = scrollY, H = root.scrollHeight - innerHeight;
    cubuk.style.setProperty('--p', H > 0 ? (y / H).toFixed(4) : 0);
    ust.classList.toggle('dolu', y > 80);
    ust.classList.toggle('acik', acikZemin.some(s => { const r = s.getBoundingClientRect(); return r.top <= 38 && r.bottom > 38; }));
    ust.classList.toggle('gizli', y > sonY && y > 400 && !d.body.classList.contains('menu-acik'));
    sonY = y;
    if (sabitEl) { const r = sosyalEl && sosyalEl.getBoundingClientRect();
      sabitEl.classList.toggle('gizle', y < innerHeight * .6 || d.body.classList.contains('menu-acik') || !!(r && r.top < innerHeight && r.bottom > 0)); }
    if (giris) giris.style.setProperty('--karar', Math.min(.7, sinir(y / giris.offsetHeight, 0, 1) * .7).toFixed(3));
    if (bant && !azHareket) { const r = bant.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) bant.style.setProperty('--py', (-(1 - (r.top + r.height) / (innerHeight + r.height)) * r.height * .12).toFixed(1) + 'px'); hatlar.forEach(o => o.img === bant && hatKonum(o)); }
    bolumSec(); yollar.forEach(o => o.guncelle()); kelimeGuncelle();
  };
  addEventListener('scroll', () => { if (!bekliyor) { bekliyor = true; requestAnimationFrame(kaydir); } }, { passive: true });
  const hazirla = () => { kadraj(); girisTop(); denizKonum(); hatlar.forEach(o => hatKonum(o)); yollar.forEach(o => o.kur()); kaydir(); };
  kadraj();
  (d.fonts ? d.fonts.ready : Promise.resolve()).then(hazirla);
  [deniz && deniz.querySelector('img'), ...hatlar.map(o => o.img)].forEach(im => im && im.addEventListener('load', () => { denizKonum(); hatlar.forEach(o => hatKonum(o)); }));   // srcset file decides the horizon row
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(hazirla, 150); });

  /* 13. Phone drawer. */
  const dugme = d.querySelector('.menu-dugme'), cek = d.getElementById('cekmece');
  const ac = v => {
    dugme.setAttribute('aria-expanded', v); dugme.querySelector('span').textContent = v ? (dugme.dataset.kapat || 'Kapat') : (dugme.dataset.ac || 'Menü');
    d.body.classList.toggle('menu-acik', v); cek.classList.toggle('acik', v); cek.setAttribute('aria-hidden', !v);
    if (v) cek.querySelector('a').focus({ preventScroll: true });
  };
  dugme.addEventListener('click', () => ac(dugme.getAttribute('aria-expanded') !== 'true'));
  cek.addEventListener('click', e => { if (e.target.closest('a')) ac(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && dugme.getAttribute('aria-expanded') === 'true') { ac(false); dugme.focus(); } });
})();

/* r2-0312 on the old design (EK 1): client-side guide search. Static index js/arama-<dil>.js, no request to another site,
   no animation. Results use the old .yazi-dizin rows. Same folding as olustur.py katla(). */
(function () {
  'use strict';
  var d = document, form = d.getElementById('ara');
  if (!form) return;
  var girdi = form.querySelector('input'), durum = form.querySelector('.ara-durum'), sonuc = form.querySelector('.ara-sonuc');
  var ana = d.querySelector('main'), kok = form.getAttribute('data-dizin').replace(/js\/arama-[a-z]+\.js$/, '');
  var trEk = durum.getAttribute('data-tr') || '', dil = d.documentElement.lang;
  form.hidden = false;

  var HARF = { 'ı': 'i', 'ş': 's', 'ğ': 'g', 'ç': 'c', 'ö': 'o', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
  function katla(s) {
    s = String(s).normalize('NFC').replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
    s = s.replace(/[ışğçöüâîû]/g, function (c) { return HARF[c]; });
    s = s.normalize('NFD').replace(/\p{Mn}/gu, '');
    return s.replace(/[^\p{L}\p{N}_]+/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function kacir(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var yukleniyor = null;
  function dizinYukle() {
    if (window.ARAMA) return Promise.resolve(window.ARAMA);
    if (yukleniyor) return yukleniyor;
    yukleniyor = new Promise(function (ok, hata) {
      var s = d.createElement('script'); s.src = form.getAttribute('data-dizin'); s.async = true;
      s.onload = function () { ok(window.ARAMA || []); }; s.onerror = function () { yukleniyor = null; hata(); };
      d.head.appendChild(s);
    });
    return yukleniyor;
  }

  function ara(q) {
    var kelimeler = katla(q).split(' ').filter(Boolean);
    if (!kelimeler.length) { sonuc.innerHTML = ''; durum.textContent = ''; ana.classList.remove('aramada'); return; }
    dizinYukle().then(function (dz) {
      var bulunan = [];
      dz.forEach(function (y) {
        var puan = 0;
        for (var i = 0; i < kelimeler.length; i++) {
          var k = kelimeler[i];
          if (y.k.indexOf(k) > -1) puan += 3; else if (y.m.indexOf(k) > -1) puan += 1; else return;
        }
        bulunan.push({ y: y, p: puan });
      });
      bulunan.sort(function (a, b) { return b.p - a.p; });
      ana.classList.add('aramada');
      durum.textContent = bulunan.length ? durum.getAttribute('data-bulundu').replace('{n}', bulunan.length) : durum.getAttribute('data-yok');
      sonuc.innerHTML = bulunan.map(function (b, i) {
        var no = (i + 1 < 10 ? '0' : '') + (i + 1);
        return '<li><a href="' + kok + b.y.u + '"' + (dil === 'tr' ? '' : ' hreflang="tr"') + '><span class="yd-no">' + no + '</span>' +
          '<span class="yd-ust"><b>' + kacir(b.y.a) + '</b>' + (trEk ? '<span>' + kacir(trEk) + '</span>' : '') + '</span>' +
          '<h3 class="yd-baslik"><span>' + kacir(b.y.b) + '</span></h3>' + (b.y.o ? '<p>' + kacir(b.y.o) + '</p>' : '') +
          '<i class="yd-ok" aria-hidden="true"></i></a></li>';
      }).join('');
    }, function () { durum.textContent = ''; });
  }

  var zaman;
  girdi.addEventListener('input', function () { clearTimeout(zaman); zaman = setTimeout(function () { ara(girdi.value); }, 120); });
  girdi.addEventListener('focus', function () { dizinYukle().catch(function () {}); }, { once: true });
  form.addEventListener('submit', function (e) { e.preventDefault(); ara(girdi.value); });
  var ilk = new URLSearchParams(location.search).get('q');
  if (ilk) { girdi.value = ilk; ara(ilk); }
  if (location.hash === '#ara') setTimeout(function () { girdi.focus({ preventScroll: true }); form.scrollIntoView({ block: 'center' }); }, 0);
})();
