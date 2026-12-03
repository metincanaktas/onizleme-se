/* Site behaviour (r2-0312): phone menu, language list, fixed contact pair on phones, client-side article search.
   No animation, no tracking, no request to another site. Everything works without this file except search. */
(function () {
  'use strict';
  var d = document;

  /* ---- phone menu ---- */
  var dugme = d.querySelector('.menu-dugme'), cek = d.getElementById('cekmece');
  function menuKapat(odak) {
    if (!dugme || cek.hidden) return;
    cek.hidden = true; dugme.setAttribute('aria-expanded', 'false');
    dugme.querySelector('span').textContent = dugme.getAttribute('data-ac');
    if (odak) dugme.focus();
  }
  if (dugme && cek) {
    dugme.addEventListener('click', function () {
      if (cek.hidden) {
        cek.hidden = false; dugme.setAttribute('aria-expanded', 'true');
        dugme.querySelector('span').textContent = dugme.getAttribute('data-kapat');
        var ilk = cek.querySelector('a'); if (ilk) ilk.focus();
      } else menuKapat(false);
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { menuKapat(true); dilKapat(); } });
    window.addEventListener('resize', function () { if (window.innerWidth > 1060) menuKapat(false); });
  }

  /* ---- language list: close on outside tap ---- */
  var dil = d.querySelector('.dil');
  function dilKapat() { if (dil) dil.removeAttribute('open'); }
  d.addEventListener('click', function (e) { if (dil && dil.open && !dil.contains(e.target)) dilKapat(); });

  /* ---- fixed phone + WhatsApp pair: phones only, after the first screen, never over the contact buttons ---- */
  var sabit = d.querySelector('.sabit');
  if (sabit) {
    var dugmeler = d.querySelector('main .dugmeler');
    var guncelle = function () {
      var goster = window.scrollY > window.innerHeight * 0.6;
      if (goster && dugmeler) {
        var r = dugmeler.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) goster = false;
      }
      sabit.hidden = !goster;
    };
    window.addEventListener('scroll', guncelle, { passive: true }); window.addEventListener('resize', guncelle); guncelle();
  }

  /* ---- article contents list: open beside the text on wide screens, closed above it on phones ---- */
  var toc = d.querySelector('.icindekiler');
  if (toc && window.innerWidth <= 1060) toc.removeAttribute('open');

  /* ---- search ---- */
  var form = d.getElementById('ara');
  if (!form) return;
  var girdi = form.querySelector('input'), durum = form.querySelector('.ara-durum'), sonuc = form.querySelector('.ara-sonuc');
  var rehber = form.closest('.rehber'), kok = form.getAttribute('data-dizin').replace(/js\/arama-[a-z]+\.js$/, '');
  form.hidden = false;

  /* Same folding as olustur.py katla(): Turkish lower case, ı ş ğ ç ö ü â î û folded, marks dropped, punctuation to spaces. */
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
    if (!kelimeler.length) { sonuc.innerHTML = ''; durum.textContent = ''; if (rehber) rehber.classList.remove('aramada'); return; }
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
      if (rehber) rehber.classList.add('aramada');
      durum.textContent = bulunan.length ? durum.getAttribute('data-bulundu').replace('{n}', bulunan.length) : durum.getAttribute('data-yok');
      sonuc.innerHTML = bulunan.map(function (b) {
        return '<li><a href="' + kok + b.y.u + '"><span class="yl-ust"><b>' + kacir(b.y.a) + '</b></span><h3>' + kacir(b.y.b) + '</h3>' +
          (b.y.o ? '<p>' + kacir(b.y.o) + '</p>' : '') + '</a></li>';
      }).join('');
    }, function () { durum.textContent = ''; });
  }

  var zaman;
  girdi.addEventListener('input', function () { clearTimeout(zaman); zaman = setTimeout(function () { ara(girdi.value); }, 120); });
  girdi.addEventListener('focus', function () { dizinYukle().catch(function () {}); }, { once: true });
  form.addEventListener('submit', function (e) { e.preventDefault(); ara(girdi.value); });
  var ilk = new URLSearchParams(location.search).get('q');
  if (ilk) { girdi.value = ilk; ara(ilk); }
  if (location.hash === '#ara') setTimeout(function () { girdi.focus(); }, 0);
})();
