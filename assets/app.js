/* KI-Token-Rechner · Synnous Consulting GmbH
   Reine Client-Anwendung: keine Daten verlassen den Browser. */
(function () {
  'use strict';

  var SPEICHER_SCHLUESSEL = 'tokenrechner';

  var BEISPIEL =
    'Fasse das folgende Protokoll in fünf Stichpunkten zusammen und nenne alle offenen ' +
    'Aufgaben mit Verantwortlichen und Fristen. Antworte sachlich, in klarem Deutsch ' +
    'und ohne Wiederholungen.';

  // Richtwerte in Euro je 1 Mio. Tokens — in der Tabelle jederzeit anpassbar.
  var STANDARD_MODELLE = [
    { name: 'GPT-4o mini',   pin: 0.14, pout: 0.56 },
    { name: 'GPT-4o',        pin: 2.30, pout: 9.20 },
    { name: 'Claude Sonnet', pin: 2.80, pout: 14.00 },
    { name: 'Gemini Flash',  pin: 0.07, pout: 0.28 }
  ];

  var elText     = document.getElementById('text');
  var elAus      = document.getElementById('aus');
  var elAnf      = document.getElementById('anf');
  var elZeilen   = document.getElementById('zeilen');
  var elZaehlung = document.getElementById('zaehlung');
  var elHaupt    = document.getElementById('haupt');
  var elRechnung = document.getElementById('rechnung');
  var elFussMin  = document.getElementById('fussMin');
  var elFehlerAus = document.getElementById('fAus');
  var elFehlerAnf = document.getElementById('fAnf');
  var elHinweis  = document.getElementById('hinweis');

  var modelle = STANDARD_MODELLE.map(function (m) { return { name: m.name, pin: m.pin, pout: m.pout }; });
  var letzte = null;

  function z(n, nachkomma) {
    return Number(n).toLocaleString('de-DE', {
      minimumFractionDigits: nachkomma,
      maximumFractionDigits: nachkomma
    });
  }

  function zahl(wert) {
    return parseFloat(String(wert).replace(',', '.'));
  }

  /* ---------- Speichern & Laden ---------- */

  function laden() {
    try {
      var g = JSON.parse(localStorage.getItem(SPEICHER_SCHLUESSEL) || 'null');
      if (!g || typeof g !== 'object') return;
      if (typeof g.text === 'string') elText.value = g.text;
      if (g.aus != null) elAus.value = g.aus;
      if (g.anf != null) elAnf.value = g.anf;
      if (Array.isArray(g.modelle) && g.modelle.length) {
        modelle = g.modelle.map(function (m) {
          return { name: String(m.name || 'Modell'), pin: Number(m.pin) || 0, pout: Number(m.pout) || 0 };
        });
      }
    } catch (e) { /* beschädigter Speicherstand wird ignoriert */ }
  }

  function speichern() {
    try {
      localStorage.setItem(SPEICHER_SCHLUESSEL, JSON.stringify({
        text: elText.value, aus: elAus.value, anf: elAnf.value, modelle: modelle
      }));
      meldung('Eingaben gespeichert.');
    } catch (e) {
      meldung('Ergebnis bleibt für diese Sitzung erhalten.');
    }
  }

  function meldung(txt) {
    elHinweis.textContent = txt;
    setTimeout(function () { elHinweis.textContent = ''; }, 2500);
  }

  /* ---------- Token-Schätzung ----------
     Zwei gängige Faustregeln, gemittelt:
     Zeichen ÷ 4  und  Wörter × 1,35 */

  function tokens(t) {
    var zeichen = t.length;
    var woerter = t.trim() ? t.trim().split(/\s+/).length : 0;
    var ausZeichen = zeichen / 4;
    var ausWoertern = woerter * 1.35;
    return {
      zeichen: zeichen,
      woerter: woerter,
      aZ: ausZeichen,
      aW: ausWoertern,
      tok: Math.round((ausZeichen + ausWoertern) / 2)
    };
  }

  /* ---------- Tabelle ---------- */

  function zahlFeld(wert, klasse, schritt, beiAenderung) {
    var i = document.createElement('input');
    i.type = 'number';
    i.min = '0';
    i.step = schritt;
    i.inputMode = 'decimal';
    i.value = wert;
    i.className = klasse;
    i.addEventListener('input', beiAenderung);
    return i;
  }

  function zeilenBauen() {
    elZeilen.textContent = '';

    modelle.forEach(function (m, idx) {
      var tr = document.createElement('tr');

      var tdName = document.createElement('td');
      var name = document.createElement('input');
      name.type = 'text';
      name.className = 'name';
      name.value = m.name;
      name.setAttribute('aria-label', 'Name des Modells');
      name.addEventListener('input', function () { m.name = name.value; rechnen(); });
      tdName.appendChild(name);
      tr.appendChild(tdName);

      var tdEin = document.createElement('td');
      tdEin.appendChild(zahlFeld(m.pin, 'zahl', '0.01', function (e) { m.pin = e.target.value; rechnen(); }));
      tr.appendChild(tdEin);

      var tdAus = document.createElement('td');
      tdAus.appendChild(zahlFeld(m.pout, 'zahl', '0.01', function (e) { m.pout = e.target.value; rechnen(); }));
      tr.appendChild(tdAus);

      var tdProAnfrage = document.createElement('td');
      tdProAnfrage.className = 'cAnfrage';
      tr.appendChild(tdProAnfrage);

      var tdProMonat = document.createElement('td');
      tdProMonat.className = 'cMonat';
      tr.appendChild(tdProMonat);

      var tdWeg = document.createElement('td');
      var weg = document.createElement('button');
      weg.type = 'button';
      weg.className = 'knopf klein';
      weg.textContent = 'löschen';
      weg.disabled = modelle.length <= 1;
      weg.addEventListener('click', function () {
        if (modelle.length <= 1) return;
        modelle.splice(idx, 1);
        zeilenBauen();
        rechnen();
      });
      tdWeg.appendChild(weg);
      tr.appendChild(tdWeg);

      elZeilen.appendChild(tr);
    });
  }

  /* ---------- Berechnung ---------- */

  function rechnen() {
    var t = tokens(elText.value);

    elZaehlung.textContent =
      'Zeichen: ' + z(t.zeichen, 0) +
      ' · Wörter: ' + z(t.woerter, 0) +
      ' · Schätzung Zeichen ÷ 4 = ' + z(t.aZ, 0) +
      ' · Wörter × 1,35 = ' + z(t.aW, 0) +
      ' → Mittelwert: ' + z(t.tok, 0) + ' Eingabe-Tokens';

    elFehlerAus.textContent = '';
    elFehlerAnf.textContent = '';

    var aus = zahl(elAus.value);
    var anf = zahl(elAnf.value);
    var ok = true;

    if (!isFinite(aus) || aus < 0) { elFehlerAus.textContent = 'Bitte eine Zahl ab 0 eintragen.'; ok = false; }
    if (!isFinite(anf) || anf < 1) { elFehlerAnf.textContent = 'Mindestens 1 Anfrage pro Monat.'; ok = false; }

    var reihen = [];
    var min = null;
    var minZeile = null;

    Array.prototype.forEach.call(elZeilen.children, function (tr, i) {
      var m = modelle[i];
      var pin = zahl(m.pin);
      var pout = zahl(m.pout);
      var zelleAnfrage = tr.querySelector('.cAnfrage');
      var zelleMonat = tr.querySelector('.cMonat');

      tr.classList.remove('guenstigste');

      if (!ok || !isFinite(pin) || !isFinite(pout) || pin < 0 || pout < 0) {
        zelleAnfrage.textContent = '–';
        zelleMonat.textContent = '–';
        return;
      }

      var proAnfrage = t.tok / 1e6 * pin + aus / 1e6 * pout;
      var proMonat = proAnfrage * anf;

      zelleAnfrage.textContent = z(proAnfrage, 4) + ' €';
      zelleMonat.textContent = z(proMonat, 2) + ' €';

      var r = { name: m.name || 'Modell', pin: pin, pout: pout, a: proAnfrage, mo: proMonat };
      reihen.push(r);
      if (!min || proMonat < min.mo) { min = r; minZeile = tr; }
    });

    if (minZeile) minZeile.classList.add('guenstigste');

    if (!min) {
      elHaupt.textContent = '–';
      elRechnung.textContent = 'Bitte Eingaben prüfen.';
      elFussMin.textContent = '–';
      letzte = null;
      return;
    }

    elFussMin.textContent = z(min.mo, 2) + ' €';
    elHaupt.textContent = z(min.mo, 2) + ' € pro Monat';
    elRechnung.textContent =
      'Günstigstes Modell: ' + min.name + ' · ' + z(t.tok, 0) + ' Eingabe-Tokens + ' +
      z(aus, 0) + ' Ausgabe-Tokens je Anfrage = ' + z(min.a, 4) + ' € × ' + z(anf, 0) +
      ' Anfragen. Gesamt-Tokens im Monat: ' + z((t.tok + aus) * anf, 0) + '.';

    letzte = { tok: t.tok, aus: aus, anf: anf, reihen: reihen, min: min };
  }

  /* ---------- Export ---------- */

  function csvExport() {
    if (!letzte) { meldung('Erst die Eingaben korrigieren.'); return; }

    var q = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
    var zeilen = [['Modell', 'Eingabe EUR/Mio', 'Ausgabe EUR/Mio', 'EUR pro Anfrage', 'EUR pro Monat']];

    letzte.reihen.forEach(function (r) {
      zeilen.push([r.name, z(r.pin, 2), z(r.pout, 2), z(r.a, 4), z(r.mo, 2)]);
    });

    zeilen.push([]);
    zeilen.push(['Eingabe-Tokens je Anfrage', z(letzte.tok, 0)]);
    zeilen.push(['Ausgabe-Tokens je Anfrage', z(letzte.aus, 0)]);
    zeilen.push(['Anfragen pro Monat', z(letzte.anf, 0)]);

    // BOM voran, damit Excel die Umlaute korrekt liest
    var txt = '﻿' + zeilen.map(function (r) { return r.map(q).join(';'); }).join('\r\n');
    var url = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = 'token-kosten.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function kopieren() {
    if (!letzte) { meldung('Erst die Eingaben korrigieren.'); return; }

    var t = 'Token-Schätzung (Synnous Consulting GmbH)\n' +
      'Eingabe: ' + z(letzte.tok, 0) + ' Tokens, Ausgabe: ' + z(letzte.aus, 0) +
      ' Tokens, ' + z(letzte.anf, 0) + ' Anfragen/Monat\n' +
      letzte.reihen.map(function (r) {
        return r.name + ': ' + z(r.a, 4) + ' € pro Anfrage, ' + z(r.mo, 2) + ' € pro Monat';
      }).join('\n') +
      '\nGünstigstes Modell: ' + letzte.min.name + ' mit ' + z(letzte.min.mo, 2) + ' € pro Monat';

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(
        function () { meldung('Ergebnis kopiert.'); },
        function () { meldung('Kopieren hat nicht geklappt.'); }
      );
    } else {
      meldung('Kopieren hat nicht geklappt.');
    }
  }

  /* ---------- Start ---------- */

  laden();
  if (!elText.value) elText.value = BEISPIEL;

  document.getElementById('neu').addEventListener('click', function () {
    modelle.push({ name: 'Neues Modell', pin: 1.00, pout: 3.00 });
    zeilenBauen();
    rechnen();
  });

  document.getElementById('zuruecksetzen').addEventListener('click', function () {
    modelle = STANDARD_MODELLE.map(function (m) { return { name: m.name, pin: m.pin, pout: m.pout }; });
    zeilenBauen();
    rechnen();
    meldung('Standardpreise wiederhergestellt.');
  });

  document.getElementById('csv').addEventListener('click', csvExport);
  document.getElementById('kopieren').addEventListener('click', kopieren);
  document.getElementById('drucken').addEventListener('click', function () { window.print(); });
  document.getElementById('speichern').addEventListener('click', speichern);

  elText.addEventListener('input', rechnen);
  elAus.addEventListener('input', rechnen);
  elAnf.addEventListener('input', rechnen);

  zeilenBauen();
  rechnen();
})();
