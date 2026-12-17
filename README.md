# Meteolab — Greece

A live interactive weather map and science lab for Greece — **no installs, no build step, and no API keys needed.**

---

## Quick Start

### 1. Get the files
Clone with Git:
```bash
git clone https://github.com/HumanlyDev/Meteolab.git
cd Meteolab
```
*(Or click **Code → Download ZIP** on GitHub and unzip it.)*

### 2. Run it
- **Windows (PowerShell):** Open the folder in PowerShell and run:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\serve.ps1 -Open
  ```
- **Mac / Linux (Terminal):** Open the folder in Terminal and run:
  ```bash
  python3 serve.py --open
  ```
- **Fastest (no terminal):** Double-click `index.html` to open it straight in your browser *(everything works except browser GPS and PWA install, which need the local server above).*

Press `Ctrl + C` in the terminal whenever you want to stop the server.

---

## What You Can Do

- **48-Hour Live Forecast:** Drag the bottom slider or press `Space` to animate temperature, wind, clouds, rain, pressure isobars, and fire risk.
- **Click Anywhere:** Click any of the 64 Greek stations or any spot on the map for **Overview** metrics, a scrubbable **48h Chart**, **7-Day & Astronomy**, air quality/dust, and sea waves.
- **Search (`/`):** Search cities, islands, schools (e.g. `DES`), Greek names (`Αθήνα`), or paste coordinates (`37.8292, 23.8819`).
- **Quick Controls:** Switch wind/temp units (`kt`/`km/h`, `°C`/`°F`), toggle English/Greek (`EN`/`ΕΛ`), open **Layers**, **Extremes (`⚡`)**, **Compare (`⇄`)**, or press `?` for shortcuts.
- **Offline Demo:** No internet? Open **Layers → Demo** to try the full app with a built-in Meltemi dataset.

---

## Host Online for Free (Optional)

Go to **Settings → Pages** on GitHub, set **Source** to **Deploy from a branch** (`main` / `(root)`), and click **Save**. Your live site will appear at `https://humanlydev.github.io/Meteolab/`.

---

## Quick Tips & Docs

- **Port already in use?** Both servers auto-pick the next free port, or pass `--port 9000` / `-Port 9000`.
- **Changes not showing?** Hard-refresh with `Ctrl + Shift + R` (Windows) or `⌘ + Shift + R` (Mac).
- **Run tests:** `python tests/verify_meteolab.py`
- **More docs:** [IMPROVEMENTS.md](IMPROVEMENTS.md) (all 100 features) · [HOW_TO_RUN_ON_MAC.md](HOW_TO_RUN_ON_MAC.md) (MacBook guide)
