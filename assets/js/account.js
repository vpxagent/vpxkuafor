/* =====================================================================
   account.js — müşteri paneli: telefonla giriş, randevu listesi, iptal
   ===================================================================== */
(function () {
  'use strict';
  var Store = window.Store, UI = window.UI;
  Store.ensureDemo();
  UI.mountNav('hesabim');
  UI.mountWhatsApp();

  var root = document.getElementById('accountRoot');

  function render() {
    var phone = Store.currentPhone();
    if (!phone) { renderLogin(); }
    else { renderDashboard(phone); }
    UI.initReveal();
  }

  /* ----------  Giriş ekranı  ---------- */
  function renderLogin() {
    root.innerHTML =
      '<div class="auth-card card reveal">' +
        '<span class="eyebrow solo">Hızlı giriş</span>' +
        '<h2 class="h-sec">Numaranı gir</h2>' +
        '<p class="lead" style="margin-bottom:1.6rem">Randevularını telefon numaranla görüntüle. Şifre yok, kayıt yok.</p>' +
        '<div class="field" style="margin-bottom:1rem">' +
          '<label for="loginPhone">Telefon</label>' +
          '<input class="input" id="loginPhone" placeholder="05XX XXX XX XX" inputmode="tel" autocomplete="tel" />' +
        '</div>' +
        '<button class="btn btn--block" id="loginBtn">Randevularımı Göster</button>' +
        '<p style="text-align:center;margin-top:1.2rem;color:var(--muted-2);font-size:.86rem">Henüz randevun yok mu? <a href="randevu.html" style="color:var(--brass-bright)">Hemen oluştur →</a></p>' +
      '</div>';
    var inp = document.getElementById('loginPhone');
    function go() {
      var v = inp.value.trim();
      if (!Store.isValidPhone(v)) { UI.toast('Geçerli bir cep telefonu gir (05XX XXX XX XX).', 'error'); return; }
      Store.login(v); render();
    }
    document.getElementById('loginBtn').addEventListener('click', go);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    inp.focus();
  }

  /* ----------  Panel  ---------- */
  function renderDashboard(phone) {
    var all = Store.getAppointments({ phone: phone });
    var cust = Store.findCustomer(phone);
    var name = cust ? cust.name : 'Misafir';

    var counts = { pending: 0, confirmed: 0, done: 0, cancelled: 0 };
    all.forEach(function (a) { counts[a.status] = (counts[a.status] || 0) + 1; });

    // aktif (gelecek/onay bekleyen) ve geçmiş ayrımı
    var active = all.filter(function (a) { return (a.status === 'pending' || a.status === 'confirmed') && Store.isUpcoming(a); });
    var past = all.filter(function (a) { return active.indexOf(a) === -1; }).reverse();

    root.innerHTML =
      '<div class="reveal" style="display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;flex-wrap:wrap;margin-bottom:1.6rem">' +
        '<div><span class="eyebrow solo">Hoş geldin</span><h2 class="h-sec" style="font-size:2.2rem;margin-top:.4rem">' + UI.esc(name) + '</h2>' +
          '<p style="color:var(--muted-2);font-size:.9rem;letter-spacing:.04em">' + UI.esc(phone) + '</p></div>' +
        '<div style="display:flex;gap:.6rem">' +
          '<a class="btn btn--sm" href="randevu.html">' + UI.icon('plus', 16) + ' Yeni Randevu</a>' +
          '<button class="btn btn--ghost btn--sm" id="logoutBtn">' + UI.icon('logout', 16) + ' Çıkış</button>' +
        '</div>' +
      '</div>' +

      '<div class="stat-row reveal" data-delay="1">' +
        statBox(counts.pending, 'Onay Bekleyen') +
        statBox(counts.confirmed, 'Onaylanan') +
        statBox(counts.done, 'Tamamlanan') +
        statBox(all.length, 'Toplam') +
      '</div>' +

      '<div class="reveal" data-delay="2">' +
        '<h3 class="h-sec" style="font-size:1.4rem;margin:2rem 0 1rem">Aktif Randevular</h3>' +
        (active.length ? '<div class="appt-list">' + active.map(apptCard).join('') + '</div>' : emptyState('Aktif randevun yok.', true)) +
      '</div>' +

      (past.length ? '<div class="reveal"><h3 class="h-sec" style="font-size:1.4rem;margin:2.4rem 0 1rem">Geçmiş</h3>' +
        '<div class="appt-list">' + past.map(apptCard).join('') + '</div></div>' : '');

    document.getElementById('logoutBtn').addEventListener('click', function () { Store.logout(); render(); });
    bindApptActions();
  }

  function statBox(n, label) {
    return '<div class="stat-box card"><b>' + n + '</b><span>' + label + '</span></div>';
  }
  function emptyState(msg, cta) {
    return '<div class="empty-state card" style="background:transparent">' + UI.icon('calendar', 60) +
      '<p style="margin-bottom:1rem">' + msg + '</p>' +
      (cta ? '<a class="btn btn--sm" href="randevu.html">Randevu Oluştur</a>' : '') + '</div>';
  }

  function apptCard(a) {
    var d = Store.parseISO(a.date);
    var staff = Store.getStaffById(a.staffId) || { name: '—' };
    var svcNames = a.serviceIds.map(function (id) { var s = Store.getService(id); return s ? s.name : '—'; }).join(' · ');
    var canCancel = (a.status === 'pending' || a.status === 'confirmed') && Store.isUpcoming(a);

    return '<article class="appt" data-id="' + a.id + '">' +
      '<div class="appt__date">' +
        '<small>' + Store.MONTHS_TR[d.getMonth()] + '</small>' +
        '<b>' + d.getDate() + '</b>' +
        '<i>' + Store.DAYS_TR[d.getDay()] + ' · ' + a.time + '</i>' +
      '</div>' +
      '<div class="appt__body">' +
        '<h4>' + UI.esc(svcNames) + '</h4>' +
        '<p>' + UI.esc(staff.name) + ' · ' + a.durationMin + ' dk · ' + UI.money(a.price) + '</p>' +
        '<div class="meta"><span>Kod: <b style="color:var(--brass-bright)">' + a.code + '</b></span>' +
          (a.note ? '<span>Not: ' + UI.esc(a.note) + '</span>' : '') + '</div>' +
      '</div>' +
      '<div class="appt__side">' +
        '<span class="pill pill--' + a.status + '">' + UI.statusLabel(a.status) + '</span>' +
        (canCancel ? '<button class="btn btn--ghost btn--sm" data-cancel="' + a.id + '">İptal Et</button>' : '') +
      '</div>' +
    '</article>';
  }

  function bindApptActions() {
    root.querySelectorAll('[data-cancel]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (UI.demoBlocked()) return;
        var id = btn.dataset.cancel;
        var m = UI.modal(
          '<h3>Randevuyu iptal et</h3>' +
          '<p class="lead" style="margin-bottom:1.6rem">Bu randevuyu iptal etmek istediğine emin misin? Bu işlem geri alınamaz.</p>' +
          '<div style="display:flex;gap:.8rem;justify-content:flex-end">' +
            '<button class="btn btn--ghost" id="mCancelNo">Vazgeç</button>' +
            '<button class="btn" id="mCancelYes" style="--bg:var(--danger);--fg:#fff;box-shadow:none">Evet, İptal Et</button>' +
          '</div>');
        m.host.querySelector('#mCancelNo').addEventListener('click', m.close);
        m.host.querySelector('#mCancelYes').addEventListener('click', function () {
          if (UI.demoBlocked()) { m.close(); return; }
          Store.setStatus(id, 'cancelled'); m.close();
          UI.toast('Randevu iptal edildi.', 'success'); render();
        });
      });
    });
  }

  render();
})();
