(function (global) {
  'use strict';

  const GREECE_CENTER = [38.35, 24.0];
  const GREECE_ZOOM = 7;
  const GREECE_FIT_BOUNDS = [
    [34.30, 18.80],
    [42.10, 29.80]
  ];
  const GREECE_MAX_BOUNDS = [
    [34.30, 18.80],
    [42.10, 29.80]
  ];

  // Backward-compatible aliases
  const ATTICA_CENTER = [37.9838, 23.7275];

  const KNOTS_TO_KMH = 1.852;
  const FORECAST_STEPS = 25; // 0..24 -> Now to +24h in 1-hour steps

  const FIELD_CONFIG = {
    latMin: 33.60,
    latMax: 43.00,
    lonMin: 17.00,
    lonMax: 31.50,
    anchorRows: 12,
    anchorCols: 14
  };

  const GREECE_STATIONS = [
    // Attica
    { id: 'athens', name: 'Athens (Thissio)', region: 'Attica', lat: 37.9755, lon: 23.7180, elevation: 107 },
    { id: 'piraeus', name: 'Piraeus', region: 'Attica', lat: 37.9420, lon: 23.6465, elevation: 8 },
    { id: 'vouliagmeni', name: 'Vouliagmeni', region: 'Attica Riviera', lat: 37.8130, lon: 23.7820, elevation: 12 },
    { id: 'sounio', name: 'Cape Sounio', region: 'Attica', lat: 37.6502, lon: 24.0246, elevation: 45 },
    { id: 'rafina', name: 'Rafina', region: 'East Attica', lat: 38.0228, lon: 24.0095, elevation: 18 },
    { id: 'parnitha', name: 'Mt. Parnitha', region: 'Attica', lat: 38.1730, lon: 23.7175, elevation: 1180 },
    // Northern Greece
    { id: 'thessaloniki', name: 'Thessaloniki', region: 'Central Macedonia', lat: 40.6401, lon: 22.9444, elevation: 25 },
    { id: 'kavala', name: 'Kavala', region: 'Eastern Macedonia', lat: 40.9396, lon: 24.4069, elevation: 32 },
    { id: 'alexandroupoli', name: 'Alexandroupoli', region: 'Thrace', lat: 40.8457, lon: 25.8740, elevation: 15 },
    { id: 'ioannina', name: 'Ioannina', region: 'Epirus', lat: 39.6650, lon: 20.8537, elevation: 480 },
    { id: 'florina', name: 'Florina', region: 'Western Macedonia', lat: 40.7820, lon: 21.4098, elevation: 660 },
    { id: 'larissa', name: 'Larissa', region: 'Thessaly', lat: 39.6390, lon: 22.4191, elevation: 75 },
    { id: 'volos', name: 'Volos', region: 'Thessaly', lat: 39.3622, lon: 22.9422, elevation: 12 },
    // Central, Western & Peloponnese
    { id: 'lamia', name: 'Lamia', region: 'Central Greece', lat: 38.8995, lon: 22.4342, elevation: 85 },
    { id: 'patras', name: 'Patras', region: 'Western Greece', lat: 38.2466, lon: 21.7346, elevation: 18 },
    { id: 'kalamata', name: 'Kalamata', region: 'Peloponnese', lat: 37.0389, lon: 22.1142, elevation: 22 },
    { id: 'tripoli', name: 'Tripoli', region: 'Peloponnese', lat: 37.5089, lon: 22.3794, elevation: 655 },
    { id: 'corfu', name: 'Corfu', region: 'Ionian Islands', lat: 39.6243, lon: 19.9217, elevation: 14 },
    { id: 'kefalonia', name: 'Kefalonia (Argostoli)', region: 'Ionian Islands', lat: 38.1794, lon: 20.4892, elevation: 20 },
    { id: 'zakynthos', name: 'Zakynthos', region: 'Ionian Islands', lat: 37.7870, lon: 20.8979, elevation: 12 },
    // Aegean & Crete
    { id: 'heraklion', name: 'Heraklion', region: 'Crete', lat: 35.3387, lon: 25.1442, elevation: 28 },
    { id: 'chania', name: 'Chania', region: 'Crete', lat: 35.5138, lon: 24.0180, elevation: 22 },
    { id: 'rhodes', name: 'Rhodes', region: 'Dodecanese', lat: 36.4341, lon: 28.2176, elevation: 18 },
    { id: 'kos', name: 'Kos', region: 'Dodecanese', lat: 36.8933, lon: 27.2877, elevation: 14 },
    { id: 'mykonos', name: 'Mykonos', region: 'Cyclades', lat: 37.4467, lon: 25.3289, elevation: 25 },
    { id: 'santorini', name: 'Santorini (Thira)', region: 'Cyclades', lat: 36.4166, lon: 25.4324, elevation: 210 },
    { id: 'naxos', name: 'Naxos', region: 'Cyclades', lat: 37.1036, lon: 25.3764, elevation: 16 },
    { id: 'lesvos', name: 'Mytilene (Lesvos)', region: 'North Aegean', lat: 39.1072, lon: 26.5546, elevation: 18 },
    { id: 'chios', name: 'Chios', region: 'North Aegean', lat: 38.3679, lon: 26.1358, elevation: 14 },
    { id: 'samos', name: 'Samos', region: 'North Aegean', lat: 37.7570, lon: 26.9765, elevation: 20 },
    { id: 'limnos', name: 'Limnos', region: 'North Aegean', lat: 39.8748, lon: 25.0596, elevation: 15 },
    { id: 'skiathos', name: 'Skiathos', region: 'Sporades', lat: 39.1623, lon: 23.4906, elevation: 12 }
  ];

  // Curated schools, landmarks, marinas & beaches across Attica & Greece
  const ATTICA_PLACES = [
    {
      name: 'DES School — Primary Campus',
      category: 'School',
      area: 'Varkiza, Barakos Hill (above Ribas)',
      lat: 37.8215,
      lon: 23.8235,
      aliases: ['des', 'des school', 'deschool', 'diadrastiko', 'interactive european school', 'varkiza', 'barakos', 'ribas']
    },
    {
      name: 'DES School — Middle & High School',
      category: 'School',
      area: 'Agia Marina Koropiou, 50A Ithakis',
      lat: 37.8292,
      lon: 23.8819,
      aliases: ['des', 'des school', 'deschool', 'des high school', 'des middle school', 'diadrastiko', 'agia marina', 'koropi', 'ithakis']
    },
    {
      name: 'DES School — Kindergarten',
      category: 'School',
      area: 'Varkiza, 4 Demesticha St',
      lat: 37.8208,
      lon: 23.8035,
      aliases: ['des', 'des school', 'des kindergarten', 'deschool', 'diadrastiko', 'varkiza', 'demesticha']
    },
    {
      name: 'DES School — Nursery',
      category: 'School',
      area: 'Vari, 9A Kalymnou St',
      lat: 37.8372,
      lon: 23.7872,
      aliases: ['des', 'des school', 'des nursery', 'deschool', 'diadrastiko', 'vari', 'kalymnou']
    },
    {
      name: 'ACS Athens (American Community Schools)',
      category: 'School',
      area: 'Halandri, Athens',
      lat: 38.0155,
      lon: 23.8162,
      aliases: ['acs', 'american community school', 'halandri', 'chalandri']
    },
    {
      name: "St. Catherine's British School",
      category: 'School',
      area: 'Lykovrysi, Athens',
      lat: 38.0694,
      lon: 23.7885,
      aliases: ['st catherines', 'saint catherine', 'british school', 'lykovrysi']
    },
    {
      name: 'Campion School',
      category: 'School',
      area: 'Pallini, Attica',
      lat: 38.0056,
      lon: 23.8685,
      aliases: ['campion', 'campion school', 'pallini']
    },
    {
      name: 'ISA — International School of Athens',
      category: 'School',
      area: 'Kifisia, Athens',
      lat: 38.0762,
      lon: 23.8154,
      aliases: ['isa', 'international school of athens', 'kifisia']
    },
    {
      name: 'Athens College (Psychiko)',
      category: 'School',
      area: 'Psychiko, Athens',
      lat: 38.0108,
      lon: 23.7765,
      aliases: ['athens college', 'psychiko', 'kollegio']
    },
    {
      name: 'Pierce — American College of Greece',
      category: 'School',
      area: 'Agia Paraskevi, Athens',
      lat: 38.0038,
      lon: 23.8315,
      aliases: ['pierce', 'derree', 'acg', 'american college of greece', 'agia paraskevi']
    },
    {
      name: 'Moraitis School',
      category: 'School',
      area: 'Psychiko, Athens',
      lat: 38.0072,
      lon: 23.7735,
      aliases: ['moraitis', 'psychiko']
    },
    {
      name: 'Doukas School',
      category: 'School',
      area: 'Marousi, Athens',
      lat: 38.0375,
      lon: 23.8058,
      aliases: ['doukas', 'marousi']
    },
    {
      name: 'Costeas-Geitonas School (CGS)',
      category: 'School',
      area: 'Pallini, Attica',
      lat: 38.0076,
      lon: 23.8648,
      aliases: ['cgs', 'costeas geitonas', 'pallini']
    },
    {
      name: 'Ellinogermaniki Agogi',
      category: 'School',
      area: 'Pallini, Attica',
      lat: 37.9970,
      lon: 23.8925,
      aliases: ['ellinogermaniki', 'agoyi', 'pallini']
    },
    {
      name: 'Byron College',
      category: 'School',
      area: 'Gerakas, Attica',
      lat: 38.0205,
      lon: 23.8355,
      aliases: ['byron', 'byron college', 'gerakas']
    },
    {
      name: 'Acropolis of Athens',
      category: 'Landmark',
      area: 'Central Athens',
      lat: 37.9715,
      lon: 23.7267,
      aliases: ['acropolis', 'parthenon', 'plaka', 'athens']
    },
    {
      name: 'Stavros Niarchos Foundation (SNFCC)',
      category: 'Landmark',
      area: 'Kallithea / Faliro',
      lat: 37.9396,
      lon: 23.6915,
      aliases: ['snfcc', 'niarchos', 'kallithea', 'faliro']
    },
    {
      name: 'Flisvos Marina',
      category: 'Marina',
      area: 'Palaio Faliro, Athens',
      lat: 37.9321,
      lon: 23.6811,
      aliases: ['flisvos', 'marina', 'palaio faliro']
    },
    {
      name: 'Alimos Marina',
      category: 'Marina',
      area: 'Alimos, Athens',
      lat: 37.9125,
      lon: 23.7020,
      aliases: ['alimos', 'marina', 'kalamaki']
    },
    {
      name: 'Astir Beach Vouliagmeni',
      category: 'Beach',
      area: 'Vouliagmeni, Attica',
      lat: 37.8105,
      lon: 23.7745,
      aliases: ['astir', 'vouliagmeni', 'beach']
    },
    {
      name: 'Lake Vouliagmeni',
      category: 'Landmark',
      area: 'Vouliagmeni, Attica',
      lat: 37.8078,
      lon: 23.7852,
      aliases: ['lake vouliagmeni', 'limni vouliagmenis']
    },
    {
      name: 'Varkiza Resort / Yabanaki Beach',
      category: 'Beach',
      area: 'Varkiza, Attica',
      lat: 37.8200,
      lon: 23.8068,
      aliases: ['varkiza', 'yabanaki', 'beach']
    },
    {
      name: 'Athens International Airport (ATH)',
      category: 'Airport',
      area: 'Spata, Attica',
      lat: 37.9364,
      lon: 23.9445,
      aliases: ['airport', 'ath', 'eleftherios venizelos', 'spata']
    },
    {
      name: 'Temple of Poseidon (Sounio)',
      category: 'Landmark',
      area: 'Cape Sounio, Attica',
      lat: 37.6502,
      lon: 24.0246,
      aliases: ['poseidon', 'sounio', 'sounion']
    },
    {
      name: 'White Tower of Thessaloniki',
      category: 'Landmark',
      area: 'Thessaloniki',
      lat: 40.6264,
      lon: 22.9484,
      aliases: ['white tower', 'thessaloniki', 'lefkos pyrgos']
    },
    {
      name: 'Chania Old Venetian Harbor',
      category: 'Marina',
      area: 'Chania, Crete',
      lat: 35.5177,
      lon: 24.0179,
      aliases: ['chania', 'crete', 'harbor', 'port']
    },
    {
      name: 'Oia, Santorini',
      category: 'Landmark',
      area: 'Santorini, Cyclades',
      lat: 36.4618,
      lon: 25.3753,
      aliases: ['oia', 'santorini', 'thira']
    },
    {
      name: 'Rhodes Old Town',
      category: 'Landmark',
      area: 'Rhodes, Dodecanese',
      lat: 36.4441,
      lon: 28.2270,
      aliases: ['rhodes', 'rodos', 'old town']
    }
  ];

  function generateAnchorPoints() {
    const points = [];
    const latStep = (FIELD_CONFIG.latMax - FIELD_CONFIG.latMin) / (FIELD_CONFIG.anchorRows - 1);
    const lonStep = (FIELD_CONFIG.lonMax - FIELD_CONFIG.lonMin) / (FIELD_CONFIG.anchorCols - 1);

    for (let r = 0; r < FIELD_CONFIG.anchorRows; r++) {
      const lat = Number((FIELD_CONFIG.latMin + r * latStep).toFixed(4));
      for (let c = 0; c < FIELD_CONFIG.anchorCols; c++) {
        const lon = Number((FIELD_CONFIG.lonMin + c * lonStep).toFixed(4));
        points.push({ row: r, col: c, lat, lon, series: null });
      }
    }
    return points;
  }

  // Shared bilinear scalar lookup across the Greece anchor lattice
  function interpolateScalarField(anchorMatrix, lat, lon, timeIdx, getVal) {
    const maxR = FIELD_CONFIG.anchorRows - 1;
    const maxC = FIELD_CONFIG.anchorCols - 1;
    const normR = Math.max(0, Math.min(maxR, ((lat - FIELD_CONFIG.latMin) / (FIELD_CONFIG.latMax - FIELD_CONFIG.latMin)) * maxR));
    const normC = Math.max(0, Math.min(maxC, ((lon - FIELD_CONFIG.lonMin) / (FIELD_CONFIG.lonMax - FIELD_CONFIG.lonMin)) * maxC));

    const r0 = Math.floor(normR);
    const c0 = Math.floor(normC);
    const r1 = Math.min(maxR, r0 + 1);
    const c1 = Math.min(maxC, c0 + 1);
    const ty = normR - r0;
    const tx = normC - c0;

    const p00 = anchorMatrix[r0]?.[c0]?.series?.[timeIdx];
    const p01 = anchorMatrix[r0]?.[c1]?.series?.[timeIdx];
    const p10 = anchorMatrix[r1]?.[c0]?.series?.[timeIdx];
    const p11 = anchorMatrix[r1]?.[c1]?.series?.[timeIdx];

    if (!p00 || !p01 || !p10 || !p11) return null;

    const v00 = getVal(p00);
    const v01 = getVal(p01);
    const v10 = getVal(p10);
    const v11 = getVal(p11);

    if (
      v00 == null || Number.isNaN(v00) ||
      v01 == null || Number.isNaN(v01) ||
      v10 == null || Number.isNaN(v10) ||
      v11 == null || Number.isNaN(v11)
    ) {
      return null;
    }

    const w00 = (1 - tx) * (1 - ty);
    const w01 = tx * (1 - ty);
    const w10 = (1 - tx) * ty;
    const w11 = tx * ty;

    return v00 * w00 + v01 * w01 + v10 * w10 + v11 * w11;
  }

  function interpolateTempOnly(anchorMatrix, lat, lon, timeIdx) {
    return interpolateScalarField(anchorMatrix, lat, lon, timeIdx, (p) => p.temperature_2m);
  }

  function interpolatePressureOnly(anchorMatrix, lat, lon, timeIdx) {
    return interpolateScalarField(anchorMatrix, lat, lon, timeIdx, (p) => p.pressure_msl ?? p.surface_pressure);
  }

  function interpolateCloudOnly(anchorMatrix, lat, lon, timeIdx) {
    const val = interpolateScalarField(anchorMatrix, lat, lon, timeIdx, (p) => p.cloud_cover);
    return val == null ? null : Math.max(0, Math.min(100, val));
  }

  function interpolateRainOnly(anchorMatrix, lat, lon, timeIdx) {
    const val = interpolateScalarField(anchorMatrix, lat, lon, timeIdx, (p) => p.precipitation);
    return val == null ? null : Math.max(0, val);
  }

  // Bilinear scalar + (u, v) vector wind interpolation across the 12x14 Greece anchor lattice
  function interpolateAnchorGrid(anchorMatrix, lat, lon, timeIdx) {
    if (!anchorMatrix || !anchorMatrix.length) return null;

    const maxR = FIELD_CONFIG.anchorRows - 1;
    const maxC = FIELD_CONFIG.anchorCols - 1;
    const normR = Math.max(0, Math.min(maxR, ((lat - FIELD_CONFIG.latMin) / (FIELD_CONFIG.latMax - FIELD_CONFIG.latMin)) * maxR));
    const normC = Math.max(0, Math.min(maxC, ((lon - FIELD_CONFIG.lonMin) / (FIELD_CONFIG.lonMax - FIELD_CONFIG.lonMin)) * maxC));

    const r0 = Math.floor(normR);
    const c0 = Math.floor(normC);
    const r1 = Math.min(maxR, r0 + 1);
    const c1 = Math.min(maxC, c0 + 1);
    const ty = normR - r0;
    const tx = normC - c0;

    const p00 = anchorMatrix[r0]?.[c0]?.series?.[timeIdx];
    const p01 = anchorMatrix[r0]?.[c1]?.series?.[timeIdx];
    const p10 = anchorMatrix[r1]?.[c0]?.series?.[timeIdx];
    const p11 = anchorMatrix[r1]?.[c1]?.series?.[timeIdx];

    if (!p00 || !p01 || !p10 || !p11) {
      return p00 || p01 || p10 || p11 || null;
    }

    const w00 = (1 - tx) * (1 - ty);
    const w01 = tx * (1 - ty);
    const w10 = (1 - tx) * ty;
    const w11 = tx * ty;

    const bilerp = (k) => p00[k] * w00 + p01[k] * w01 + p10[k] * w10 + p11[k] * w11;

    const toVec = (pt) => {
      const rad = (pt.wind_direction_10m * Math.PI) / 180;
      return { u: pt.wind_speed_10m * Math.sin(rad), v: pt.wind_speed_10m * Math.cos(rad) };
    };
    const v00 = toVec(p00);
    const v01 = toVec(p01);
    const v10 = toVec(p10);
    const v11 = toVec(p11);

    const u = v00.u * w00 + v01.u * w01 + v10.u * w10 + v11.u * w11;
    const v = v00.v * w00 + v01.v * w01 + v10.v * w10 + v11.v * w11;
    const windSpeed = Math.hypot(u, v);
    const windDir = ((Math.atan2(u, v) * 180) / Math.PI + 360) % 360;

    const nearest =
      ty < 0.5
        ? tx < 0.5
          ? p00
          : p01
        : tx < 0.5
          ? p10
          : p11;

    const hasMsl =
      Number.isFinite(p00.pressure_msl) &&
      Number.isFinite(p01.pressure_msl) &&
      Number.isFinite(p10.pressure_msl) &&
      Number.isFinite(p11.pressure_msl);
    const pressureMsl = hasMsl ? bilerp('pressure_msl') : bilerp('surface_pressure');

    const hasClouds =
      Number.isFinite(p00.cloud_cover) &&
      Number.isFinite(p01.cloud_cover) &&
      Number.isFinite(p10.cloud_cover) &&
      Number.isFinite(p11.cloud_cover);
    const cloudCover = hasClouds ? Math.max(0, Math.min(100, bilerp('cloud_cover'))) : 0;

    const hasRain =
      Number.isFinite(p00.precipitation) &&
      Number.isFinite(p01.precipitation) &&
      Number.isFinite(p10.precipitation) &&
      Number.isFinite(p11.precipitation);
    const precipitation = hasRain ? Math.max(0, bilerp('precipitation')) : 0;

    return {
      temperature_2m: bilerp('temperature_2m'),
      apparent_temperature: bilerp('apparent_temperature'),
      relative_humidity_2m: Math.round(bilerp('relative_humidity_2m')),
      wind_speed_10m: windSpeed,
      wind_direction_10m: Math.round(windDir),
      wind_gusts_10m: bilerp('wind_gusts_10m'),
      surface_pressure: bilerp('surface_pressure'),
      pressure_msl: pressureMsl,
      cloud_cover: cloudCover,
      precipitation,
      weather_code: nearest.weather_code,
      time: nearest.time
    };
  }

  const TEMP_STOPS = [
    [-5, [49, 46, 129]],
    [0, [37, 99, 235]],
    [6, [2, 132, 199]],
    [12, [13, 148, 136]],
    [18, [101, 163, 13]],
    [24, [234, 179, 8]],
    [30, [234, 88, 12]],
    [36, [220, 38, 38]]
  ];

  function tempToRgb(tempC) {
    if (tempC == null || Number.isNaN(tempC)) return [107, 114, 128];
    if (tempC <= TEMP_STOPS[0][0]) return TEMP_STOPS[0][1];
    const last = TEMP_STOPS[TEMP_STOPS.length - 1];
    if (tempC >= last[0]) return last[1];

    for (let i = 0; i < TEMP_STOPS.length - 1; i++) {
      const [t0, c0] = TEMP_STOPS[i];
      const [t1, c1] = TEMP_STOPS[i + 1];
      if (tempC >= t0 && tempC <= t1) {
        const f = (tempC - t0) / (t1 - t0);
        return [
          Math.round(c0[0] + (c1[0] - c0[0]) * f),
          Math.round(c0[1] + (c1[1] - c0[1]) * f),
          Math.round(c0[2] + (c1[2] - c0[2]) * f)
        ];
      }
    }
    return last[1];
  }

  function getTempColor(tempC) {
    const [r, g, b] = tempToRgb(tempC);
    return `rgb(${r}, ${g}, ${b})`;
  }

  const RAIN_STOPS = [
    [0.08, [56, 189, 248, 0]],
    [0.25, [56, 189, 248, 130]],
    [0.8, [37, 99, 235, 175]],
    [2.5, [79, 70, 229, 205]],
    [6.0, [147, 51, 234, 225]],
    [12.0, [219, 39, 119, 240]]
  ];

  function rainToRgba(mm) {
    if (mm == null || !Number.isFinite(mm) || mm < RAIN_STOPS[0][0]) return [0, 0, 0, 0];
    const last = RAIN_STOPS[RAIN_STOPS.length - 1];
    if (mm >= last[0]) return last[1];

    for (let i = 0; i < RAIN_STOPS.length - 1; i++) {
      const [m0, c0] = RAIN_STOPS[i];
      const [m1, c1] = RAIN_STOPS[i + 1];
      if (mm >= m0 && mm <= m1) {
        const f = (mm - m0) / (m1 - m0);
        return [
          Math.round(c0[0] + (c1[0] - c0[0]) * f),
          Math.round(c0[1] + (c1[1] - c0[1]) * f),
          Math.round(c0[2] + (c1[2] - c0[2]) * f),
          Math.round(c0[3] + (c1[3] - c0[3]) * f)
        ];
      }
    }
    return last[1];
  }

  const WIND_TIERS_LIGHT = [
    { maxKt: 5, color: '#0284c7', label: 'Calm' },
    { maxKt: 10, color: '#0d9488', label: 'Gentle' },
    { maxKt: 16, color: '#16a34a', label: 'Moderate' },
    { maxKt: 22, color: '#d97706', label: 'Fresh' },
    { maxKt: 30, color: '#ea580c', label: 'Strong' },
    { maxKt: Infinity, color: '#dc2626', label: 'Gale' }
  ];

  const WIND_TIERS_DARK = [
    { maxKt: 5, color: '#38bdf8', label: 'Calm' },
    { maxKt: 10, color: '#2dd4bf', label: 'Gentle' },
    { maxKt: 16, color: '#4ade80', label: 'Moderate' },
    { maxKt: 22, color: '#facc15', label: 'Fresh' },
    { maxKt: 30, color: '#fb923c', label: 'Strong' },
    { maxKt: Infinity, color: '#f87171', label: 'Gale' }
  ];

  function getWindPalette(theme) {
    return theme === 'dark' ? WIND_TIERS_DARK : WIND_TIERS_LIGHT;
  }

  function getWindColor(knots, theme = 'light') {
    const palette = getWindPalette(theme);
    if (knots == null || Number.isNaN(knots)) return '#6b7280';
    const tier = palette.find((t) => knots < t.maxKt);
    return tier ? tier.color : palette[palette.length - 1].color;
  }

  function searchLocalPlaces(query) {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const tokens = q.split(/\s+/).filter(Boolean);

    return ATTICA_PLACES.map((place) => {
      const haystack = `${place.name} ${place.area} ${place.category} ${place.aliases.join(' ')}`.toLowerCase();
      if (!tokens.every((t) => haystack.includes(t))) return null;

      let score = 1;
      if (place.name.toLowerCase().startsWith(q)) score += 4;
      if (place.aliases.some((a) => a === q || a.startsWith(q))) score += 3;
      return { place, score };
    })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((entry) => ({
        name: entry.place.name,
        subtitle: entry.place.area,
        category: entry.place.category,
        lat: entry.place.lat,
        lon: entry.place.lon,
        source: 'local'
      }));
  }

  function formatForecastOffset(stepIndex) {
    if (stepIndex <= 0) return 'Now';
    return `+${stepIndex}h`;
  }

  function convertWind(knots, unit) {
    if (knots == null || Number.isNaN(knots)) return null;
    return unit === 'kmh' ? knots * KNOTS_TO_KMH : knots;
  }

  function formatWind(knots, unit, includeUnit = true) {
    const value = convertWind(knots, unit);
    if (value == null) return '--';
    const numStr = value.toFixed(1);
    if (!includeUnit) return numStr;
    return `${numStr} ${unit === 'kmh' ? 'km/h' : 'kt'}`;
  }

  function degreesToCompass(deg) {
    if (deg == null || Number.isNaN(deg)) return '--';
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
    return dirs[idx];
  }

  function getFlowAngle(fromDeg) {
    if (fromDeg == null || Number.isNaN(fromDeg)) return 0;
    return (fromDeg + 180) % 360;
  }

  function getBeaufort(knots) {
    if (knots == null || Number.isNaN(knots)) return { scale: '--', label: '--' };
    const table = [
      [1, 0, 'Calm'],
      [4, 1, 'Light Air'],
      [7, 2, 'Light Breeze'],
      [11, 3, 'Gentle Breeze'],
      [17, 4, 'Moderate Breeze'],
      [22, 5, 'Fresh Breeze'],
      [28, 6, 'Strong Breeze'],
      [34, 7, 'Near Gale'],
      [41, 8, 'Gale'],
      [48, 9, 'Strong Gale'],
      [56, 10, 'Storm'],
      [64, 11, 'Violent Storm'],
      [Infinity, 12, 'Hurricane Force']
    ];
    const row = table.find((r) => knots < r[0]);
    return { scale: row[1], label: row[2] };
  }

  function getWmoInfo(code) {
    if (code == null) return { label: 'Unknown', icon: '•' };
    if (code === 0) return { label: 'Clear Sky', icon: '☀' };
    if (code === 1) return { label: 'Mainly Clear', icon: '🌤' };
    if (code === 2) return { label: 'Partly Cloudy', icon: '⛅' };
    if (code === 3) return { label: 'Overcast', icon: '☁' };
    if (code === 45 || code === 48) return { label: 'Fog / Mist', icon: '🌫' };
    if ([51, 53, 55, 56, 57].includes(code)) return { label: 'Drizzle', icon: '🌦' };
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: 'Rain', icon: '🌧' };
    if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: 'Snow', icon: '❄' };
    if ([95, 96, 99].includes(code)) return { label: 'Thunderstorm', icon: '⛈' };
    return { label: `Code ${code}`, icon: '•' };
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  global.METEOLAB_DATA = {
    GREECE_CENTER,
    GREECE_ZOOM,
    GREECE_FIT_BOUNDS,
    GREECE_MAX_BOUNDS,
    ATTICA_CENTER,
    KNOTS_TO_KMH,
    FORECAST_STEPS,
    FIELD_CONFIG,
    GREECE_STATIONS,
    ATTICA_PLACES,
    WIND_TIERS_LIGHT,
    WIND_TIERS_DARK,
    generateAnchorPoints,
    interpolateTempOnly,
    interpolatePressureOnly,
    interpolateCloudOnly,
    interpolateRainOnly,
    interpolateAnchorGrid,
    tempToRgb,
    getTempColor,
    rainToRgba,
    getWindPalette,
    getWindColor,
    searchLocalPlaces,
    formatForecastOffset,
    convertWind,
    formatWind,
    degreesToCompass,
    getFlowAngle,
    getBeaufort,
    getWmoInfo,
    haversineKm
  };
})(window);
