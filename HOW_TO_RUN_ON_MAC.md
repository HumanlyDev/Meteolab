# How to Run Meteolab on a MacBook

**Requirements:** macOS with an active internet connection (for live Open-Meteo weather data and map tiles). No installation or build step is needed.

---

## Recommended Way (Full Features via Local Server)

Running via `localhost` ensures live weather data, GPS location, PWA installability, search, and map tiles all work properly.

1. **Unzip or clone the `Meteolab` folder** onto your Desktop or Documents.
2. **Open Terminal:**
   - Press **Command (`⌘`) + Space**, type **`Terminal`**, and press **Enter**.
3. **Go into the Meteolab folder:**
   - Type `cd ` (with a **space** after `cd`), then **drag and drop the `Meteolab` folder** from Finder directly into Terminal, and press **Enter**.
4. **Start the Meteolab local server:**
   - Paste or type this command and press **Enter**:
     ```bash
     python3 serve.py --open
     ```
   - *(It automatically opens `http://localhost:8765`, or the next free port if busy. You can also run `python3 -m http.server 8765`.)*
5. **When finished:**
   - Return to Terminal and press **Control (`^`) + C** to stop the server.

---

## Quick Controls Inside Meteolab v2

- **48-Hour Timeline (`Now` → `+48h`):** Drag the bottom slider, step `‹` / `›`, click **Play (`▶`)**, or switch playback speed (`1×` / `2×` / `4×`).
- **Top-Right Bar:**
  - **Map (`M`):** Show/hide the background map behind weather layers.
  - **Units (`U` / `°C`):** Cycle wind units (`kt`, `km/h`, `m/s`, `mph`, `Bf`) and switch `°C` / `°F`.
  - **`EN | ΕΛ`:** Switch instantly between English and Greek.
  - **`⚡` Extremes (`E`):** Jump to the warmest, coldest, windiest, or wettest station in Greece.
  - **`⇄` Compare (`C`):** View up to 4 locations side-by-side.
  - **Layers (`L`):** Jump to Greek regions, switch color fields (*Temp*, *Feels*, *Gusts*, *Humid*, *Fire*), toggle *Wind Barbs* & *Day/Night*, apply *Presets* (*Sailing*, *Storm*, *Fire*), measure distances, or save a PNG snapshot.
  - **`?` Guide:** Open the in-app Greek Winds guide and keyboard shortcuts.
- **Inspect Any Point:** Click any of the 64 stations or anywhere on the map to explore **Overview** (Dew Point, Wet-Bulb, Cloud Base, Fire Risk, Air Quality/Saharan Dust, Marine Waves, Activity Scores), **48h Interactive Chart**, and **7-Day & Astronomy**.
- **Search (`/`):** Search in English, Greek, or Greeklish (e.g., *DES*, *Αθήνα*, *athina*), or paste coordinates like `37.8292, 23.8819`.

---

## Alternative (If `python3` Prompts to Install Developer Tools)

You can still right-click **`index.html` → Open With → Google Chrome (or Safari)** directly (all weather, search, charts, and offline Demo Mode work; browser GPS and PWA require `localhost`).
