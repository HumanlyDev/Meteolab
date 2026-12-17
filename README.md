# Meteolab — Greece Weather Observatory

An interactive, zero-build meteorological observatory and scientific weather lab for Greece powered by live [Open-Meteo](https://open-meteo.com/) forecasts, air quality, marine wave data, and custom HTML5 canvas visualization layers.

**Zero build tools, zero npm install, and zero API keys required** — just open it locally or host it on GitHub Pages.

- See [IMPROVEMENTS.md](IMPROVEMENTS.md) for the full catalog of **100 implemented features and improvements**.
- See [HOW_TO_RUN_ON_MAC.md](HOW_TO_RUN_ON_MAC.md) for a MacBook-specific walkthrough.

---

## Step 1 — Get the Files

Choose either option:

- **Option A: Clone with Git**
  ```bash
  git clone https://github.com/HumanlyDev/Meteolab.git
  cd Meteolab
  ```
- **Option B: Download ZIP (No Git needed)**
  1. On https://github.com/HumanlyDev/Meteolab, click the green **`<> Code`** button → **Download ZIP**.
  2. Unzip the folder to your Desktop or Documents and open it.

---

## Step 2 — Run It Locally (Pick Your Method)

Running on `localhost` enables **all** features (live Open-Meteo data, browser GPS location, PWA installability, and service worker offline caching).

### Option A: Windows (PowerShell — nothing extra to install)
1. Open **PowerShell** inside the `Meteolab` folder (Shift + Right-click inside the folder → **Open PowerShell window here** / **Open in Terminal**).
2. Run:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\serve.ps1 -Open
   ```
   *(If your PowerShell policy already allows local scripts, you can run `.\serve.ps1 -Open` directly.)*
3. Your browser will open **`http://localhost:8080`** (or the next free port automatically). Press `Ctrl + C` in PowerShell to stop.

### Option B: macOS / Linux (Python 3)
1. Open **Terminal** (`⌘ + Space` → `Terminal`).
2. Navigate into the folder (type `cd ` with a trailing space, drag the `Meteolab` folder into Terminal, and press `Enter`).
3. Run:
   ```bash
   python3 serve.py --open
   ```
   *(Also works on Windows if Python 3 is installed: `python serve.py --open`.)*
4. Your browser will open **`http://localhost:8765`** (or the next free port automatically). Press `Ctrl + C` to stop.

### Option C: Instant Open (No Terminal)
Right-click **`index.html` → Open With → Google Chrome / Safari / Edge**.
> **Note:** Maps, weather layers, search, charts, and offline Demo Mode all work directly via `file://`, while **browser GPS location** and **PWA app installation** require `localhost` (Option A or B) or HTTPS.

---

## Optional — Host Live for Free on GitHub Pages

You can publish Meteolab to a live HTTPS URL directly from this repository:

1. Open **Settings → Pages** on https://github.com/HumanlyDev/Meteolab/settings/pages.
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
4. After ~1 minute, your live site will be available at **`https://humanlydev.github.io/Meteolab/`**.

---

## How to Use Meteolab

1. **Search Anywhere in Greece (`/`)**:
   - Type any Greek city, island, marina, mountain, airport, or school in English, Greek, or Greeklish (e.g. `DES`, `Αθήνα`, `athina`, `Santorini`), or paste coordinates like `37.8292, 23.8819`.
   - Use the **Favorites bar** directly under the search box for one-click jumps.
2. **Inspect Any Station or Map Point**:
   - Click any of the **64 weather stations** or click **anywhere on the map** (land or sea) to open the 3-tab Detail Card:
     - **Overview:** Feels-Like, Wind & Gusts (with Beaufort), Dew Point, Wet-Bulb, LCL Cloud Base, 3-hour Pressure Tendency, Fire Risk (1–5), Air Quality & Saharan Dust, Marine Wave Height & Sea Temp, Named Greek Wind Regimes (*Meltemi*, *Vardaris*, *Livas*, *Notias*, *Maistros*), and Activity Scores (*School Recess*, *Sailing*, *Beach*, *Hiking*, *Stargazing*).
     - **48h Chart:** Interactive SVG meteogram (*Temp & Feels*, *Wind & Gusts*, *Rain & Clouds*, *Pressure*) — click or drag across the chart to scrub the map hour!
     - **7-Day & Astro:** 7-day thermal range bars plus Sunrise, Sunset, Golden Hour, Daylight duration, and Moon Phase.
3. **Top-Right Quick Controls**:
   - **Map (`M`):** Show or hide the background map tiles behind the weather layers.
   - **Wind & Temp Units (`U` / `°C`):** Cycle wind units (`kt`, `km/h`, `m/s`, `mph`, `Bf`) and toggle `°C` / `°F`.
   - **`EN` / `ΕΛ`:** Switch instantly between English and Greek.
   - **`⚡` Extremes (`E`):** Jump straight to the warmest, coldest, windiest, and wettest stations in Greece.
   - **`⇄` Compare (`C`):** Compare up to 4 locations side-by-side.
   - **`Layers` (`L`):** Jump to Greek regions, switch color fields (*Temp*, *Feels*, *Gusts*, *Humid*, *Fire*), toggle *Wind Barbs* & *Day/Night Terminator*, apply presets (*Sailing*, *Storm*, *Fire*), measure distances, switch *Light / Dark / Auto* theme, or export a **PNG Snapshot**.
   - **`?` Guide:** Open the in-app Greek Winds guide and full keyboard shortcut reference.
4. **48-Hour Timeline (`Now` → `+48h`)**:
   - Press `Space` to play/pause, click `‹` / `›` (or `←` / `→`) to step hour-by-hour, and click `1×` to cycle `1× / 2× / 4×` playback speed.
5. **Works Offline (Demo Mode)**:
   - No internet connection? Open **Layers → Demo** (or click **Demo Mode** on the offline banner) to load a realistic 49-hour Aegean Meltemi dataset.

---

## Troubleshooting

| Issue | Fix |
| :--- | :--- |
| **PowerShell says running scripts is disabled** | Use `powershell -ExecutionPolicy Bypass -File .\serve.ps1 -Open` (already bypasses for that one run). |
| **Port `8765` or `8080` is already in use** | Both `serve.py` and `serve.ps1` automatically try the next 10 ports, or pass a custom port: `python3 serve.py --port 9000` / `.\serve.ps1 -Port 9000`. |
| **Browser GPS location does not work** | Browsers block geolocation on `file://` URLs. Serve via `localhost` (`serve.py` or `serve.ps1`) or GitHub Pages HTTPS. |
| **"Could not load live Open-Meteo data" / Offline** | Check your internet connection and click **Retry**, or click **Demo Mode** to explore the full UI offline. |
| **Edited code isn't showing after refresh** | Both local servers send `Cache-Control: no-cache` and `sw.js` is network-first; do a hard reload (`Ctrl + Shift + R` on Windows, `⌘ + Shift + R` on Mac). |

---

## Project Files

| File | Purpose |
| :--- | :--- |
| `index.html` / `styles.css` | App shell and responsive glassmorphic UI (desktop, mobile bottom-sheet, Zen mode, print view) |
| `i18n.js` | Bilingual English / Greek dictionary, compass bearings, and Greeklish search transliteration |
| `science.js` | Psychrometrics, Greek Fire Risk, named wind regimes, NOAA solar/lunar astronomy, advisories |
| `data.js` | 64 Greek weather stations, 85+ curated places, typed-array color LUTs, unit converters, Demo generator |
| `app.js` | Leaflet map controller, adaptive scalar canvases, wind particles, wind barbs, isobars, 48h SVG chart |
| `icon.svg` / `manifest.webmanifest` / `sw.js` | Installable PWA icon, manifest, and network-first service worker |
| `serve.py` / `serve.ps1` | Zero-dependency local HTTP servers for macOS/Linux and Windows |
| `tests/verify_meteolab.py` | Automated test suite verifying files, DOM IDs, i18n parity, station bounds, and HTTP serving |

---

## Verification & Contributing

Before committing changes, run the verification suite:

```bash
python tests/verify_meteolab.py
```

Standard collaborator workflow:

```bash
git pull origin main
# make your edits and run python tests/verify_meteolab.py
git add .
git commit -m "Describe your change"
git push origin main
```
