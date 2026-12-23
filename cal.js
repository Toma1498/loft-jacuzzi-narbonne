/* Loft Jacuzzi Narbonne : calendrier + comparateur de prix + lien mail protégé */
(function () {
  // --- Lien mail : l'adresse n'apparaît pas en clair dans la page ---
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.js-mail');
    if (!a) return;
    e.preventDefault();
    var parts = ['contact', 'loft-jacuzzi-narbonne', 'fr'];
    window.location.href = 'mai' + 'lto:' + parts[0] + String.fromCharCode(64) + parts[1] + '.' + parts[2];
  });

  var C = window.LJN;
  if (!C) return;
  var $ = function (i) { return document.getElementById(i); };
  var kin = $('kin'), kout = $('kout'), kad = $('kad'), cal = $('kcal');
  if (!cal) return;

  var D = 86400000, now = new Date();
  var today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  var BUSY = {};
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function ts(v) { var p = v.split('-'); return Date.UTC(+p[0], p[1] - 1, +p[2]); }
  function r2(x) { return Math.round(x * 100) / 100; }
  function up(x) { return Math.ceil(r2(x)); }
  function eur(x) { return new Intl.NumberFormat(C.loc, { style: 'currency', currency: 'EUR' }).format(x); }
  function legal(n, a) { return r2(Math.min(n / a * 0.05, 3) * 1.44 * a); }
  function free(d) { return (d in C.P) && C.P[d] !== null && !BUSY[d] && ts(d) >= today; }
  function taken(t) { return !!BUSY[iso(t)]; }               // nuit réservée ou bloquée (iCal)
  function arrOk(d) { return free(d) && !taken(ts(d) - D); }   // la veille doit être libre : jour de ménage
  // minimum de nuits selon le jour d'arrivée : 1 nuit du dimanche au jeudi en janvier 2027, 2 sinon (même règle que Guesty)
  function minN(a) { return a >= '2027-01-03' && a <= '2027-01-31' && new Date(ts(a)).getUTCDay() < 5 ? 1 : 2; }
  function depOk(a, t) { return t > ts(a) && (t - ts(a)) / D >= minN(a) && nightsOk(a, t) && !taken(t); } // pas de départ le jour d'une arrivée
  function nightsOk(a, t) { // toutes les nuits de a à t-1 sont libres
    for (var x = ts(a); x < t; x += D) if (!free(iso(x))) return false;
    return true;
  }

  var keys = Object.keys(C.P).sort();
  var lastT = ts(keys[keys.length - 1]);
  function mIdx(t) { var d = new Date(t); return d.getUTCFullYear() * 12 + d.getUTCMonth(); }
  var minM = mIdx(today), maxM = mIdx(lastT), view = minM;
  var A = null, B = null;

  var fmtD = new Intl.DateTimeFormat(C.loc, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  var fmtM = new Intl.DateTimeFormat(C.loc, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  var wd = []; for (var i = 0; i < 7; i++) wd.push(new Intl.DateTimeFormat(C.loc, { weekday: 'narrow', timeZone: 'UTC' }).format(Date.UTC(2024, 0, 1 + i)));

  function month(k) {
    var y = Math.floor(k / 12), m = k % 12, first = Date.UTC(y, m, 1);
    var h = '<div class="m"><h4>' + fmtM.format(first) + '</h4><div class="g">';
    wd.forEach(function (w) { h += '<span class="wd">' + w + '</span>'; });
    var off = (new Date(first).getUTCDay() + 6) % 7;
    for (var e = 0; e < off; e++) h += '<span class="e0"></span>';
    for (var t = first; mIdx(t) === k; t += D) {
      var d = iso(t), cls = 'd', ok = arrOk(d), co = !!(A && !B && depOk(A, t));
      if (!ok && !co) cls += ' x';
      if (!ok && co) cls += ' co';
      if (A && d === A) cls += ' s';
      if (B && d === B) cls += ' e';
      if (A && B && t > ts(A) && t < ts(B)) cls += ' in';
      var price = free(d) && (ok || co) ? up(C.P[d] * C.M.site) + ' €' : (co ? C.t.dep : '&nbsp;');
      h += '<button type="button" class="' + cls + '" data-d="' + d + '"' + (!ok && !co ? ' disabled' : '') +
        ' aria-label="' + fmtD.format(t) + (ok ? ', ' + up(C.P[d] * C.M.site) + ' €' : '') + '"><span class="n">' +
        new Date(t).getUTCDate() + '</span><span class="p">' + price + '</span></button>';
    }
    return h + '</div></div>';
  }

  function render() {
    var h = month(view) + (view + 1 <= maxM ? month(view + 1) : '');
    h += '<button type="button" class="nav p" aria-label="' + C.t.prev + '"' + (view <= minM ? ' disabled' : '') + '>‹</button>';
    h += '<button type="button" class="nav n" aria-label="' + C.t.next + '"' + (view >= maxM ? ' disabled' : '') + '>›</button>';
    cal.innerHTML = h;
    $('kinl').textContent = A ? fmtD.format(ts(A)) : '—';
    $('koutl').textContent = B ? fmtD.format(ts(B)) : (A ? C.t.out : '—');
    $('kinb').setAttribute('aria-expanded', !pop.hidden && !(A && !B));
    $('koutb').setAttribute('aria-expanded', !pop.hidden && !!(A && !B));
  }
  var pop = $('kpop');
  function open(mode) {
    if (mode === 'in') { A = null; B = null; kin.value = ''; kout.value = ''; calc(); }
    else if (!A) { open('in'); return; }
    else { B = null; kout.value = ''; calc(); }
    pop.hidden = false; render();
  }
  function close() { pop.hidden = true; render(); }
  $('kinb').addEventListener('click', function (e) { e.stopPropagation(); open('in'); });
  $('koutb').addEventListener('click', function (e) { e.stopPropagation(); open('out'); });
  document.addEventListener('click', function (e) { if (!pop.hidden && document.contains(e.target) && !e.target.closest('.calwrap')) { if (A && !B) { A = null; kin.value = ''; } close(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) close(); });

  cal.addEventListener('click', function (e) {
    e.stopPropagation();
    var nav = e.target.closest('.nav');
    if (nav) { view += nav.classList.contains('p') ? -1 : 1; view = Math.max(minM, Math.min(maxM, view)); render(); return; }
    var b = e.target.closest('button.d'); if (!b || b.disabled) return;
    var d = b.getAttribute('data-d'), t = ts(d);
    if (A && !B && depOk(A, t)) { B = d; pop.hidden = true; }
    else if (arrOk(d)) { A = d; B = null; }
    else return;
    kin.value = A || ''; kout.value = B || '';
    render(); calc();
  });

  function calc() {
    var a = kin.value, b = kout.value, ad = +kad.value, msg = $('kmsg');
    msg.hidden = true; $('ksave').textContent = '';
    ['kb', 'ka', 'ks'].forEach(function (r) { $(r).textContent = '—'; });
    if (!a || !b) return;
    var t0 = ts(a), t1 = ts(b), n = Math.round((t1 - t0) / D);
    $('kbtn').href = C.CO + '?minOccupancy=' + ad + '&checkIn=' + a + '&checkOut=' + b + '&adults=' + ad + '&ljn=1';
    if (n < minN(a)) { msg.textContent = C.t.min; msg.hidden = false; return; }
    var base = [];
    for (var k = 0; k < n; k++) {
      var d = iso(t0 + k * D);
      if (!(d in C.P)) { msg.textContent = C.t.na; msg.hidden = false; return; }
      if (!free(d) || (k === 0 && taken(t0 - D))) { msg.textContent = C.t.busy; msg.hidden = false; return; }
      base.push(C.P[d]);
    }
    if (taken(t1)) { msg.textContent = C.t.busy; msg.hidden = false; return; }
    var ex = C.EX * Math.max(0, ad - 2), dc = n >= 28 ? 0.6 : (n >= 7 ? 0.8 : 1), s = 0, ab = 0, bk = 0, abT = 0, bkT = 0;
    base.forEach(function (p) {
      var ns = up(p * C.M.site * dc) + ex, na = up(p * C.M.airbnb * dc) + ex, nb = up(p * C.M.booking * dc) + ex;
      s += ns; ab += na; bk += nb; abT += legal(na, ad); bkT += legal(nb, ad);
    });
    var site = r2(s + C.CL + r2(s * 0.072)), air = r2(ab + C.CL + abT), boo = r2(bk + C.CL + bkT);
    $('ks').textContent = eur(site); $('ka').textContent = eur(air); $('kb').textContent = eur(boo);
    if (air > site) $('ksave').textContent = C.t.save.replace('{x}', eur(r2(air - site)));
  }
  kad.addEventListener('change', calc);

  function init() {
    for (var t = today + 3 * D; t <= lastT; t += D) { // premier mercredi avec 2 nuits libres
      if (new Date(t).getUTCDay() === 3 && arrOk(iso(t)) && depOk(iso(t), t + 2 * D)) { A = iso(t); B = iso(t + 2 * D); break; }
    }
    if (A) { kin.value = A; kout.value = B; view = mIdx(ts(A)); }
    pop.hidden = true; render(); calc();
  }
  fetch(C.busy, { cache: 'no-store' }).then(function (r) { return r.json(); })
    .then(function (j) { (j.nights || []).forEach(function (d) { BUSY[d] = 1; }); })
    .catch(function () {}).then(init);
})();
