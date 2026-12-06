/* =====================================================================
   ui.js — paylaşılan UI yardımcıları: ikon seti, nav, toast,
   scroll-reveal, küçük yardımcılar. window.UI
   ===================================================================== */
(function () {
  'use strict';

  /* ----------  İkon kütüphanesi (inline SVG, 24x24, stroke)  ---------- */
  var P = 'stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  var ICONS = {
    scissors: '<circle cx="6" cy="6" r="3" ' + P + '/><circle cx="6" cy="18" r="3" ' + P + '/><line x1="20" y1="4" x2="8.12" y2="15.88" ' + P + '/><line x1="14.47" y1="14.48" x2="20" y2="20" ' + P + '/><line x1="8.12" y1="8.12" x2="12" y2="12" ' + P + '/>',
    razor: '<path d="M4 4l6 6M9 9l-4 4a3 3 0 1 0 4 4l9-9a4 4 0 0 0-5-5z" ' + P + '/>',
    combo: '<circle cx="6" cy="6" r="2.4" ' + P + '/><path d="M8 8l11 11M19 5L8 16" ' + P + '/><circle cx="6" cy="18" r="2.4" ' + P + '/>',
    kid: '<circle cx="12" cy="8" r="4" ' + P + '/><path d="M5 21a7 7 0 0 1 14 0" ' + P + '/><path d="M9 8h.01M15 8h.01" ' + P + '/>',
    color: '<path d="M12 3l7 7-7 7-7-7z" ' + P + '/><path d="M12 17v4" ' + P + '/><circle cx="12" cy="21" r="1" fill="currentColor"/>',
    wash: '<path d="M4 11h16M6 11V7a6 6 0 0 1 12 0v4M8 11v6a4 4 0 0 0 8 0v-6" ' + P + '/>',
    face: '<circle cx="12" cy="12" r="9" ' + P + '/><path d="M9 10h.01M15 10h.01M9 15c1 1 5 1 6 0" ' + P + '/>',
    brow: '<path d="M3 14c3-3 6-3 9 0M3 9c4-4 8-4 12 0" ' + P + '/><circle cx="18" cy="14" r="1.2" fill="currentColor"/>',
    clock: '<circle cx="12" cy="12" r="9" ' + P + '/><path d="M12 7v5l3 2" ' + P + '/>',
    user: '<circle cx="12" cy="8" r="4" ' + P + '/><path d="M4 21a8 8 0 0 1 16 0" ' + P + '/>',
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" ' + P + '/><circle cx="12" cy="10" r="2.5" ' + P + '/>',
    phone: '<path d="M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" ' + P + '/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2" ' + P + '/><path d="M4 7l8 6 8-6" ' + P + '/>',
    check: '<path d="M5 13l4 4L19 7" ' + P + '/>',
    x: '<path d="M6 6l12 12M18 6L6 18" ' + P + '/>',
    arrowR: '<path d="M5 12h14M13 6l6 6-6 6" ' + P + '/>',
    arrowL: '<path d="M19 12H5M11 18l-6-6 6-6" ' + P + '/>',
    plus: '<path d="M12 5v14M5 12h14" ' + P + '/>',
    edit: '<path d="M4 20h4L18 10l-4-4L4 16z" ' + P + '/><path d="M13 7l4 4" ' + P + '/>',
    trash: '<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" ' + P + '/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2" ' + P + '/><path d="M3 9h18M8 3v4M16 3v4" ' + P + '/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2" ' + P + '/><path d="M8 11V8a4 4 0 0 1 8 0v3" ' + P + '/>',
    star: '<path d="M12 3l2.7 5.5 6 .9-4.4 4.2 1 6L12 17.8 6.7 19.6l1-6L3.3 9.4l6-.9z" ' + P + '/>',
    scissorsSm: '<circle cx="6" cy="6" r="3" ' + P + '/><circle cx="6" cy="18" r="3" ' + P + '/><line x1="20" y1="4" x2="8.12" y2="15.88" ' + P + '/><line x1="14.47" y1="14.48" x2="20" y2="20" ' + P + '/>',
    wa: '<path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.8 4.9-1.3A10 10 0 1 0 12 2z" fill="currentColor" stroke="none"/><path d="M8.5 7.5c-.3 0-.6.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3 2 3.2 5 4.4c2.5 1 3 .8 3.6.8.6-.1 1.8-.8 2.1-1.5.3-.7.3-1.3.2-1.5-.1-.1-.3-.2-.7-.4l-2-1c-.3-.1-.5-.2-.7.1l-.7 1c-.2.2-.3.2-.6.1s-1.3-.5-2.4-1.5c-.9-.8-1.5-1.8-1.7-2.1-.1-.3 0-.4.1-.6l.5-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.5-.4-.5-.6-.5z" fill="#1f8a5b"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5" ' + P + '/><circle cx="12" cy="12" r="4" ' + P + '/><circle cx="17" cy="7" r="1" fill="currentColor"/>',
    logout: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 17l-5-5 5-5M5 12h12" ' + P + '/>',
    sparkle: '<path d="M12 3v6M12 15v6M3 12h6M15 12h6" ' + P + '/>'
  };

  function icon(name, size) {
    var s = size || 24;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* ----------  Toast bildirimleri  ---------- */
  function toastHost() {
    var h = document.querySelector('.toast-host');
    if (!h) { h = document.createElement('div'); h.className = 'toast-host'; h.setAttribute('role', 'status'); h.setAttribute('aria-live', 'polite'); document.body.appendChild(h); }
    return h;
  }
  function toast(msg, type, title) {
    var el = document.createElement('div');
    el.className = 'toast' + (type ? ' toast--' + type : '');
    el.innerHTML = (title ? '<div><b>' + esc(title) + '</b><br>' : '<div>') + esc(msg) + '</div>';
    toastHost().appendChild(el);
    setTimeout(function () {
      el.classList.add('is-out');
      el.addEventListener('animationend', function () { el.remove(); });
    }, 3800);
  }

  // Demo kilidi uyarısı: kilit açıksa true döner (çağıran işlemi durdurmalı)
  function demoBlocked(msg) {
    if (!window.Store || !window.Store.DEMO_LOCK) return false;
    toast(msg || window.Store.MSG_CHANGE, 'error', 'Demo sürümü');
    return true;
  }

  /* ----------  Navigasyon (sticky + mobil menü + aktif link)  ---------- */
  function mountNav(active) {
    var s = window.Store.getSettings();
    var links = [
      { href: 'index.html#hizmetler', label: 'Hizmetler', key: 'hizmetler' },
      { href: 'index.html#galeri',    label: 'Galeri',    key: 'galeri' },
      { href: 'index.html#konum',     label: 'Konum',     key: 'konum' },
      { href: 'hesabim.html',         label: 'Randevularım', key: 'hesabim' }
    ];
    // Demo modunda Yönetim linki herkese görünür (satış görüşmesinde paneli göstermek için).
    // Gerçek müşteri modunda yalnızca panelin kendi sayfasında görünür.
    var demo = window.Store.isDemoMode();
    if (demo || active === 'admin') links.push({ href: 'admin.html', label: 'Yönetim', key: 'admin' });
    var linkHtml = links.map(function (l) {
      return '<a href="' + l.href + '"' + (l.key === active ? ' aria-current="page"' : '') + '>' + l.label + '</a>';
    }).join('');

    var nav = document.createElement('header');
    nav.className = 'nav';
    nav.innerHTML =
      '<div class="wrap nav__inner">' +
        '<a class="brand" href="index.html" aria-label="' + esc(s.salonName) + ' ana sayfa">' +
          '<span class="brand__mark"><span>M</span></span>' +
          '<span class="brand__name">' + esc(s.salonName) + ' <b>·</b><small>' + esc(s.tagline) + '</small></span>' +
        '</a>' +
        '<nav class="nav__links" id="navLinks">' + linkHtml + '</nav>' +
        '<div class="nav__cta">' +
          '<a class="btn btn--ghost btn--sm" href="hesabim.html">Randevularım</a>' +
          '<a class="btn btn--sm" href="randevu.html">Randevu Al</a>' +
          '<button class="nav__burger" id="navBurger" aria-label="Menü"><span></span></button>' +
        '</div>' +
      '</div>';
    document.body.prepend(nav);

    var burger = nav.querySelector('#navBurger');
    var menu = nav.querySelector('#navLinks');
    burger.addEventListener('click', function () { menu.classList.toggle('is-open'); });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { menu.classList.remove('is-open'); });
    });
  }

  /* ----------  Sticky WhatsApp butonu  ---------- */
  function mountWhatsApp(prefill) {
    var s = window.Store.getSettings();
    var text = encodeURIComponent(prefill || ('Merhaba ' + s.salonName + ', randevu hakkında bilgi almak istiyorum.'));
    var a = document.createElement('a');
    a.className = 'wa';
    a.href = 'https://wa.me/' + s.whatsapp + '?text=' + text;
    a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label', 'WhatsApp ile yaz');
    a.innerHTML = icon('wa', 24) + '<span>WhatsApp</span>';
    document.body.appendChild(a);
  }

  /* ----------  Footer  ---------- */
  function mountFooter() {
    var s = window.Store.getSettings();
    var f = document.createElement('footer');
    f.className = 'footer';
    f.innerHTML =
      '<div class="pole"></div>' +
      '<div class="wrap">' +
        '<div class="footer__grid">' +
          '<div>' +
            '<a class="brand" href="index.html"><span class="brand__mark"><span>M</span></span>' +
            '<span class="brand__name">' + esc(s.salonName) + '<small>' + esc(s.tagline) + '</small></span></a>' +
            '<p style="color:var(--muted);margin-top:1rem;max-width:34ch;">Kusursuz kesim, sıcak hizmet. Randevunu al, sıranı bekleme.</p>' +
          '</div>' +
          '<div><h4>Menü</h4><ul>' +
            '<li><a href="index.html#hizmetler">Hizmetler</a></li>' +
            '<li><a href="index.html#galeri">Galeri</a></li>' +
            '<li><a href="index.html#konum">Konum</a></li>' +
            '<li><a href="randevu.html">Randevu Al</a></li>' +
          '</ul></div>' +
          '<div><h4>Hesap</h4><ul>' +
            '<li><a href="hesabim.html">Randevularım</a></li>' +
            (window.Store.isDemoMode() ? '<li><a href="admin.html">Yönetim Paneli</a></li>' : '') +
          '</ul></div>' +
          '<div><h4>İletişim</h4><ul>' +
            '<li>' + esc(s.address) + '</li>' +
            '<li><a href="tel:' + s.phone.replace(/\s/g, '') + '">' + esc(s.phone) + '</a></li>' +
            '<li><a href="mailto:' + esc(s.email) + '">' + esc(s.email) + '</a></li>' +
          '</ul></div>' +
        '</div>' +
        '<div class="footer__bottom">' +
          '<span>© ' + new Date().getFullYear() + ' ' + esc(s.salonName) + ' ' + esc(s.tagline) + '. Tüm hakları saklıdır.</span>' +
          '<div class="footer__social">' +
            '<a href="https://instagram.com/' + esc(s.instagram) + '" target="_blank" rel="noopener" aria-label="Instagram">' + icon('instagram', 18) + '</a>' +
            '<a href="https://wa.me/' + s.whatsapp + '" target="_blank" rel="noopener" aria-label="WhatsApp">' + icon('phone', 18) + '</a>' +
            '<a href="mailto:' + esc(s.email) + '" aria-label="E-posta">' + icon('mail', 18) + '</a>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(f);
  }

  /* ----------  Scroll reveal  ---------- */
  function initReveal() {
    var els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || !els.length) {
      els.forEach(function (e) { e.classList.add('is-in'); }); return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
    // Sekme/filtre değişince yeniden çizilen içerik de görünür olsun
    if ('MutationObserver' in window && !initReveal.mo) {
      initReveal.mo = new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          m.addedNodes.forEach(function (n) {
            if (n.nodeType !== 1) return;
            if (n.classList.contains('reveal') && !n.classList.contains('is-in')) io.observe(n);
            n.querySelectorAll('.reveal:not(.is-in)').forEach(function (e) { io.observe(e); });
          });
        });
      });
      initReveal.mo.observe(document.body, { childList: true, subtree: true });
    }
  }

  /* ----------  Modal yardımcısı  ---------- */
  function modal(html) {
    var host = document.querySelector('.modal-host');
    if (!host) { host = document.createElement('div'); host.className = 'modal-host'; document.body.appendChild(host); }
    host.innerHTML = '<div class="modal-host__bg"></div><div class="modal card">' +
      '<button class="close" aria-label="Kapat">' + icon('x', 18) + '</button>' + html + '</div>';
    host.classList.add('is-open');
    function close() { host.classList.remove('is-open'); host.innerHTML = ''; }
    host.querySelector('.modal-host__bg').addEventListener('click', close);
    host.querySelector('.close').addEventListener('click', close);
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); } });
    return { host: host, close: close };
  }

  /* ----------  Küçük yardımcılar  ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) { return new Intl.NumberFormat('tr-TR').format(n) + ' ₺'; }
  function qs(name) { return new URLSearchParams(location.search).get(name); }

  function statusLabel(st) {
    return { pending: 'Onay Bekliyor', confirmed: 'Onaylandı', cancelled: 'İptal Edildi', done: 'Tamamlandı' }[st] || st;
  }

  window.UI = {
    icon: icon, toast: toast, modal: modal, demoBlocked: demoBlocked,
    mountNav: mountNav, mountWhatsApp: mountWhatsApp, mountFooter: mountFooter,
    initReveal: initReveal, esc: esc, money: money, qs: qs, statusLabel: statusLabel
  };
})();
