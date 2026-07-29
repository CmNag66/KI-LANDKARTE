# KI-Token-Rechner · Synnous Consulting GmbH

Statische Web-App, die abschätzt, wie viele Tokens ein Prompt verbraucht und was er bei
verschiedenen Sprachmodellen pro Anfrage und pro Monat kostet.

## Funktionen

- **Token-Schätzung** aus dem eingegebenen Text (Mittelwert aus `Zeichen ÷ 4` und `Wörter × 1,35`)
- **Modell-Tabelle** mit frei editierbaren Preisen (€ je 1 Mio. Tokens), Zeilen lassen sich
  hinzufügen, löschen und auf die Standardwerte zurücksetzen
- **Kosten pro Anfrage und pro Monat** je Modell, inklusive Hervorhebung des günstigsten Modells
- **Export**: CSV für Excel (mit BOM, Semikolon-getrennt), Ergebnis in die Zwischenablage,
  druckoptimierte Ansicht
- **Speichern** der Eingaben im `localStorage` des Browsers

Die Anwendung läuft vollständig im Browser. Es werden keine Daten an einen Server gesendet.

## Struktur

```
index.html          Seitengerüst
assets/styles.css   Gestaltung (inkl. Druck- und Mobil-Layout)
assets/fonts.css    @font-face-Regeln
assets/fonts/       Inter und Roboto, selbst gehostet
assets/app.js       Berechnung, Tabelle, Export
assets/logo.png     Synnous-Logo
assets/favicon.svg  Favicon
vercel.json         Clean URLs, Cache- und Security-Header
```

Kein Build-Schritt, keine Abhängigkeiten.

## Lokal öffnen

`index.html` direkt im Browser öffnen — oder für absolute Pfade wie in Produktion:

```bash
npx serve .
```

## Deployment auf Vercel

Das Repository ist auf Vercel als **statisches Projekt** angelegt:

- Framework Preset: **Other**
- Build Command: *(leer)*
- Output Directory: *(leer / Repo-Wurzel)*

Jeder Push auf `main` erzeugt ein Production-Deployment, jeder Branch eine Preview-URL.

## Preise

Die hinterlegten Modellpreise sind Richtwerte und ändern sich regelmäßig. Sie lassen sich in
der Tabelle direkt anpassen; `Preise zurücksetzen` stellt die Ausgangswerte wieder her.

## Design

Gestaltung an [synnous.de](https://synnous.de) angelehnt — Farben und Maße wurden direkt
von der Website übernommen:

| Rolle | Wert |
| --- | --- |
| Überschriften | `#05173D` |
| Kopfbalken | `#012F42` |
| Akzent (Buttons) | `#0396C2`, Hover `#0170B9` |
| Fläche hell | `#E9F5FA` |
| Fließtext | `#4B4F58`, gedämpft `#69727D` |
| Seitenhintergrund | `#F9FAFA` |

Schriften: **Inter** (Überschriften, Buttons) und **Roboto** (Fließtext) — beide unter
`assets/fonts/` selbst gehostet, damit keine Anfragen an Google-Server gehen. Nur
Latin-Subset, zusammen rund 90 KB.
