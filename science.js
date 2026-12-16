(function (global) {
  'use strict';

  const SYNODIC_MONTH_DAYS = 29.530588853;
  const NEW_MOON_EPOCH_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // Magnus-Tetens dew point approximation (°C)
  function calcDewPointC(tempC, rh) {
    if (tempC == null || rh == null || !Number.isFinite(tempC) || !Number.isFinite(rh)) return null;
    const safeRh = clamp(rh, 1, 100);
    const a = 17.625;
    const b = 243.04;
    const gamma = Math.log(safeRh / 100) + (a * tempC) / (b + tempC);
    return (b * gamma) / (a - gamma);
  }

  function getDewPointComfortKey(tdC) {
    if (tdC == null || !Number.isFinite(tdC)) return 'dpComfortable';
    if (tdC < 10) return 'dpCrisp';
    if (tdC < 16) return 'dpComfortable';
    if (tdC < 19) return 'dpHumid';
    if (tdC < 22) return 'dpMuggy';
    return 'dpOppressive';
  }

  // Stull (2011) wet-bulb temperature approximation (°C)
  function calcWetBulbC(tempC, rh) {
    if (tempC == null || rh == null || !Number.isFinite(tempC) || !Number.isFinite(rh)) return null;
    const safeRh = clamp(rh, 1, 100);
    return (
      tempC * Math.atan(0.151977 * Math.sqrt(safeRh + 8.313659)) +
      Math.atan(tempC + safeRh) -
      Math.atan(safeRh - 1.676331) +
      0.00391838 * Math.pow(safeRh, 1.5) * Math.atan(0.023101 * safeRh) -
      4.686035
    );
  }

  // Lifting Condensation Level (cloud base in meters AGL)
  function calcCloudBaseMeters(tempC, dewPointC) {
    if (tempC == null || dewPointC == null || !Number.isFinite(tempC) || !Number.isFinite(dewPointC)) return null;
    return Math.max(50, Math.round(125 * Math.max(0, tempC - dewPointC)));
  }

  // Estimated 0°C freezing level (meters MSL) using standard 6.5°C/km lapse rate
  function estimateFreezingLevelMeters(tempC, elevationM = 0) {
    if (tempC == null || !Number.isFinite(tempC)) return null;
    if (tempC <= 0) return Math.max(0, Math.round(elevationM));
    return Math.round(elevationM + (tempC / 0.0065));
  }

  const FIRE_TIERS = [
    { tier: 1, key: 'fire1', color: '#16a34a', rgb: [22, 163, 74] },
    { tier: 2, key: 'fire2', color: '#eab308', rgb: [234, 179, 8] },
    { tier: 3, key: 'fire3', color: '#f97316', rgb: [249, 115, 22] },
    { tier: 4, key: 'fire4', color: '#dc2626', rgb: [220, 38, 38] },
    { tier: 5, key: 'fire5', color: '#9333ea', rgb: [147, 51, 234] }
  ];

  // Greek Mediterranean Fire Weather Risk Index (1.0 .. 5.0 continuous + discrete tier)
  function calcFireRisk(tempC, rh, windKt, gustKt = windKt, rainMm = 0) {
    if (tempC == null || rh == null || windKt == null) {
      return { tier: 1, score: 1, key: 'fire1', color: '#16a34a', rgb: [22, 163, 74] };
    }
    const safeRh = clamp(rh, 5, 100);
    const effWind = 0.7 * Math.max(0, windKt) + 0.3 * Math.max(0, gustKt ?? windKt);
    const heatFactor = clamp((tempC - 14) / 24, 0, 1.35);
    const dryFactor = clamp((80 - safeRh) / 58, 0, 1.35);
    const windFactor = clamp(effWind / 26, 0, 1.45);
    const rainPenalty = rainMm > 0.15 ? clamp(rainMm * 1.4, 0, 3.0) : 0;

    const rawScore = 1 + 4 * clamp(0.36 * heatFactor + 0.36 * dryFactor + 0.28 * windFactor - 0.35 * rainPenalty, 0, 1);
    const tier = rawScore < 1.8 ? 1 : rawScore < 2.6 ? 2 : rawScore < 3.4 ? 3 : rawScore < 4.2 ? 4 : 5;
    const meta = FIRE_TIERS[tier - 1];
    return {
      tier,
      score: Number(rawScore.toFixed(2)),
      key: meta.key,
      color: meta.color,
      rgb: meta.rgb
    };
  }

  // Named Greek wind regime classifier (requires >= 11 kt / Beaufort 4+)
  function detectGreekWindRegime({ lat, lon, windKt, windDirDeg, tempC, rh, month }) {
    if (windKt == null || windDirDeg == null || windKt < 11) return null;
    const dir = ((windDirDeg % 360) + 360) % 360;
    const m = month || new Date().getUTCMonth() + 1;

    // Vardaris: Thermaic Gulf / Thessaloniki NW-NNW funnel wind
    if (lat >= 39.8 && lon >= 22.0 && lon <= 23.7 && dir >= 295 && dir <= 355) {
      return {
        id: 'vardaris',
        nameEn: 'Vardaris',
        nameEl: 'Βαρδάρης',
        descEn: 'Cold, dry Axios valley wind over Macedonia',
        descEl: 'Ψυχρός, ξηρός άνεμος κοιλάδας Αξιού'
      };
    }

    // Meltemi (Etesian): Aegean N-NE dry summer/early-autumn wind
    if (lon >= 23.2 && (dir >= 340 || dir <= 58) && (rh == null || rh <= 74) && (m >= 5 && m <= 10 || windKt >= 16)) {
      return {
        id: 'meltemi',
        nameEn: 'Meltemi',
        nameEl: 'Μελτέμι',
        descEn: 'Classic Aegean dry northerly etesian wind',
        descEl: 'Κλασικός ξηρός βόρειος άνεμος Αιγαίου'
      };
    }

    // Livas: Hot dry SW föhn wind
    if (dir >= 205 && dir <= 255 && tempC != null && tempC >= 26 && (rh == null || rh <= 44)) {
      return {
        id: 'livas',
        nameEn: 'Livas',
        nameEl: 'Λίβας',
        descEn: 'Hot, dry southwesterly föhn wind',
        descEl: 'Θερμός και ξηρός νοτιοδυτικός άνεμος'
      };
    }

    // Notias / Ostria: Mild humid southerly
    if (dir >= 150 && dir <= 205) {
      return {
        id: 'notias',
        nameEn: 'Notias / Ostria',
        nameEl: 'Νοτιάς / Όστρια',
        descEn: 'Mild, moisture-bearing southerly flow',
        descEl: 'Ήπιος υγρός νότιος άνεμος'
      };
    }

    // Maistros: Refreshing western/Ionian NW breeze
    if (lon < 23.0 && dir >= 290 && dir <= 340) {
      return {
        id: 'maistros',
        nameEn: 'Maistros',
        nameEl: 'Μαΐστρος',
        descEn: 'Clear northwesterly Ionian sea breeze',
        descEl: 'Δροσερός βορειοδυτικός άνεμος Ιονίου'
      };
    }

    return null;
  }

  // Solar geometry (NOAA simplified equations)
  function _solarParams(date) {
    const ms = date.getTime();
    const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1, 0, 0, 0);
    const dayOfYear = Math.floor((ms - startOfYear) / 86400000) + 1;
    const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
    const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (utcHours - 12) / 24);
    const eqTime =
      229.18 *
      (0.000075 +
        0.001868 * Math.cos(gamma) -
        0.032077 * Math.sin(gamma) -
        0.014615 * Math.cos(2 * gamma) -
        0.040849 * Math.sin(2 * gamma));
    const decl =
      0.006918 -
      0.399912 * Math.cos(gamma) +
      0.070257 * Math.sin(gamma) -
      0.006758 * Math.cos(2 * gamma) +
      0.000907 * Math.sin(2 * gamma) -
      0.002697 * Math.cos(3 * gamma) +
      0.00148 * Math.sin(3 * gamma);
    return { eqTime, decl, utcHours };
  }

  function calcSolarElevationDeg(lat, lon, date = new Date()) {
    const { eqTime, decl, utcHours } = _solarParams(date);
    const latRad = (lat * Math.PI) / 180;
    const trueSolarMin = (((utcHours * 60 + eqTime + 4 * lon) % 1440) + 1440) % 1440;
    const hourAngleDeg = trueSolarMin / 4 - 180;
    const haRad = (hourAngleDeg * Math.PI) / 180;
    const sinElev = Math.sin(latRad) * Math.sin(decl) + Math.cos(latRad) * Math.cos(decl) * Math.cos(haRad);
    return (Math.asin(clamp(sinElev, -1, 1)) * 180) / Math.PI;
  }

  function _formatAthensTimeFromUtcMinutes(baseDate, utcMinutes) {
    const dayStart = Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), baseDate.getUTCDate(), 0, 0, 0);
    const target = new Date(dayStart + Math.round(utcMinutes * 60000));
    return target.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Athens'
    });
  }

  function calcSunTimes(lat, lon, date = new Date()) {
    const noonDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12, 0, 0));
    const { eqTime, decl } = _solarParams(noonDate);
    const latRad = (lat * Math.PI) / 180;
    const zenithRad = (90.833 * Math.PI) / 180;
    const cosHa = clamp(
      Math.cos(zenithRad) / (Math.cos(latRad) * Math.cos(decl)) - Math.tan(latRad) * Math.tan(decl),
      -1,
      1
    );
    const haDeg = (Math.acos(cosHa) * 180) / Math.PI;
    const solarNoonUtcMin = 720 - 4 * lon - eqTime;
    const sunriseUtcMin = solarNoonUtcMin - haDeg * 4;
    const sunsetUtcMin = solarNoonUtcMin + haDeg * 4;
    const daylightMinutes = Math.round(sunsetUtcMin - sunriseUtcMin);
    return {
      sunrise: _formatAthensTimeFromUtcMinutes(noonDate, sunriseUtcMin),
      sunset: _formatAthensTimeFromUtcMinutes(noonDate, sunsetUtcMin),
      goldenHourStart: _formatAthensTimeFromUtcMinutes(noonDate, sunsetUtcMin - 45),
      daylightMinutes
    };
  }

  function calcMoonPhase(date = new Date()) {
    const daysSince = (date.getTime() - NEW_MOON_EPOCH_MS) / 86400000;
    const cycle = ((daysSince % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) % SYNODIC_MONTH_DAYS;
    const frac = cycle / SYNODIC_MONTH_DAYS;
    const illuminationPct = Math.round(((1 - Math.cos(2 * Math.PI * frac)) / 2) * 100);

    let key = 'moonNew';
    let icon = '🌑';
    if (frac >= 0.03 && frac < 0.22) {
      key = 'moonWaxCres';
      icon = '🌒';
    } else if (frac >= 0.22 && frac < 0.28) {
      key = 'moonFirstQ';
      icon = '🌓';
    } else if (frac >= 0.28 && frac < 0.47) {
      key = 'moonWaxGib';
      icon = '🌔';
    } else if (frac >= 0.47 && frac < 0.53) {
      key = 'moonFull';
      icon = '🌕';
    } else if (frac >= 0.53 && frac < 0.72) {
      key = 'moonWanGib';
      icon = '🌖';
    } else if (frac >= 0.72 && frac < 0.78) {
      key = 'moonThirdQ';
      icon = '🌗';
    } else if (frac >= 0.78 && frac < 0.97) {
      key = 'moonWanCres';
      icon = '🌘';
    }
    return { frac, illuminationPct, icon, key };
  }

  function calcPressureTendency(series, idx) {
    if (!Array.isArray(series) || series.length < 2) {
      return { deltaHpa: 0, arrow: '→', key: 'tendSteady' };
    }
    const cur = series[idx]?.pressure_msl ?? series[idx]?.surface_pressure;
    const refIdx = idx >= 3 ? idx - 3 : Math.min(series.length - 1, idx + 3);
    const ref = series[refIdx]?.pressure_msl ?? series[refIdx]?.surface_pressure;
    if (cur == null || ref == null) {
      return { deltaHpa: 0, arrow: '→', key: 'tendSteady' };
    }
    const delta = idx >= 3 ? cur - ref : ref - cur;
    if (delta >= 0.6) return { deltaHpa: Number(delta.toFixed(1)), arrow: '↗', key: 'tendRising' };
    if (delta <= -0.6) return { deltaHpa: Number(delta.toFixed(1)), arrow: '↘', key: 'tendFalling' };
    return { deltaHpa: Number(delta.toFixed(1)), arrow: '→', key: 'tendSteady' };
  }

  function evaluateHazards(cur, aqi) {
    if (!cur) return [];
    const hazards = [];
    if ((cur.wind_speed_10m ?? 0) >= 28 || (cur.wind_gusts_10m ?? 0) >= 35) {
      hazards.push({ id: 'gale', key: 'hazGale', level: 'danger', icon: '💨' });
    }
    const wb = calcWetBulbC(cur.temperature_2m, cur.relative_humidity_2m);
    if ((cur.temperature_2m ?? 0) >= 35 || (wb != null && wb >= 27)) {
      hazards.push({ id: 'heat', key: 'hazHeat', level: 'danger', icon: '🔥' });
    }
    if ((cur.precipitation ?? 0) >= 6.0 || [95, 96, 99].includes(cur.weather_code)) {
      hazards.push({ id: 'rain', key: 'hazRain', level: 'warn', icon: '⛈' });
    }
    if ((cur.temperature_2m ?? 99) <= 1.0 || [71, 73, 75, 77, 85, 86].includes(cur.weather_code)) {
      hazards.push({ id: 'frost', key: 'hazFrost', level: 'warn', icon: '❄' });
    }
    if (aqi && aqi.dust != null && aqi.dust >= 45) {
      hazards.push({ id: 'dust', key: 'hazDust', level: 'warn', icon: '🏜' });
    }
    return hazards;
  }

  function _scoreToTier(score) {
    if (score >= 82) return { score, ratingKey: 'ratingGreat', tone: 'good' };
    if (score >= 64) return { score, ratingKey: 'ratingGood', tone: 'good' };
    if (score >= 45) return { score, ratingKey: 'ratingFair', tone: 'warn' };
    if (score >= 25) return { score, ratingKey: 'ratingCaution', tone: 'warn' };
    return { score, ratingKey: 'ratingPoor', tone: 'bad' };
  }

  function calcActivityScores(cur, extras, category, lang = 'en') {
    if (!cur) return { activities: [], clothing: '', summary: '' };
    const t = cur.temperature_2m ?? 18;
    const feels = cur.apparent_temperature ?? t;
    const wind = cur.wind_speed_10m ?? 0;
    const gust = cur.wind_gusts_10m ?? wind;
    const rain = cur.precipitation ?? 0;
    const clouds = cur.cloud_cover ?? 0;
    const wave = extras?.marine?.wave_height ?? null;

    // School Recess comfort
    let school = 95;
    if (rain >= 0.3) school -= 50;
    if (rain >= 2.5) school -= 30;
    if (t > 33) school -= (t - 33) * 8;
    if (t < 8) school -= (8 - t) * 7;
    if (wind > 20) school -= (wind - 20) * 2.5;

    // Sailing / Sea
    let sailing = 90;
    if (wind < 4) sailing -= 25;
    else if (wind > 22) sailing -= (wind - 22) * 3.5;
    if (gust > 30) sailing -= (gust - 30) * 2.5;
    if (rain > 2) sailing -= 25;
    if (wave != null && wave > 1.5) sailing -= (wave - 1.5) * 25;

    // Beach
    let beach = 92;
    if (t < 24) beach -= (24 - t) * 6;
    if (wind > 16) beach -= (wind - 16) * 3;
    if (rain >= 0.2) beach -= 65;
    if (clouds > 65) beach -= 18;

    // Outdoor / Hiking
    let outdoor = 94;
    if (t > 30) outdoor -= (t - 30) * 5.5;
    if (t < 6) outdoor -= (6 - t) * 4;
    if (rain >= 0.4) outdoor -= 55;
    if (wind > 24) outdoor -= (wind - 24) * 2.5;

    // Stargazing
    let star = 98 - clouds * 0.9;
    if (rain >= 0.1) star -= 50;
    if (wind > 25) star -= 15;

    const activities = [
      { id: 'school', key: 'actSchool', icon: '🏫', ..._scoreToTier(clamp(Math.round(school), 0, 100)) },
      { id: 'sailing', key: 'actSailing', icon: '⛵', ..._scoreToTier(clamp(Math.round(sailing), 0, 100)) },
      { id: 'beach', key: 'actBeach', icon: '🏖', ..._scoreToTier(clamp(Math.round(beach), 0, 100)) },
      { id: 'outdoor', key: 'actOutdoor', icon: '🥾', ..._scoreToTier(clamp(Math.round(outdoor), 0, 100)) },
      { id: 'star', key: 'actStargazing', icon: '✨', ..._scoreToTier(clamp(Math.round(star), 0, 100)) }
    ];

    if (category === 'School') {
      activities.sort((a, b) => (a.id === 'school' ? -1 : b.id === 'school' ? 1 : 0));
    } else if (category === 'Marina') {
      activities.sort((a, b) => (a.id === 'sailing' ? -1 : b.id === 'sailing' ? 1 : 0));
    } else if (category === 'Beach') {
      activities.sort((a, b) => (a.id === 'beach' ? -1 : b.id === 'beach' ? 1 : 0));
    }

    // Clothing recommendation
    let clothing = '';
    if (lang === 'el') {
      if (feels < 8) clothing = 'Ζεστό παλτό & αντιανεμικό';
      else if (feels < 15) clothing = 'Μπουφάν ή ελαφρύ τζάκετ';
      else if (feels < 22) clothing = 'Μακρυμάνικο ή στρώσεις';
      else if (feels < 29) clothing = 'Ελαφριά, άνετα ρούχα';
      else clothing = 'Καπέλο, αντηλιακό & νερό';
      if (rain >= 0.3) clothing += ' + ομπρέλα/αδιάβροχο';
      else if (wind >= 18) clothing += ' + αντιανεμικό';
    } else {
      if (feels < 8) clothing = 'Warm coat & windproof layer';
      else if (feels < 15) clothing = 'Jacket or light sweater';
      else if (feels < 22) clothing = 'Light layers or long sleeves';
      else if (feels < 29) clothing = 'Breathable light clothing';
      else clothing = 'Sunscreen, hat & hydration';
      if (rain >= 0.3) clothing += ' + rain shell';
      else if (wind >= 18) clothing += ' + windbreaker';
    }

    return { activities, clothing };
  }

  function buildForecastDigest(series, idx, lang = 'en') {
    if (!Array.isArray(series) || !series.length) return '';
    const slice = series.slice(idx, Math.min(series.length, idx + 24));
    if (!slice.length) return '';

    let tMin = Infinity;
    let tMax = -Infinity;
    let peakWind = -Infinity;
    let peakWindOff = 0;
    let firstRainOff = null;
    let maxRain = 0;

    slice.forEach((pt, i) => {
      if (!pt) return;
      if (pt.temperature_2m < tMin) tMin = pt.temperature_2m;
      if (pt.temperature_2m > tMax) tMax = pt.temperature_2m;
      if ((pt.wind_speed_10m ?? 0) > peakWind) {
        peakWind = pt.wind_speed_10m;
        peakWindOff = i;
      }
      if ((pt.precipitation ?? 0) >= 0.25) {
        if (firstRainOff === null) firstRainOff = i;
        if (pt.precipitation > maxRain) maxRain = pt.precipitation;
      }
    });

    const summary =
      lang === 'el'
        ? `Επόμενες 24ω: ${Math.round(tMin)}°–${Math.round(tMax)}°C, άνεμος έως ${Math.round(peakWind)} kt${
            firstRainOff !== null ? `, βροχή από +${firstRainOff}ω` : ', χωρίς αξιόλογη βροχή'
          }.`
        : `Next 24h: ${Math.round(tMin)}°–${Math.round(tMax)}°C, winds peaking near ${Math.round(peakWind)} kt${
            firstRainOff !== null ? `, rain around +${firstRainOff}h` : ', staying mostly dry'
          }.`;

    return {
      summary,
      tMin,
      tMax,
      peakWind,
      peakWindStep: idx + peakWindOff,
      firstRainStep: firstRainOff !== null ? idx + firstRainOff : null,
      maxRain
    };
  }

  const GLOSSARY = {
    dewPoint: {
      titleEn: 'Dew Point Temperature',
      titleEl: 'Σημείο Δρόσου',
      bodyEn: 'The temperature air must cool to for water vapor to condense into dew or fog. Under 16°C feels fresh; over 20°C feels muggy.',
      bodyEl: 'Η θερμοκρασία στην οποία οι υδρατμοί συμπυκνώνονται. Κάτω από 16°C είναι ευχάριστα· πάνω από 20°C η αίσθηση είναι βαριά.'
    },
    wetBulb: {
      titleEn: 'Wet-Bulb Temperature',
      titleEl: 'Θερμοκρασία Υγρού Βολβού',
      bodyEn: 'Lowest temperature achievable by evaporative cooling. Above 26–28°C significantly limits the body’s ability to cool down via sweat.',
      bodyEl: 'Η χαμηλότερη θερμοκρασία μέσω εξάτμισης. Τιμές άνω των 26–28°C δυσκολεύουν τη φυσική ψύξη του σώματος.'
    },
    cloudBase: {
      titleEn: 'Cloud Base (LCL)',
      titleEl: 'Βάση Νεφών (LCL)',
      bodyEn: 'Lifting Condensation Level estimated from surface temperature and dew point (~125 m per °C spread). Useful for mountain hikers and pilots.',
      bodyEl: 'Εκτιμώμενο ύψος σχηματισμού νεφών (~125 m ανά °C διαφοράς T−Td). Χρήσιμο για ορειβασία και πτήσεις.'
    },
    pressure: {
      titleEn: 'Sea-Level Pressure & Isobars',
      titleEl: 'Ατμοσφαιρική Πίεση & Ισοβαρείς',
      bodyEn: 'Lines connect equal MSL pressure (hPa). Tightly packed isobars signal strong pressure gradients and brisk winds.',
      bodyEl: 'Γραμμές ίσης πίεσης (hPa). Πυκνές ισοβαρείς σημαίνουν απότομη βαροβαθμίδα και ισχυρούς ανέμους.'
    },
    fireRisk: {
      titleEn: 'Greek Fire Weather Risk (1–5)',
      titleEl: 'Δείκτης Κινδύνου Πυρκαγιάς (1–5)',
      bodyEn: 'Combines high temperature, low relative humidity, wind speed + gusts, and rain suppression to estimate wildfire spread potential.',
      bodyEl: 'Συνδυάζει υψηλή θερμοκρασία, χαμηλή υγρασία, άνεμο/ριπές και απουσία βροχής για εκτίμηση εξάπλωσης πυρκαγιάς.'
    },
    saharanDust: {
      titleEn: 'Saharan Dust Concentration',
      titleEl: 'Αφρικανική Σκόνη (μg/m³)',
      bodyEn: 'Airborne mineral dust transported from North Africa by southerly winds. Values above 45 μg/m³ create hazy skies and poorer air quality.',
      bodyEl: 'Μεταφορά σκόνης από τη Β. Αφρική με νοτιάδες. Τιμές άνω των 45 μg/m³ θολώνουν την ατμόσφαιρα.'
    },
    beaufort: {
      titleEn: 'Beaufort Wind Scale',
      titleEl: 'Κλίμακα Μποφόρ',
      bodyEn: 'Empirical scale (0–12 Bf) relating wind speed to observed sea and land effects. In Greece, 6 Bf (~22–27 kt) affects small craft.',
      bodyEl: 'Εμπειρική κλίμακα (0–12 Bf). Στην Ελλάδα, άνεμοι 6+ Bf (~22–27 kt) επηρεάζουν τη ναυσιπλοΐα.'
    }
  };

  global.METEOLAB_SCIENCE = {
    calcDewPointC,
    getDewPointComfortKey,
    calcWetBulbC,
    calcCloudBaseMeters,
    estimateFreezingLevelMeters,
    calcFireRisk,
    detectGreekWindRegime,
    calcSolarElevationDeg,
    calcSunTimes,
    calcMoonPhase,
    calcPressureTendency,
    evaluateHazards,
    calcActivityScores,
    buildForecastDigest,
    GLOSSARY
  };
})(window);
