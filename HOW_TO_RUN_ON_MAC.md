# How to Run Meteolab on a MacBook

**Requirements:** macOS with an active internet connection (for live Open-Meteo weather data and map tiles). No installation or build step is needed.

---

## Recommended Way (Full Features via Local Server)

Running via `localhost` ensures live weather data, search, map tiles, and location features all work properly.

1. **Unzip the folder** (if sent as a `.zip` file) so you have the `Meteolab` folder on your Desktop or in Downloads.
2. **Open Terminal:**
   - Press **Command (`⌘`) + Space**, type **`Terminal`**, and press **Enter**.
3. **Go into the Meteolab folder:**
   - Type `cd ` (make sure there is a **space** after `cd`), then **drag and drop the `Meteolab` folder** from Finder directly into the Terminal window, and press **Enter**.
4. **Start the local web server:**
   - Paste or type this command and press **Enter**:
     ```bash
     python3 -m http.server 8765
     ```
   - *(Note: If port `8765` is busy, use `python3 -m http.server 8080` and open `http://localhost:8080` instead.)*
5. **Open in Safari or Chrome:**
   - Go to **`http://localhost:8765`** in your browser.
6. **When finished:**
   - Return to Terminal and press **Control (`^`) + C** to stop the server.

---

## Quick Controls Inside Meteolab

- **Timeline (`Now` → `+24h`):** Drag the bottom slider or click **Play (`▶`)** to view hourly weather changes over the next 24 hours.
- **Top-Right Bar:**
  - **Map:** Show/hide the background map behind weather layers.
  - **`kt | km/h`:** Switch wind speed units between knots and km/h.
  - **Layers:** Toggle **Temperature**, **Wind**, **Clouds**, **Rain**, **Pressure** (isobars), and **Stations**, switch **Clean / Street / Sat** map styles, or switch **Dark / Light** mode.
- **Inspect Any Point:** Click any station dot or anywhere on the map to see temperature, wind speed/direction, gusts, humidity, air pressure (`hPa`), cloud cover (`%`), and rain (`mm/h`).
- **Search:** Type any city, place, or school (e.g., *DES School*) in the top-left search box.

---

## Alternative (If `python3` Prompts to Install Developer Tools)

If your Mac does not have `python3` set up yet and pops up a developer tools prompt, you can instead:
- **Right-click `index.html` → Open With → Google Chrome (or Safari)** directly (most features work, though browser GPS location may require `localhost`).
