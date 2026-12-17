(function (global) {
  'use strict';

  const COMPASS_EN = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

  const STRINGS = {
    en: {
      appTitle: 'Meteolab — Greece',
      map: 'Map',
      layers: 'Layers',
      extremes: 'Extremes',
      compare: 'Compare',
      help: 'Guide',
      searchPlaceholder: 'Meteolab · Search Greece, school, coords…',
      recentSearches: 'Recent searches',
      favorites: 'Favorites',
      clearHistory: 'Clear',
      goToCoords: 'Go to coordinates',
      noMatches: 'No matching places found',
      searching: 'Searching places…',

      fieldTemp: 'Temp',
      fieldFeels: 'Feels',
      fieldGusts: 'Gusts',
      fieldHumidity: 'Humid',
      fieldFire: 'Fire',
      fieldOff: 'Off',
      wind: 'Wind',
      barbs: 'Wind Barbs',
      clouds: 'Clouds',
      rain: 'Rain',
      pressure: 'Pressure',
      terminator: 'Day/Night',
      stations: 'Stations',
      probe: 'Cursor Probe',

      clean: 'Clean',
      street: 'Street',
      topo: 'Topo',
      satellite: 'Sat',

      presetDefault: 'Default',
      presetSailing: 'Sailing',
      presetStorm: 'Storm',
      presetFire: 'Fire',
      presetMinimal: 'Minimal',

      regionGreece: 'Greece',
      regionAttica: 'Attica',
      regionAegean: 'Aegean',
      regionCrete: 'Crete',
      regionIonian: 'Ionian',
      regionNorth: 'North',

      secRegions: 'Regions',
      secMapStyle: 'Map style',
      secPrimaryField: 'Color field',
      secOverlays: 'Weather layers',
      secPresets: 'Presets',
      secDisplay: 'Display & units',
      secTools: 'Tools',
      opacity: 'Opacity',
      badges: 'Stations',
      badgesAuto: 'Auto',
      badgesDots: 'Dots',
      badgesPills: 'Pills',
      density: 'Wind flow',
      densityLow: 'Low',
      densityNormal: 'Med',
      densityHigh: 'High',
      palette: 'Palette',
      paletteStandard: 'Std',
      paletteColorblind: 'Safe',
      pressureUnit: 'Pressure',
      distUnit: 'Distance',
      themeLabel: 'Theme',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeAuto: 'Auto',

      tabLayers: 'Layers',
      tabSettings: 'Settings',
      advancedLayers: 'More layers',
      moreScienceActivities: 'Science & Activities',
      legendTitle: 'Key',
      tempUnitLabel: 'Temperature',
      windUnitLabel: 'Wind',
      zenModeBtn: 'Zen Mode',
      fullscreenBtn: 'Fullscreen',

      pinOnMap: 'Pin on map',
      clickMapToPin: 'Click map…',
      measure: 'Measure',
      snapshot: 'Save PNG',
      demoMode: 'Demo',
      live: 'Live',
      updating: 'Updating…',
      offline: 'Offline',
      demoStatus: 'Demo · Meltemi',
      forecast: 'Forecast',
      now: 'Now',

      tabOverview: 'Now',
      tabChart: '48h',
      tabDaily: '7-Day',
      feelsLike: 'Feels like',
      windSpeed: 'Wind',
      gusts: 'Gusts',
      humidity: 'Humidity',
      dewPoint: 'Dew point',
      wetBulb: 'Wet-bulb',
      pressureMsl: 'Pressure',
      cloudCover: 'Clouds',
      cloudBase: 'Cloud base',
      freezingLevel: '0°C level',
      rainRate: 'Rain',
      uvIndex: 'UV index',
      fireRisk: 'Fire risk',
      aqiLabel: 'Air quality',
      saharanDust: 'Saharan dust',
      waves: 'Waves',
      wavePeriod: 'Wave period',
      seaTemp: 'Sea temp',
      sunrise: 'Sunrise',
      sunset: 'Sunset',
      goldenHour: 'Golden hr',
      daylight: 'Daylight',
      moonPhase: 'Moon',
      nearestStation: 'Nearest station',
      pointTitle: 'Map Point',
      yourLocation: 'Your GPS Location',
      pinnedLocation: 'Pinned Location',
      loadingWeather: 'Loading weather…',
      dragToAdjust: 'Drag blue pin to adjust',
      removePin: 'Remove pin',
      gpsEstimate: 'Browser estimate ({acc}). Drag the blue pin to adjust.',

      actSchool: 'School Recess',
      actSailing: 'Sailing / Sea',
      actBeach: 'Beach',
      actOutdoor: 'Hiking / Outdoor',
      actStargazing: 'Stargazing',
      clothingTip: 'Wear',
      jumpPeakWind: 'Peak wind ({val} at {off})',
      jumpRain: 'Rain ({off})',

      ratingGreat: 'Ideal',
      ratingGood: 'Good',
      ratingFair: 'Fair',
      ratingCaution: 'Caution',
      ratingPoor: 'Poor',

      dpCrisp: 'Crisp',
      dpComfortable: 'Comfortable',
      dpHumid: 'Humid',
      dpMuggy: 'Muggy',
      dpOppressive: 'Oppressive',

      tendRising: 'Rising',
      tendFalling: 'Falling',
      tendSteady: 'Steady',

      fire1: 'Low',
      fire2: 'Moderate',
      fire3: 'High',
      fire4: 'Very High',
      fire5: 'Extreme',

      hazGale: 'Gale / Strong Gusts',
      hazHeat: 'Heat Stress',
      hazRain: 'Heavy Rain / Storm',
      hazFrost: 'Frost / Snow Risk',
      hazDust: 'Saharan Dust',

      wmo0: 'Clear Sky',
      wmo1: 'Mainly Clear',
      wmo2: 'Partly Cloudy',
      wmo3: 'Overcast',
      wmo45: 'Fog / Mist',
      wmo51: 'Drizzle',
      wmo61: 'Rain',
      wmo71: 'Snow',
      wmo95: 'Thunderstorm',
      wmoUnknown: 'Code {code}',

      bf0: 'Calm',
      bf1: 'Light Air',
      bf2: 'Light Breeze',
      bf3: 'Gentle Breeze',
      bf4: 'Moderate Breeze',
      bf5: 'Fresh Breeze',
      bf6: 'Strong Breeze',
      bf7: 'Near Gale',
      bf8: 'Gale',
      bf9: 'Strong Gale',
      bf10: 'Storm',
      bf11: 'Violent Storm',
      bf12: 'Hurricane Force',

      moonNew: 'New Moon',
      moonWaxCres: 'Waxing Crescent',
      moonFirstQ: 'First Quarter',
      moonWaxGib: 'Waxing Gibbous',
      moonFull: 'Full Moon',
      moonWanGib: 'Waning Gibbous',
      moonThirdQ: 'Last Quarter',
      moonWanCres: 'Waning Crescent',

      copySummary: 'Copy',
      exportCsv: 'CSV',
      shareLink: 'Share',
      printBriefing: 'Print',
      copiedMsg: 'Weather summary copied to clipboard.',
      csvExported: '48-hour forecast CSV downloaded.',
      linkCopied: 'Shareable view link copied to clipboard.',
      snapshotSaved: 'Map snapshot PNG saved.',
      addToCompare: 'Compare',
      inCompare: 'In compare',
      compareTitle: 'Side-by-Side Compare',
      compareEmpty: 'Click Compare on any station or map point to compare up to 4 locations.',
      clearAll: 'Clear all',
      extremesTitle: 'Greece Extremes',
      warmest: 'Warmest',
      coldest: 'Coldest',
      windiest: 'Windiest',
      wettest: 'Wettest',
      measurePrompt: 'Click start point on map, then end point to measure distance.',
      measureResult: '{dist} · Bearing {bearing}° {comp} (click Measure or Esc to clear)',
      zenExit: 'Exit Zen (Z)',
      ctxInspect: 'Inspect weather here',
      ctxPin: 'Move my pin here',
      ctxCompare: 'Add to compare',
      ctxMeasure: 'Measure distance from here',
      ctxCopyCoords: 'Copy coordinates',
      coordsCopied: 'Coordinates copied: {coords}',
      offlineDemoBtn: 'Demo Mode',
      retryBtn: 'Retry',
      offlineNotice: 'Live Open-Meteo unreachable — try Demo Mode or Retry.',
      cachedNotice: 'Showing saved weather snapshot ({age}). Refreshing…',

      chartTempFeels: 'Temp & Feels',
      chartWindGusts: 'Wind & Gusts',
      chartRainClouds: 'Rain & Clouds',
      chartPressure: 'Pressure',
      chartScrubHint: 'Click or drag chart to scrub map hour',

      helpTitle: 'Meteolab — Guide & Shortcuts',
      helpTabOverview: 'Overview',
      helpTabScience: 'Greek Winds & Lab',
      helpTabShortcuts: 'Shortcuts',
      helpOverviewHtml:
        '<p><strong>Meteolab</strong> is an interactive meteorological observatory for Greece powered by live Open-Meteo forecasts across a 168-point atmospheric lattice and 64 Greek weather stations.</p>' +
        '<ul><li><strong>48h Timeline:</strong> Scrub or play hour-by-hour forecasts at 1×, 2×, or 4× speed.</li>' +
        '<li><strong>6 Color Fields:</strong> Switch between Temperature, Feels-Like, Wind Gusts, Humidity, and Greek Fire Weather Risk.</li>' +
        '<li><strong>Deep Point Lab:</strong> Click any place, school, or sea point for Dew Point, Wet-Bulb, Cloud Base, Air Quality/Saharan Dust, Marine Wave height, 48h Meteogram, and 7-day Astronomy.</li></ul>',
      helpScienceHtml:
        '<ul><li><strong>Meltemi:</strong> Dry, brisk N–NE Aegean summer wind driven by high Balkan pressure and an Anatolian thermal low.</li>' +
        '<li><strong>Vardaris:</strong> Cold, dry NW–NNW wind funneling down the Axios/Vardar valley into Thessaloniki.</li>' +
        '<li><strong>Livas:</strong> Hot, dry SW fohn wind raising summer temperatures sharply.</li>' +
        '<li><strong>Dew Point & Wet-Bulb:</strong> Psychrometric indicators of atmospheric moisture and heat stress.</li>' +
        '<li><strong>LCL Cloud Base:</strong> Estimated cumulus base height via 125 × (T − Td) meters.</li></ul>',
      helpShortcutsHtml:
        '<div class="shortcut-grid">' +
        '<div><kbd>/</kbd> Focus search</div><div><kbd>Space</kbd> Play / pause timeline</div>' +
        '<div><kbd>←</kbd> <kbd>→</kbd> Step ±1h (±6h Shift)</div><div><kbd>0</kbd> / <kbd>N</kbd> Jump to Now</div>' +
        '<div><kbd>1</kbd>–<kbd>6</kbd> Switch color field</div><div><kbd>M</kbd> Toggle map background</div>' +
        '<div><kbd>U</kbd> Cycle wind units</div><div><kbd>D</kbd> Cycle Light/Dark/Auto</div>' +
        '<div><kbd>G</kbd> Reset view to Greece</div><div><kbd>L</kbd> Toggle Layers menu</div>' +
        '<div><kbd>E</kbd> Greece Extremes</div><div><kbd>C</kbd> Compare drawer</div>' +
        '<div><kbd>Z</kbd> Zen mode</div><div><kbd>Esc</kbd> Close active overlay</div>' +
        '</div>'
    }
  };

  function t(keyOrLang, varsOrKey, maybeVars) {
    let key = keyOrLang;
    let vars = varsOrKey;
    if (keyOrLang === 'en' && typeof varsOrKey === 'string') {
      key = varsOrKey;
      vars = maybeVars;
    }
    let str = STRINGS.en[key];
    if (str == null) return key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
      });
    }
    return str;
  }

  function compass(degOrLang, maybeDeg) {
    const deg = typeof degOrLang === 'string' ? maybeDeg : degOrLang;
    if (deg == null || Number.isNaN(deg)) return '--';
    const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
    return COMPASS_EN[idx];
  }

  global.METEOLAB_I18N = {
    STRINGS,
    COMPASS_EN,
    t,
    compass
  };
})(window);
