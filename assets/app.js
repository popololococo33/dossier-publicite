/* Dossier publicité — aucun envoi de données : tout reste dans le navigateur. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
  var nf1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
  function n(x) { return isFinite(x) ? nf.format(Math.round(x)) : '—'; }
  function euro(x) { return isFinite(x) ? nf.format(Math.round(x)) + ' €' : '—'; }
  function garde(cle, def) { try { var v = localStorage.getItem(cle); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function range(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }

  /* ——— Menu sur téléphone ——— */
  var menu = $('#menu'), bouton = $('#ouvre-menu');
  if (menu && bouton) {
    bouton.addEventListener('click', function () {
      var o = menu.classList.toggle('ouvert');
      bouton.setAttribute('aria-expanded', o ? 'true' : 'false');
      bouton.textContent = o ? 'Fermer' : 'Menu';
    });
    document.addEventListener('click', function (e) {
      if (menu.classList.contains('ouvert') && !menu.contains(e.target) && e.target !== bouton) {
        menu.classList.remove('ouvert'); bouton.setAttribute('aria-expanded', 'false'); bouton.textContent = 'Menu';
      }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('ouvert')) { menu.classList.remove('ouvert'); bouton.setAttribute('aria-expanded', 'false'); bouton.textContent = 'Menu'; bouton.focus(); } });
  }

  /* ——— Bulles au survol, au clavier et au doigt ——— */
  var bulle = document.createElement('div'); bulle.id = 'bulle'; bulle.setAttribute('role', 'tooltip'); document.body.appendChild(bulle);
  function montre(el, x, y) {
    bulle.textContent = el.getAttribute('data-bulle');
    bulle.classList.add('vu');
    var w = bulle.offsetWidth, h = bulle.offsetHeight;
    var gx = Math.min(window.innerWidth - w - 8, Math.max(8, x + 14));
    var gy = y + 18 + h > window.innerHeight ? y - h - 12 : y + 18;
    bulle.style.left = gx + 'px'; bulle.style.top = Math.max(8, gy) + 'px';
  }
  function cache() { bulle.classList.remove('vu'); }
  document.addEventListener('mousemove', function (e) {
    var el = e.target.closest ? e.target.closest('[data-bulle]') : null;
    if (el) montre(el, e.clientX, e.clientY); else cache();
  });
  document.addEventListener('focusin', function (e) {
    var el = e.target.closest ? e.target.closest('[data-bulle]') : null;
    if (el) { var r = el.getBoundingClientRect(); montre(el, r.left + r.width / 2, r.bottom); }
  });
  document.addEventListener('focusout', cache);
  document.addEventListener('touchstart', function (e) {
    var el = e.target.closest ? e.target.closest('[data-bulle]') : null;
    if (el) { var t = e.touches[0]; montre(el, t.clientX, t.clientY); } else cache();
  }, { passive: true });
  window.addEventListener('scroll', cache, { passive: true });

  /* ——— Bibliothèque : filtres et tri ——— */
  var liste = $('#pubs');
  if (liste) {
    var items = $$('li', liste), etat = { marche: '', format: '', angle: '', annonceur: '', tri: 'portee' };
    var compte = $('#compte-pubs');
    function applique() {
      var vus = 0, somme = 0;
      items.forEach(function (li) {
        var d = li.dataset;
        var ok = (!etat.marche || d.marche === etat.marche) && (!etat.format || d.format === etat.format) &&
          (!etat.angle || d.angle === etat.angle) && (!etat.annonceur || d.annonceur === etat.annonceur);
        li.hidden = !ok; if (ok) { vus++; somme += +d.portee; }
      });
      var cle = etat.tri;
      items.slice().sort(function (a, b) { return (+b.dataset[cle]) - (+a.dataset[cle]); }).forEach(function (li) { liste.appendChild(li); });
      compte.textContent = vus + (vus > 1 ? ' publicités affichées' : ' publicité affichée') + ' · ' + n(somme) + ' personnes touchées au total';
    }
    $$('[data-filtre]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = b.dataset.filtre, v = b.dataset.valeur;
        etat[c] = etat[c] === v ? '' : v;
        $$('[data-filtre="' + c + '"]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.valeur === etat[c] ? 'true' : 'false'); });
        applique();
      });
    });
    $$('select[data-choix]').forEach(function (s) { s.addEventListener('change', function () { etat[s.dataset.choix] = s.value; applique(); }); });
    var raz = $('#raz'); if (raz) raz.addEventListener('click', function () {
      etat = { marche: '', format: '', angle: '', annonceur: '', tri: 'portee' };
      $$('[data-filtre]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      $$('select[data-choix]').forEach(function (s) { s.selectedIndex = 0; }); applique();
    });
    applique();
  }

  /* ——— Simulateur ——— */
  var simu = $('#simu');
  if (simu) {
    var champs = ['budget', 'cpm', 'clic', 'conv', 'qualif', 'vente', 'prix', 'duree'];
    var defauts = { budget: 500, cpm: 10, clic: 1, conv: 3, qualif: 40, vente: 20, prix: 79, duree: 24 };
    var reglages = {
      prudent: { cpm: 15, clic: 0.7, conv: 2.5, qualif: 35, vente: 15 },
      moyen: { cpm: 10, clic: 1, conv: 3, qualif: 40, vente: 20 },
      favorable: { cpm: 7, clic: 1.3, conv: 3, qualif: 36, vente: 25 }
    };
    var v = garde('dossier-pub-simu', null) || defauts;
    champs.forEach(function (c) { if (typeof v[c] !== 'number' || !isFinite(v[c])) v[c] = defauts[c]; });
    function ecrit() {
      champs.forEach(function (c) {
        var el = $('#s-' + c); if (el && document.activeElement !== el) el.value = v[c];
        var o = $('#o-' + c); if (o) o.textContent = (c === 'budget' || c === 'cpm' || c === 'prix') ? euro(v[c]) : (c === 'duree' ? v[c] + ' mois' : nf1.format(v[c]) + ' %');
      });
      var aff = v.budget / v.cpm * 1000, pers = aff / 2.25, clics = aff * v.clic / 100, contacts = clics * v.conv / 100,
        qual = contacts * v.qualif / 100, clients = qual * v.vente / 100;
      /* Six ordres de grandeur d'écart : des chiffres en cascade, pas des barres. */
      var etapes = [[aff, euro(v.budget) + ' à ' + euro(v.cpm) + ' les mille affichages'], [pers, 'chacune voit la publicité 2 à 3 fois'],
        [clics, nf1.format(v.clic) + ' % des affichages'], [contacts, nf1.format(v.conv) + ' % des clics'],
        [qual, nf1.format(v.qualif) + ' % des contacts'], [clients, nf1.format(v.vente) + ' % des contacts qualifiés']];
      etapes.forEach(function (l, i) {
        var ligne = $('#e-' + i); if (!ligne) return;
        $('.e-val', ligne).textContent = l[0] >= 10 ? n(l[0]) : nf1.format(l[0]);
        $('small', ligne).textContent = l[1];
      });
      var revenu = clients * v.prix * v.duree;
      $('#r-contact').textContent = contacts > 0 ? euro(v.budget / contacts) : '—';
      $('#r-qualif').textContent = qual > 0 ? euro(v.budget / qual) : '—';
      $('#r-client').textContent = clients > 0 ? euro(v.budget / clients) : '—';
      $('#r-revenu').textContent = euro(revenu);
      $('#r-retour').textContent = v.budget > 0 ? nf1.format(revenu / v.budget) + ' €' : '—';
      var mois = clients > 0 ? Math.ceil(v.budget / (clients * v.prix)) : Infinity;
      $('#r-mois').textContent = isFinite(mois) ? mois + ' mois' : '—';
      var ph = $('#phrase-simu');
      if (ph) ph.textContent = 'Avec ' + euro(v.budget) + ' : ' + (contacts >= 10 ? n(contacts) : nf1.format(contacts)) + ' contacts, dont ' + nf1.format(qual) + ' qualifiés, et ' + nf1.format(clients) + ' client' + (clients >= 2 ? 's' : '') + '.';
      $$('[data-reglage]').forEach(function (x) {
        var r = reglages[x.dataset.reglage];
        x.setAttribute('aria-pressed', Object.keys(r).every(function (k) { return v[k] === r[k]; }) ? 'true' : 'false');
      });
      range('dossier-pub-simu', v);
    }
    champs.forEach(function (c) {
      var el = $('#s-' + c); if (!el) return;
      el.addEventListener('input', function () { var x = parseFloat(el.value); if (isFinite(x) && x > 0) { v[c] = x; ecrit(); } });
    });
    $$('[data-reglage]').forEach(function (b) {
      b.addEventListener('click', function () {
        var r = reglages[b.dataset.reglage]; Object.keys(r).forEach(function (k) { v[k] = r[k]; });
        ecrit();
      });
    });
    var rz = $('#simu-raz'); if (rz) rz.addEventListener('click', function () { v = JSON.parse(JSON.stringify(defauts)); ecrit(); });
    ecrit();
  }

  /* ——— Carnet de résultats : enregistré dans ce navigateur seulement ——— */
  var carnet = $('#carnet');
  if (carnet) {
    var CLE = 'dossier-pub-carnet', lignes = garde(CLE, []); if (!Array.isArray(lignes)) lignes = [];
    var corps = $('tbody', carnet), vide = $('#carnet-vide');
    function dessine() {
      corps.textContent = '';
      lignes.forEach(function (l, i) {
        var tr = document.createElement('tr');
        var cpm = l.aff > 0 ? l.dep / l.aff * 1000 : NaN, tc = l.aff > 0 ? l.clics / l.aff * 100 : NaN, cc = l.contacts > 0 ? l.dep / l.contacts : NaN;
        [l.date, l.produit, l.pub, euro(l.dep), n(l.aff), n(l.clics), n(l.contacts), n(l.qualif), n(l.clients),
          isFinite(cpm) ? nf1.format(cpm) + ' €' : '—', isFinite(tc) ? nf1.format(tc) + ' %' : '—', isFinite(cc) ? euro(cc) : '—'].forEach(function (t, j) {
          var td = document.createElement('td'); td.textContent = t; if (j > 2) td.className = 'n'; tr.appendChild(td);
        });
        var td = document.createElement('td'); var b = document.createElement('button'); b.className = 'bouton clair mini'; b.type = 'button'; b.textContent = 'Retirer';
        b.addEventListener('click', function () { if (window.confirm('Retirer cette ligne du carnet ?')) { lignes.splice(i, 1); range(CLE, lignes); dessine(); } });
        td.appendChild(b); tr.appendChild(td); corps.appendChild(tr);
      });
      vide.hidden = lignes.length > 0; carnet.hidden = lignes.length === 0;
    }
    $('#carnet-form').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, num = function (k) { var x = parseFloat(f[k].value.replace(',', '.')); return isFinite(x) ? x : 0; };
      lignes.push({ date: f.date.value || new Date().toISOString().slice(0, 10), produit: f.produit.value, pub: f.pub.value.slice(0, 60), dep: num('dep'), aff: num('aff'), clics: num('clics'), contacts: num('contacts'), qualif: num('qualif'), clients: num('clients') });
      range(CLE, lignes); f.reset(); dessine();
    });
    $('#carnet-export').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify({ carnet: lignes }, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'carnet-publicite.json'; a.click(); URL.revokeObjectURL(a.href);
    });
    $('#carnet-import').addEventListener('change', function (e) {
      var fichier = e.target.files[0]; if (!fichier) return;
      var lecteur = new FileReader();
      lecteur.onload = function () {
        try {
          var d = JSON.parse(lecteur.result); if (!d || !Array.isArray(d.carnet)) throw new Error('format');
          lignes = d.carnet.filter(function (l) { return l && typeof l === 'object'; }).map(function (l) {
            return { date: String(l.date || '').slice(0, 10), produit: String(l.produit || '').slice(0, 30), pub: String(l.pub || '').slice(0, 60), dep: +l.dep || 0, aff: +l.aff || 0, clics: +l.clics || 0, contacts: +l.contacts || 0, qualif: +l.qualif || 0, clients: +l.clients || 0 };
          });
          range(CLE, lignes); dessine();
        } catch (err) { window.alert('Ce fichier n\'est pas un carnet exporté depuis cette page.'); }
      };
      lecteur.readAsText(fichier); e.target.value = '';
    });
    dessine();
  }

  /* ——— Cases à cocher mémorisées ——— */
  $$('.cases[data-cle]').forEach(function (ul) {
    var cle = 'dossier-pub-cases-' + ul.dataset.cle, faits = garde(cle, {}), cases = $$('input[type=checkbox]', ul);
    var av = document.getElementById(ul.dataset.avance);
    function maj() { var k = cases.filter(function (c) { return c.checked; }).length; if (av) av.innerHTML = '<b>' + k + ' sur ' + cases.length + '</b> ' + (k === cases.length ? 'points réglés : tout est prêt.' : 'points réglés.'); }
    cases.forEach(function (c) {
      c.checked = !!faits[c.value];
      c.addEventListener('change', function () { faits[c.value] = c.checked; range(cle, faits); maj(); });
    });
    maj();
  });

  /* ——— Copier un texte ——— */
  $$('[data-copie]').forEach(function (b) {
    b.addEventListener('click', function () {
      var src = document.getElementById(b.dataset.copie); if (!src || !navigator.clipboard) return;
      navigator.clipboard.writeText(src.innerText.trim()).then(function () { var t = b.textContent; b.textContent = 'Copié'; setTimeout(function () { b.textContent = t; }, 1400); });
    });
  });
})();
