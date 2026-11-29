/* =====================================================================
   home.js — storefront: nav/footer mount, hizmet carousel, konum bilgisi
   ===================================================================== */
(function () {
  'use strict';
  var Store = window.Store, UI = window.UI;
  Store.ensureDemo();

  UI.mountNav('hizmetler');
  UI.mountWhatsApp('Merhaba Maçko, randevu almak istiyorum.');

  /* ----------  Hizmet carousel  ---------- */
  var track = document.getElementById('svcTrack');
  var services = Store.getServices();
  track.innerHTML = services.map(function (s, i) {
    return '' +
      '<article class="svc">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start">' +
          '<span class="svc__icon">' + UI.icon(s.icon, 26) + '</span>' +
          '<span class="svc__no">' + ('0' + (i + 1)).slice(-2) + '</span>' +
        '</div>' +
        '<div>' +
          '<span class="tag">' + UI.esc(s.category) + '</span>' +
          '<h3 style="margin-top:.7rem">' + UI.esc(s.name) + '</h3>' +
          '<p>' + UI.esc(s.desc) + '</p>' +
        '</div>' +
        '<div class="svc__foot">' +
          '<span class="svc__price">' + new Intl.NumberFormat('tr-TR').format(s.price) + ' <small>₺</small></span>' +
          '<span class="svc__dur">' + UI.icon('clock', 14) + ' ' + s.durationMin + ' dk</span>' +
        '</div>' +
      '</article>';
  }).join('');

  // carousel ileri/geri
  var prev = document.getElementById('svcPrev'), next = document.getElementById('svcNext');
  prev.innerHTML = UI.icon('arrowL', 18);
  next.innerHTML = UI.icon('arrowR', 18);
  function step() { var first = track.querySelector('.svc'); return first ? first.getBoundingClientRect().width + 19 : 320; }
  prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
  next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });

  // svc kartına tıklayınca o hizmetle randevuya git
  track.querySelectorAll('.svc').forEach(function (el, i) {
    el.style.cursor = 'pointer';
    el.addEventListener('click', function () { location.href = 'randevu.html?service=' + services[i].id; });
  });

  /* ----------  Konum bilgileri  ---------- */
  var s = Store.getSettings(), hours = Store.getHours();
  document.getElementById('icPin').innerHTML = UI.icon('pin', 22);
  document.getElementById('icPhone').innerHTML = UI.icon('phone', 22);
  document.getElementById('icClock').innerHTML = UI.icon('clock', 22);
  document.getElementById('locAddress').textContent = s.address;
  var ph = document.getElementById('locPhone');
  ph.textContent = s.phone; ph.href = 'tel:' + s.phone.replace(/\s/g, '');

  var order = [1, 2, 3, 4, 5, 6, 0];   // Pzt..Paz
  var todayDow = new Date().getDay();
  document.getElementById('locHours').innerHTML = order.map(function (d) {
    var cfg = hours.days[d];
    var open = cfg && cfg.open ? cfg.open + ' – ' + cfg.close : '<span class="closed">Kapalı</span>';
    var isToday = d === todayDow;
    return '<div' + (isToday ? ' style="color:var(--brass-bright);font-weight:600"' : '') + '>' +
      '<span>' + Store.DAYS_TR_LONG[d] + (isToday ? ' (bugün)' : '') + '</span><span>' + open + '</span></div>';
  }).join('');

  /* ----------  Görsel hata zarafeti (Unsplash erişilemezse)  ---------- */
  document.querySelectorAll('img').forEach(function (img) {
    img.addEventListener('error', function () {
      img.style.background = 'linear-gradient(160deg,var(--panel-2),var(--panel-3))';
      img.removeAttribute('src');
    });
  });

  UI.mountFooter();
  UI.initReveal();
})();
