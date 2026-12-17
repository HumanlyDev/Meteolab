(function (global) {
  'use strict';

  const COMPASS_EN = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const COMPASS_EL = ['Β', 'ΒΒΑ', 'ΒΑ', 'ΑΒΑ', 'Α', 'ΑΝΑ', 'ΝΑ', 'ΝΝΑ', 'Ν', 'ΝΝΔ', 'ΝΔ', 'ΔΝΔ', 'Δ', 'ΔΒΔ', 'ΒΔ', 'ΒΒΔ'];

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
      languageLabel: 'Language',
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
      compareEmpty: 'Click ⇄ on any station or map point to compare up to 4 locations.',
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
        '<ul><li><strong>Meltemi (Μελτέμι):</strong> Dry, brisk N–NE Aegean summer wind driven by high Balkan pressure and an Anatolian thermal low.</li>' +
        '<li><strong>Vardaris (Βαρδάρης):</strong> Cold, dry NW–NNW wind funneling down the Axios/Vardar valley into Thessaloniki.</li>' +
        '<li><strong>Livas (Λίβας):</strong> Hot, dry SW föhn wind raising summer temperatures sharply.</li>' +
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
    },

    el: {
      appTitle: 'Meteolab — Ελλάδα',
      map: 'Χάρτης',
      layers: 'Επίπεδα',
      extremes: 'Άκρα',
      compare: 'Σύγκριση',
      help: 'Οδηγός',
      searchPlaceholder: 'Meteolab · Αναζήτηση Ελλάδας, σχολείου, συντ.…',
      recentSearches: 'Πρόσφατες αναζητήσεις',
      favorites: 'Αγαπημένα',
      clearHistory: 'Καθαρισμός',
      goToCoords: 'Μετάβαση σε συντεταγμένες',
      noMatches: 'Δεν βρέθηκαν τοποθεσίες',
      searching: 'Αναζήτηση…',

      fieldTemp: 'Θερμ.',
      fieldFeels: 'Αίσθηση',
      fieldGusts: 'Ριπές',
      fieldHumidity: 'Υγρασία',
      fieldFire: 'Πυρκαγιά',
      fieldOff: 'Κλειστό',
      wind: 'Άνεμος',
      barbs: 'Βέλη Ανέμου',
      clouds: 'Νέφωση',
      rain: 'Βροχή',
      pressure: 'Πίεση',
      terminator: 'Ημέρα/Νύχτα',
      stations: 'Σταθμοί',
      probe: 'Δείκτης Χάρτη',

      clean: 'Καθαρός',
      street: 'Οδοί',
      topo: 'Τοπογρ.',
      satellite: 'Δορυφ.',

      presetDefault: 'Προεπιλογή',
      presetSailing: 'Ναυτιλία',
      presetStorm: 'Καταιγίδα',
      presetFire: 'Πυρκαγιά',
      presetMinimal: 'Λιτό',

      regionGreece: 'Ελλάδα',
      regionAttica: 'Αττική',
      regionAegean: 'Αιγαίο',
      regionCrete: 'Κρήτη',
      regionIonian: 'Ιόνιο',
      regionNorth: 'Βόρεια',

      secRegions: 'Περιοχές',
      secMapStyle: 'Στυλ χάρτη',
      secPrimaryField: 'Χρωματικό πεδίο',
      secOverlays: 'Επίπεδα καιρού',
      secPresets: 'Προφίλ',
      secDisplay: 'Εμφάνιση & μονάδες',
      secTools: 'Εργαλεία',
      opacity: 'Διαφάνεια',
      badges: 'Σταθμοί',
      badgesAuto: 'Αυτόμ.',
      badgesDots: 'Κουκκ.',
      badgesPills: 'Κάρτες',
      density: 'Ροή ανέμου',
      densityLow: 'Χαμ.',
      densityNormal: 'Μέσ.',
      densityHigh: 'Υψηλ.',
      palette: 'Παλέτα',
      paletteStandard: 'Καν.',
      paletteColorblind: 'Ασφ.',
      pressureUnit: 'Πίεση',
      distUnit: 'Απόσταση',
      themeLabel: 'Θέμα',
      themeLight: 'Φωτεινό',
      themeDark: 'Σκοτεινό',
      themeAuto: 'Αυτόμ.',

      tabLayers: 'Επίπεδα',
      tabSettings: 'Ρυθμίσεις',
      advancedLayers: 'Περισσότερα επίπεδα',
      moreScienceActivities: 'Επιστήμη & Δραστηριότητες',
      legendTitle: 'Υπόμνημα',
      languageLabel: 'Γλώσσα',
      tempUnitLabel: 'Θερμοκρασία',
      windUnitLabel: 'Άνεμος',
      zenModeBtn: 'Λειτ. Zen',
      fullscreenBtn: 'Πλήρης οθόνη',

      pinOnMap: 'Καρφίτσα',
      clickMapToPin: 'Κλικ στον χάρτη…',
      measure: 'Μέτρηση',
      snapshot: 'Αποθ. PNG',
      demoMode: 'Επίδειξη',
      live: 'Ζωντανά',
      updating: 'Ενημέρωση…',
      offline: 'Εκτός σύνδεσης',
      demoStatus: 'Επίδειξη · Μελτέμι',
      forecast: 'Πρόγνωση',
      now: 'Τώρα',

      tabOverview: 'Τώρα',
      tabChart: '48ω',
      tabDaily: '7 Ημ.',
      feelsLike: 'Αίσθηση',
      windSpeed: 'Άνεμος',
      gusts: 'Ριπές',
      humidity: 'Υγρασία',
      dewPoint: 'Σημείο δρόσου',
      wetBulb: 'Υγρός βολβός',
      pressureMsl: 'Πίεση',
      cloudCover: 'Νέφωση',
      cloudBase: 'Βάση νεφών',
      freezingLevel: 'Επίπεδο 0°C',
      rainRate: 'Βροχή',
      uvIndex: 'Δείκτης UV',
      fireRisk: 'Κίνδυνος πυρκαγιάς',
      aqiLabel: 'Ποιότητα αέρα',
      saharanDust: 'Σκόνη Σαχάρας',
      waves: 'Κύμα',
      wavePeriod: 'Περίοδος',
      seaTemp: 'Θερμ. θάλασσας',
      sunrise: 'Ανατολή',
      sunset: 'Δύση',
      goldenHour: 'Χρυσή ώρα',
      daylight: 'Διάρκεια ημέρας',
      moonPhase: 'Σελήνη',
      nearestStation: 'Πλησιέστερος σταθμός',
      pointTitle: 'Σημείο Χάρτη',
      yourLocation: 'Η τοποθεσία σας (GPS)',
      pinnedLocation: 'Καρφιτσωμένο σημείο',
      loadingWeather: 'Φόρτωση δεδομένων…',
      dragToAdjust: 'Σύρετε την μπλε καρφίτσα',
      removePin: 'Αφαίρεση',
      gpsEstimate: 'Εκτίμηση GPS ({acc}). Σύρετε την μπλε καρφίτσα για ακρίβεια.',

      actSchool: 'Διάλειμμα Σχολείου',
      actSailing: 'Ιστιοπλοΐα / Θάλασσα',
      actBeach: 'Παραλία',
      actOutdoor: 'Πεζοπορία / Ύπαιθρος',
      actStargazing: 'Αστροπαρατήρηση',
      clothingTip: 'Ένδυση',
      jumpPeakWind: 'Μέγ. άνεμος ({val} στις {off})',
      jumpRain: 'Βροχή ({off})',

      ratingGreat: 'Ιδανικό',
      ratingGood: 'Καλό',
      ratingFair: 'Μέτριο',
      ratingCaution: 'Προσοχή',
      ratingPoor: 'Δύσκολο',

      dpCrisp: 'Δροσερό',
      dpComfortable: 'Άνετο',
      dpHumid: 'Υγρό',
      dpMuggy: 'Αποπνικτικό',
      dpOppressive: 'Βαρύ',

      tendRising: 'Άνοδος',
      tendFalling: 'Πτώση',
      tendSteady: 'Σταθερή',

      fire1: 'Χαμηλός',
      fire2: 'Μέτριος',
      fire3: 'Υψηλός',
      fire4: 'Πολύ Υψηλός',
      fire5: 'Κατάσταση Συναγερμού',

      hazGale: 'Θυελλώδεις Άνεμοι / Ριπές',
      hazHeat: 'Θερμική Καταπόνηση',
      hazRain: 'Ισχυρή Βροχή / Καταιγίδα',
      hazFrost: 'Παγετός / Χιόνι',
      hazDust: 'Αφρικανική Σκόνη',

      wmo0: 'Αίθριος',
      wmo1: 'Κυρίως Αίθριος',
      wmo2: 'Λίγες Νεφώσεις',
      wmo3: 'Νεφελώδης',
      wmo45: 'Ομίχλη',
      wmo51: 'Ψεκάδες',
      wmo61: 'Βροχή',
      wmo71: 'Χιόνι',
      wmo95: 'Καταιγίδα',
      wmoUnknown: 'Κωδικός {code}',

      bf0: 'Άπνοια',
      bf1: 'Σχεδόν Άπνοια',
      bf2: 'Πολύ Ασθενής',
      bf3: 'Ασθενής',
      bf4: 'Μέτριος',
      bf5: 'Ισχυρός',
      bf6: 'Σφοδρός',
      bf7: 'Πολύ Σφοδρός',
      bf8: 'Θυελλώδης',
      bf9: 'Πολύ Θυελλώδης',
      bf10: 'Θύελλα',
      bf11: 'Ισχυρή Θύελλα',
      bf12: 'Τυφώνας',

      moonNew: 'Νέα Σελήνη',
      moonWaxCres: 'Αύξων Μηνίσκος',
      moonFirstQ: 'Πρώτο Τέταρτο',
      moonWaxGib: 'Αύξων Αμφίκυρτος',
      moonFull: 'Πανσέληνος',
      moonWanGib: 'Φθίνων Αμφίκυρτος',
      moonThirdQ: 'Τελευταίο Τέταρτο',
      moonWanCres: 'Φθίνων Μηνίσκος',

      copySummary: 'Αντιγραφή',
      exportCsv: 'CSV',
      shareLink: 'Κοινοπ.',
      printBriefing: 'Εκτύπωση',
      copiedMsg: 'Η σύνοψη καιρού αντιγράφηκε.',
      csvExported: 'Το αρχείο CSV 48 ωρών αποθηκεύτηκε.',
      linkCopied: 'Ο σύνδεσμος προβολής αντιγράφηκε.',
      snapshotSaved: 'Η εικόνα PNG του χάρτη αποθηκεύτηκε.',
      addToCompare: 'Σύγκριση',
      inCompare: 'Στη σύγκριση',
      compareTitle: 'Παράλληλη Σύγκριση',
      compareEmpty: 'Πατήστε ⇄ σε σταθμό ή σημείο χάρτη για σύγκριση έως 4 τοποθεσιών.',
      clearAll: 'Καθαρισμός',
      extremesTitle: 'Ακραίες Τιμές Ελλάδας',
      warmest: 'Θερμότερο',
      coldest: 'Ψυχρότερο',
      windiest: 'Μεγ. Άνεμος',
      wettest: 'Μεγ. Βροχή',
      measurePrompt: 'Κάντε κλικ στο σημείο εκκίνησης και μετά στο σημείο λήξης.',
      measureResult: '{dist} · Αζιμούθιο {bearing}° {comp} (Esc για ακύρωση)',
      zenExit: 'Έξοδος Zen (Z)',
      ctxInspect: 'Έλεγχος καιρού εδώ',
      ctxPin: 'Μετακίνηση καρφίτσας εδώ',
      ctxCompare: 'Προσθήκη στη σύγκριση',
      ctxMeasure: 'Μέτρηση απόστασης από εδώ',
      ctxCopyCoords: 'Αντιγραφή συντεταγμένων',
      coordsCopied: 'Αντιγράφηκαν: {coords}',
      offlineDemoBtn: 'Επίδειξη',
      retryBtn: 'Επανάληψη',
      offlineNotice: 'Αδύνατη σύνδεση με Open-Meteo — δοκιμάστε Επίδειξη ή Επανάληψη.',
      cachedNotice: 'Εμφάνιση αποθηκευμένης πρόγνωσης ({age}). Ανανέωση…',

      chartTempFeels: 'Θερμ. & Αίσθηση',
      chartWindGusts: 'Άνεμος & Ριπές',
      chartRainClouds: 'Βροχή & Νέφη',
      chartPressure: 'Πίεση',
      chartScrubHint: 'Κλικ ή σύρσιμο για αλλαγή ώρας στον χάρτη',

      helpTitle: 'Meteolab — Οδηγός & Συντομεύσεις',
      helpTabOverview: 'Επισκόπηση',
      helpTabScience: 'Ελληνικοί Άνεμοι',
      helpTabShortcuts: 'Συντομεύσεις',
      helpOverviewHtml:
        '<p>Το <strong>Meteolab</strong> είναι ένα διαδραστικό μετεωρολογικό εργαστήριο για την Ελλάδα με ζωντανά δεδομένα Open-Meteo σε πλέγμα 168 σημείων και 64 σταθμούς.</p>' +
        '<ul><li><strong>Χρονογραμμή 48ω:</strong> Δείτε ωριαία εξέλιξη με ταχύτητα 1×, 2× ή 4×.</li>' +
        '<li><strong>6 Πεδία Χρώματος:</strong> Θερμοκρασία, Αίσθηση, Ριπές, Υγρασία και Δείκτης Πυρκαγιάς.</li>' +
        '<li><strong>Ανάλυση Σημείου:</strong> Σημείο δρόσου, υγρός βολβός, βάση νεφών, σκόνη Σαχάρας, κυματισμός θάλασσας και αστρονομία.</li></ul>',
      helpScienceHtml:
        '<ul><li><strong>Μελτέμι:</strong> Ξηρός, δροσερός Β–ΒΑ καλοκαιρινός άνεμος στο Αιγαίο.</li>' +
        '<li><strong>Βαρδάρης:</strong> Ψυχρός, ξηρός ΒΔ άνεμος στη Θεσσαλονίκη και τον Θερμαϊκό.</li>' +
        '<li><strong>Λίβας:</strong> Θερμός, ξηρός ΝΔ άνεμος που ανεβάζει απότομα τη θερμοκρασία.</li>' +
        '<li><strong>Σημείο Δρόσου & Υγρός Βολβός:</strong> Δείκτες υγρασίας και θερμικής καταπόνησης.</li>' +
        '<li><strong>Βάση Νεφών (LCL):</strong> Εκτίμηση ύψους νεφών με 125 × (T − Td) μέτρα.</li></ul>',
      helpShortcutsHtml:
        '<div class="shortcut-grid">' +
        '<div><kbd>/</kbd> Αναζήτηση</div><div><kbd>Space</kbd> Αναπαραγωγή / παύση</div>' +
        '<div><kbd>←</kbd> <kbd>→</kbd> Βήμα ±1ω (±6ω Shift)</div><div><kbd>0</kbd> / <kbd>N</kbd> Επιστροφή στο Τώρα</div>' +
        '<div><kbd>1</kbd>–<kbd>6</kbd> Αλλαγή πεδίου</div><div><kbd>M</kbd> Εναλλαγή χάρτη</div>' +
        '<div><kbd>U</kbd> Μονάδα ανέμου</div><div><kbd>D</kbd> Φωτεινό / Σκοτεινό</div>' +
        '<div><kbd>G</kbd> Εστίαση στην Ελλάδα</div><div><kbd>L</kbd> Μενού επιπέδων</div>' +
        '<div><kbd>E</kbd> Άκρα Ελλάδας</div><div><kbd>C</kbd> Σύγκριση</div>' +
        '<div><kbd>Z</kbd> Λειτουργία Zen</div><div><kbd>Esc</kbd> Κλείσιμο παραθύρου</div>' +
        '</div>'
    }
  };

  const GREEK_CHAR_MAP = {
    α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th',
    ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', ο: 'o', π: 'p',
    ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'f', χ: 'ch', ψ: 'ps', ω: 'o'
  };

  function greekToLatin(str) {
    if (!str) return '';
    const stripped = String(str)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    let out = '';
    for (let i = 0; i < stripped.length; i++) {
      const ch = stripped[i];
      out += GREEK_CHAR_MAP[ch] || ch;
    }
    return out;
  }

  function t(lang, key, vars) {
    const dict = STRINGS[lang] || STRINGS.en;
    let str = dict[key];
    if (str == null) {
      str = STRINGS.en[key];
    }
    if (str == null) return key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
      });
    }
    return str;
  }

  function compass(lang, deg) {
    if (deg == null || Number.isNaN(deg)) return '--';
    const list = lang === 'el' ? COMPASS_EL : COMPASS_EN;
    const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
    return list[idx];
  }

  global.METEOLAB_I18N = {
    STRINGS,
    COMPASS_EN,
    COMPASS_EL,
    t,
    compass,
    greekToLatin
  };
})(window);
