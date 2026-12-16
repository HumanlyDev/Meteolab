# Meteolab — Greece Weather Observatory

An interactive, zero-build meteorological observatory and scientific weather lab for Greece powered by live [Open-Meteo](https://open-meteo.com/) forecasts, air quality, marine wave data, and custom HTML5 canvas visualization layers.

See [IMPROVEMENTS.md](IMPROVEMENTS.md) for the full catalog of **100 implemented features and improvements**.

---

## Architecture (Zero-Build, `file://` & `localhost` Compatible)

All scripts load via classic `<script defer>` tags in `index.html` (no bundler or ES module server required):

1. **`i18n.js`** (`window.METEOLAB_I18N`) — Bilingual English (`en`) / Greek (`el`) dictionary, compass bearings, and Greek/Greeklish transliteration.
2. **`science.js`** (`window.METEOLAB_SCIENCE`) — Psychrometrics (Magnus-Tetens dew point, Stull wet-bulb, LCL cloud base), Greek Fire Risk Index (1–5), Greek wind regimes (*Meltemi*, *Vardaris*, *Livas*, *Notias*, *Maistros*), NOAA solar/lunar astronomy, activity scores, and glossary.
3. **`data.js`** (`window.METEOLAB_DATA`) — 64 Greek weather stations, 85+ curated landmarks/schools/marinas/beaches/peaks, pre-computed typed-array color LUTs, bilinear + temporal interpolation, multi-unit formatters, and offline Meltemi demo data generator.
4. **`app.js`** — Leaflet map orchestration, adaptive scalar canvases, zero-GC typed-array wind particles, wind barbs, pressure isobars with 3h tendency, solar terminator, 48h SVG meteogram, 7-day forecast, compare drawer, extremes leaderboard, and PNG/CSV/link export.

Supporting files:
- **`index.html` / `styles.css`** — Glassmorphic responsive UI (desktop, mobile bottom-sheet, Zen mode, print briefing).
- **`icon.svg` / `manifest.webmanifest` / `sw.js`** — Installable PWA assets with network-first caching.
- **`serve.py` / `serve.ps1`** — Zero-dependency local development servers for macOS, Linux, and Windows.
- **`tests/verify_meteolab.py`** — Automated structural, i18n, bounds, and HTTP verification suite.

---

## Running Locally

### macOS / Linux
```bash
python3 serve.py --open
```

### Windows (PowerShell)
```powershell
.\serve.ps1 -Open
```
*(Or `python serve.py --open`)*

---

## Running Verification Tests

```bash
python tests/verify_meteolab.py
```

---

## Collaborator Workflow (`HumanlyDev` & `bdycounter-sudo`)

1. Pull latest changes before starting work:
   ```bash
   git pull origin main
   ```
2. Edit files directly — `serve.py` and `serve.ps1` send `Cache-Control: no-cache`, and `sw.js` uses a network-first strategy so browser reloads always reflect your edits immediately.
3. Run `python tests/verify_meteolab.py` to confirm DOM IDs, EN/EL key parity, and HTTP serving before committing.
4. Commit and push:
   ```bash
   git add .
   git commit -m "Describe your change"
   git push origin main
   ```
