(function () {
  'use strict';

  const D = window.METEOLAB_DATA;
  const S = window.METEOLAB_SCIENCE;
  const I = window.METEOLAB_I18N;

  const TILE_SOURCES = {
    clean: {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
      crossOrigin: 'anonymous'
    },
    street: {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
      crossOrigin: 'anonymous'
    },
    topo: {
      url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenTopoMap',
      maxZoom: 17,
      crossOrigin: 'anonymous'
    },
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Esri',
      maxZoom: 18,
      crossOrigin: 'anonymous'
    }
  };

  const PREFS_STORAGE_KEY = 'meteolab_prefs_v2';
  const USER_LOCATION_STORAGE_KEY = 'meteolab_user_location';
  const RECENT_SEARCH_KEY = 'meteolab_recent_searches_v2';
  const WEATHER_CACHE_KEY = 'meteolab_weather_cache_v2';

  const WIND_UNITS_ORDER = ['kt', 'kmh', 'ms', 'mph', 'bf'];
  const PRIMARY_FIELDS_ORDER = ['temp', 'feels', 'gusts', 'humidity', 'fire', 'off'];
  const PLAY_SPEEDS = [1, 2, 4];

  const DEFAULT_FAVORITES = [
    { key: 'place:37.8292,23.8819', label: 'DES High', type: 'point', lat: 37.8292, lon: 23.8819, category: 'School' },
    { key: 'station:athens', label: 'Athens', type: 'station', id: 'athens', lat: 37.9755, lon: 23.7180 },
    { key: 'station:thessaloniki', label: 'Thessaloniki', type: 'station', id: 'thessaloniki', lat: 40.6401, lon: 22.9444 },
    { key: 'station:santorini', label: 'Santorini', type: 'station', id: 'santorini', lat: 36.4166, lon: 25.4324 }
  ];

  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const darkMediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
      const legacyTheme = localStorage.getItem('meteolab_theme');
      if (legacyTheme === 'dark' || legacyTheme === 'light') {
        return { themeMode: legacyTheme };
      }
    } catch (_) {}
    return {};
  }

  const savedPrefs = loadPrefs();

  const state = {
    lang: savedPrefs.lang === 'el' ? 'el' : 'en',
    themeMode: ['light', 'dark', 'auto'].includes(savedPrefs.themeMode) ? savedPrefs.themeMode : 'light',
    theme: 'light', // resolved 'light' | 'dark'
    windUnit: WIND_UNITS_ORDER.includes(savedPrefs.windUnit) ? savedPrefs.windUnit : 'kt',
    tempUnit: savedPrefs.tempUnit === 'F' ? 'F' : 'C',
    pressureUnit: ['hpa', 'inhg', 'mmhg'].includes(savedPrefs.pressureUnit) ? savedPrefs.pressureUnit : 'hpa',
    distUnit: savedPrefs.distUnit === 'nm' ? 'nm' : 'km',
    mapEnabled: savedPrefs.mapEnabled !== undefined ? Boolean(savedPrefs.mapEnabled) : true,
    mapStyle: TILE_SOURCES[savedPrefs.mapStyle] ? savedPrefs.mapStyle : 'clean',
    primaryField: PRIMARY_FIELDS_ORDER.includes(savedPrefs.primaryField) ? savedPrefs.primaryField : 'temp',
    particlesVisible: savedPrefs.particlesVisible !== undefined ? Boolean(savedPrefs.particlesVisible) : true,
    barbsVisible: Boolean(savedPrefs.barbsVisible),
    cloudsVisible: savedPrefs.cloudsVisible !== undefined ? Boolean(savedPrefs.cloudsVisible) : true,
    rainVisible: savedPrefs.rainVisible !== undefined ? Boolean(savedPrefs.rainVisible) : true,
    pressureVisible: savedPrefs.pressureVisible !== undefined ? Boolean(savedPrefs.pressureVisible) : true,
    terminatorVisible: Boolean(savedPrefs.terminatorVisible),
    markersVisible: savedPrefs.markersVisible !== undefined ? Boolean(savedPrefs.markersVisible) : true,
    probeVisible: savedPrefs.probeVisible !== undefined ? Boolean(savedPrefs.probeVisible) : true,
    overlayOpacity: typeof savedPrefs.overlayOpacity === 'number' ? savedPrefs.overlayOpacity : 0.8,
    stationBadgeMode: ['auto', 'dots', 'pills'].includes(savedPrefs.stationBadgeMode) ? savedPrefs.stationBadgeMode : 'auto',
    particleDensity: ['low', 'normal', 'high'].includes(savedPrefs.particleDensity)
      ? savedPrefs.particleDensity
      : prefersReducedMotion
        ? 'low'
        : 'normal',
    paletteMode: savedPrefs.paletteMode === 'colorblind' ? 'colorblind' : 'standard',
    activePreset: savedPrefs.activePreset || 'default',
    favorites: Array.isArray(savedPrefs.favorites) ? savedPrefs.favorites : DEFAULT_FAVORITES.slice(),
    compareList: Array.isArray(savedPrefs.compareList) ? savedPrefs.compareList.slice(0, 4) : [],

    forecastIndex: 0,
    forecastFloat: 0,
    isPlaying: false,
    playSpeedIdx: 0,
    manualPinMode: false,
    measureMode: false,
    measurePoints: [],
    isMapMoving: false,
    zenMode: false,
    demoMode: false,

    detailTab: 'overview', // 'overview' | 'chart' | 'daily'
    layersTab: 'layers', // 'layers' | 'settings'
    detailMoreOpen: false,
    chartMode: 'temp', // 'temp' | 'wind' | 'rain' | 'pressure'
    helpTab: 'overview',

    anchorPoints: D.generateAnchorPoints(),
    anchorMatrix: [],
    stationData: D.GREECE_STATIONS.map((s) => ({ ...s, series: null })),
    userLocation: null,
    selectedItem: null,
    lastUpdated: null,
    isFetching: false,
    searchActiveIdx: -1,
    currentSearchItems: []
  };

  function resolveTheme(mode) {
    if (mode === 'auto') {
      return darkMediaQuery && darkMediaQuery.matches ? 'dark' : 'light';
    }
    return mode === 'dark' ? 'dark' : 'light';
  }
  state.theme = resolveTheme(state.themeMode);

  for (let r = 0; r < D.FIELD_CONFIG.anchorRows; r++) {
    state.anchorMatrix[r] = [];
  }
  state.anchorPoints.forEach((pt) => {
    state.anchorMatrix[pt.row][pt.col] = pt;
  });

  function savePrefs() {
    try {
      localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({
          lang: state.lang,
          themeMode: state.themeMode,
          windUnit: state.windUnit,
          tempUnit: state.tempUnit,
          pressureUnit: state.pressureUnit,
          distUnit: state.distUnit,
          mapEnabled: state.mapEnabled,
          mapStyle: state.mapStyle,
          primaryField: state.primaryField,
          particlesVisible: state.particlesVisible,
          barbsVisible: state.barbsVisible,
          cloudsVisible: state.cloudsVisible,
          rainVisible: state.rainVisible,
          pressureVisible: state.pressureVisible,
          terminatorVisible: state.terminatorVisible,
          markersVisible: state.markersVisible,
          probeVisible: state.probeVisible,
          overlayOpacity: state.overlayOpacity,
          stationBadgeMode: state.stationBadgeMode,
          particleDensity: state.particleDensity,
          paletteMode: state.paletteMode,
          activePreset: state.activePreset,
          favorites: state.favorites,
          compareList: state.compareList
        })
      );
    } catch (_) {}
  }

  function tr(key, vars) {
    return I.t(state.lang, key, vars);
  }

  const el = {
    mapContainer: document.getElementById('map'),
    overlayTL: document.querySelector('.map-overlay-tl'),
    overlayTR: document.querySelector('.map-overlay-tr'),
    overlayBR: document.querySelector('.map-overlay-br'),
    cursorProbe: document.getElementById('cursor-probe'),
    mapLegend: document.getElementById('map-legend'),
    legendToggle: document.getElementById('legend-toggle'),
    legendTitle: document.getElementById('legend-title'),
    legendRows: document.getElementById('legend-rows'),
    legendPrimaryRow: document.getElementById('legend-primary-row'),
    legendWindRow: document.getElementById('legend-wind-row'),
    legendRainRow: document.getElementById('legend-rain-row'),
    keyRainTitle: document.getElementById('key-rain-title'),
    keyRainUnit: document.getElementById('key-rain-unit'),
    keyPrimaryTitle: document.getElementById('key-primary-title'),
    keyPrimaryUnit: document.getElementById('key-primary-unit'),
    primaryKeyBar: document.getElementById('primary-key-bar'),
    primaryKeyTicks: document.getElementById('primary-key-ticks'),
    keyWindTitle: document.getElementById('key-wind-title'),
    windKeyUnit: document.getElementById('wind-key-unit'),
    windKeySwatches: document.getElementById('wind-key-swatches'),
    windKeyTicks: document.getElementById('wind-key-ticks'),
    timelinePill: document.querySelector('.timeline-pill'),
    locationSearchInput: document.getElementById('location-search-input'),
    searchSpinner: document.getElementById('search-spinner'),
    searchClear: document.getElementById('search-clear'),
    locationSearchResults: document.getElementById('location-search-results'),
    favoritesBar: document.getElementById('favorites-bar'),

    detailCard: document.getElementById('detail-card'),
    sheetHandle: document.getElementById('sheet-handle'),
    detailTitle: document.getElementById('detail-title'),
    detailSub: document.getElementById('detail-sub'),
    btnFavToggle: document.getElementById('btn-fav-toggle'),
    btnAddCompare: document.getElementById('btn-add-compare'),
    btnExportToggle: document.getElementById('btn-export-toggle'),
    exportMenu: document.getElementById('export-menu'),
    btnCopySummary: document.getElementById('btn-copy-summary'),
    btnExportCsv: document.getElementById('btn-export-csv'),
    btnShareLink: document.getElementById('btn-share-link'),
    btnPrintBriefing: document.getElementById('btn-print-briefing'),
    detailClose: document.getElementById('detail-close'),
    detailTabs: document.getElementById('detail-tabs'),
    detailBody: document.getElementById('detail-body'),

    btnToggleMap: document.getElementById('btn-toggle-map'),
    btnExtremes: document.getElementById('btn-extremes'),
    btnCompareOpen: document.getElementById('btn-compare-open'),
    compareCount: document.getElementById('compare-count'),
    btnLayers: document.getElementById('btn-layers'),
    btnHelp: document.getElementById('btn-help'),

    extremesPopover: document.getElementById('extremes-popover'),
    extremesTitle: document.getElementById('extremes-title'),
    extremesHour: document.getElementById('extremes-hour'),
    extremesBody: document.getElementById('extremes-body'),

    layersMenu: document.getElementById('layers-menu'),
    layersTabs: document.getElementById('layers-tabs'),
    layersPanelLayers: document.getElementById('layers-panel-layers'),
    layersPanelSettings: document.getElementById('layers-panel-settings'),
    langGroup: document.getElementById('lang-group'),
    tempUnitGroup: document.getElementById('temp-unit-group'),
    windUnitGroup: document.getElementById('wind-unit-group'),
    regionJumps: document.getElementById('region-jumps'),
    mapStyleGroup: document.getElementById('map-style-group'),
    primaryFieldGroup: document.getElementById('primary-field-group'),
    presetGroup: document.getElementById('preset-group'),
    toggleParticles: document.getElementById('toggle-particles'),
    toggleBarbs: document.getElementById('toggle-barbs'),
    toggleClouds: document.getElementById('toggle-clouds'),
    toggleRain: document.getElementById('toggle-rain'),
    togglePressure: document.getElementById('toggle-pressure'),
    toggleTerminator: document.getElementById('toggle-terminator'),
    toggleMarkers: document.getElementById('toggle-markers'),
    toggleProbe: document.getElementById('toggle-probe'),
    sliderOpacity: document.getElementById('slider-opacity'),
    opacityVal: document.getElementById('opacity-val'),
    badgesGroup: document.getElementById('badges-group'),
    densityGroup: document.getElementById('density-group'),
    paletteGroup: document.getElementById('palette-group'),
    pressureUnitGroup: document.getElementById('pressure-unit-group'),
    distUnitGroup: document.getElementById('dist-unit-group'),
    themeGroup: document.getElementById('theme-group'),

    btnManualPin: document.getElementById('btn-manual-pin'),
    btnMeasure: document.getElementById('btn-measure'),
    btnSnapshot: document.getElementById('btn-snapshot'),
    btnDemoMode: document.getElementById('btn-demo-mode'),
    liveDot: document.getElementById('live-dot'),
    statusText: document.getElementById('status-text'),
    btnRefresh: document.getElementById('btn-refresh'),
    refreshIcon: document.getElementById('refresh-icon'),

    alertBanner: document.getElementById('alert-banner'),
    alertMessage: document.getElementById('alert-message'),
    alertAction: document.getElementById('alert-action'),
    alertAction2: document.getElementById('alert-action-2'),
    alertClose: document.getElementById('alert-close'),

    btnPlayForecast: document.getElementById('btn-play-forecast'),
    playIcon: document.getElementById('play-icon'),
    forecastLabel: document.getElementById('forecast-label'),
    forecastSlider: document.getElementById('forecast-slider'),
    timelineEvents: document.getElementById('timeline-events'),
    btnPlaySpeed: document.getElementById('btn-play-speed'),

    btnZen: document.getElementById('btn-zen'),
    btnFullscreen: document.getElementById('btn-fullscreen'),
    btnLocate: document.getElementById('btn-locate'),
    btnZenExit: document.getElementById('btn-zen-exit'),

    compareDrawer: document.getElementById('compare-drawer'),
    compareTitle: document.getElementById('compare-title'),
    compareClear: document.getElementById('compare-clear'),
    compareClose: document.getElementById('compare-close'),
    compareBody: document.getElementById('compare-body'),

    contextMenu: document.getElementById('context-menu'),
    ctxInspect: document.getElementById('ctx-inspect'),
    ctxPin: document.getElementById('ctx-pin'),
    ctxCompare: document.getElementById('ctx-compare'),
    ctxMeasure: document.getElementById('ctx-measure'),
    ctxCopyCoords: document.getElementById('ctx-copy-coords'),

    glossaryPopover: document.getElementById('glossary-popover'),
    glossaryTitle: document.getElementById('glossary-title'),
    glossaryBody: document.getElementById('glossary-body'),
    glossaryClose: document.getElementById('glossary-close'),

    helpModal: document.getElementById('help-modal'),
    helpTitle: document.getElementById('help-title'),
    helpClose: document.getElementById('help-close'),
    helpTabs: document.getElementById('help-tabs'),
    helpBody: document.getElementById('help-body')
  };

  // Prevent map click/scroll propagation on floating UI chrome
  [
    el.overlayTL,
    el.overlayTR,
    el.overlayBR,
    el.mapLegend,
    el.timelinePill,
    el.alertBanner,
    el.compareDrawer,
    el.glossaryPopover,
    el.helpModal
  ].forEach((node) => {
    if (node) {
      L.DomEvent.disableClickPropagation(node);
      L.DomEvent.disableScrollPropagation(node);
    }
  });

  // ==================== LEAFLET MAP INITIALIZATION ====================
  const map = L.map('map', {
    center: D.GREECE_CENTER,
    zoom: D.GREECE_ZOOM,
    minZoom: 5.5,
    maxZoom: 17,
    zoomSnap: 0.25,
    zoomDelta: 0.5,
    maxBounds: D.GREECE_MAX_BOUNDS,
    maxBoundsViscosity: 1.0,
    zoomControl: false
  });
  L.control.zoom({ position: 'bottomright' }).addTo(map);

  const PANES = [
    ['graticulePane', 380],
    ['tempFieldPane', 410],
    ['cloudCoverPane', 415],
    ['rainFieldPane', 422],
    ['terminatorPane', 426],
    ['windParticlePane', 430],
    ['windBarbsPane', 434],
    ['pressureIsobarPane', 440],
    ['measurePane', 590],
    ['stationPane', 620],
    ['userPane', 650]
  ];
  PANES.forEach(([name, z]) => {
    map.createPane(name);
    map.getPane(name).style.zIndex = z;
  });

  const tileLayers = {};
  Object.keys(TILE_SOURCES).forEach((key) => {
    const cfg = TILE_SOURCES[key];
    tileLayers[key] = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      crossOrigin: cfg.crossOrigin
    });
  });

  const graticuleLayer = L.layerGroup().addTo(map);
  const measureLayer = L.layerGroup().addTo(map);
  const stationLayer = L.layerGroup().addTo(map);
  const userLocationLayer = L.layerGroup().addTo(map);

  // ==================== ADAPTIVE SCALAR CANVAS LAYER FACTORY ====================
  function createScalarCanvasLayer({ paneName, className, isVisible, getAlpha, shadeCell, afterDraw }) {
    return L.Layer.extend({
      onAdd(targetMap) {
        this._map = targetMap;
        this._canvas = L.DomUtil.create('canvas', className);
        this._ctx = this._canvas.getContext('2d');
        this._bufCanvas = document.createElement('canvas');
        this._bufCtx = this._bufCanvas.getContext('2d');
        this._imgData = null;

        targetMap.getPane(paneName).appendChild(this._canvas);
        targetMap.on('move moveend zoomend viewreset resize', this.redraw, this);
        this.redraw();
      },

      onRemove(targetMap) {
        targetMap.off('move moveend zoomend viewreset resize', this.redraw, this);
        if (this._canvas && this._canvas.parentNode) {
          this._canvas.parentNode.removeChild(this._canvas);
        }
        this._canvas = null;
        this._ctx = null;
        this._bufCanvas = null;
        this._bufCtx = null;
        this._imgData = null;
        this._map = null;
      },

      redraw() {
        if (!this._map || !this._canvas || !this._ctx) return;

        const size = this._map.getSize();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const topLeft = this._map.containerPointToLayerPoint([0, 0]);
        L.DomUtil.setPosition(this._canvas, topLeft);

        const targetW = Math.max(1, Math.round(size.x * dpr));
        const targetH = Math.max(1, Math.round(size.y * dpr));
        if (this._canvas.width !== targetW || this._canvas.height !== targetH) {
          this._canvas.width = targetW;
          this._canvas.height = targetH;
        }
        this._canvas.style.width = `${size.x}px`;
        this._canvas.style.height = `${size.y}px`;

        const ctx = this._ctx;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, size.x, size.y);

        if (isVisible() && state.anchorMatrix[0]?.[0]?.series && size.x >= 4 && size.y >= 4) {
          const div = state.isMapMoving ? 6 : 2.8;
          const bufW = Math.max(24, Math.min(280, Math.round(size.x / div)));
          const bufH = Math.max(24, Math.min(220, Math.round(size.y / div)));

          if (this._bufCanvas.width !== bufW || this._bufCanvas.height !== bufH) {
            this._bufCanvas.width = bufW;
            this._bufCanvas.height = bufH;
            this._imgData = this._bufCtx.createImageData(bufW, bufH);
          }

          const lons = new Float64Array(bufW);
          const lats = new Float64Array(bufH);
          for (let bx = 0; bx < bufW; bx++) {
            const px = ((bx + 0.5) / bufW) * size.x;
            lons[bx] = this._map.containerPointToLatLng([px, 0]).lng;
          }
          for (let by = 0; by < bufH; by++) {
            const py = ((by + 0.5) / bufH) * size.y;
            lats[by] = this._map.containerPointToLatLng([0, py]).lat;
          }

          const data = this._imgData.data;
          const timeVal = state.forecastFloat;
          const isDark = state.theme === 'dark';

          for (let by = 0; by < bufH; by++) {
            const lat = lats[by];
            const rowOffset = by * bufW * 4;
            for (let bx = 0; bx < bufW; bx++) {
              shadeCell(data, rowOffset + bx * 4, lat, lons[bx], timeVal, isDark);
            }
          }

          this._bufCtx.putImageData(this._imgData, 0, 0);

          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.globalAlpha = getAlpha(isDark);
          ctx.drawImage(this._bufCanvas, 0, 0, size.x, size.y);
          ctx.restore();
        }

        if (afterDraw) {
          afterDraw(ctx, this._map);
        }
      }
    });
  }

  // Primary Scalar Field Layer (Temp / Feels / Gusts / Humidity / Fire)
  const PrimaryScalarFieldLayer = createScalarCanvasLayer({
    paneName: 'tempFieldPane',
    className: 'temp-heatmap-canvas',
    isVisible: () => state.primaryField !== 'off',
    getAlpha: (isDark) => {
      const base = state.mapEnabled ? (isDark ? 0.5 : 0.44) : 0.85;
      return Math.min(0.95, base * state.overlayOpacity);
    },
    shadeCell: (data, idx, lat, lon, timeVal) => {
      const val = D.interpolateFieldValue(state.anchorMatrix, state.primaryField, lat, lon, timeVal);
      if (val == null) {
        data[idx + 3] = 0;
        return;
      }
      const rgb = D.sampleScalarLut(state.primaryField, val, state.paletteMode);
      if (!rgb) {
        data[idx + 3] = 0;
        return;
      }
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;
    },
    afterDraw: (ctx, targetMap) => {
      if (state.selectedItem && state.selectedItem.type === 'point') {
        const pt = targetMap.latLngToContainerPoint([state.selectedItem.lat, state.selectedItem.lon]);
        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = state.theme === 'dark' ? 'rgba(96, 165, 250, 0.28)' : 'rgba(29, 78, 216, 0.22)';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = state.theme === 'dark' ? '#60a5fa' : '#1d4ed8';
        ctx.stroke();
        ctx.restore();
      }
    }
  });
  const primaryFieldLayer = new PrimaryScalarFieldLayer().addTo(map);

  const CloudCoverLayer = createScalarCanvasLayer({
    paneName: 'cloudCoverPane',
    className: 'cloud-cover-canvas',
    isVisible: () => state.cloudsVisible,
    getAlpha: () => state.overlayOpacity,
    shadeCell: (data, idx, lat, lon, timeVal, isDark) => {
      const cc = D.interpolateCloudOnly(state.anchorMatrix, lat, lon, timeVal);
      if (cc == null || cc <= 18) {
        data[idx + 3] = 0;
        return;
      }
      const f = Math.min(1, (cc - 18) / 82);
      const curve = Math.pow(f, 1.3);
      if (isDark) {
        data[idx] = Math.round(226 + (203 - 226) * f);
        data[idx + 1] = Math.round(232 + (213 - 232) * f);
        data[idx + 2] = Math.round(240 + (225 - 240) * f);
        data[idx + 3] = Math.round(curve * (state.mapEnabled ? 118 : 96));
      } else {
        data[idx] = Math.round(255 + (226 - 255) * f);
        data[idx + 1] = Math.round(255 + (232 - 255) * f);
        data[idx + 2] = Math.round(255 + (240 - 255) * f);
        data[idx + 3] = Math.round(curve * (state.mapEnabled ? 152 : 124));
      }
    }
  });
  const cloudCoverLayer = new CloudCoverLayer().addTo(map);

  const RainFieldLayer = createScalarCanvasLayer({
    paneName: 'rainFieldPane',
    className: 'rain-field-canvas',
    isVisible: () => state.rainVisible,
    getAlpha: () => Math.min(1, state.overlayOpacity + 0.15),
    shadeCell: (data, idx, lat, lon, timeVal) => {
      const mm = D.interpolateRainOnly(state.anchorMatrix, lat, lon, timeVal);
      const rgba = D.rainToRgba(mm);
      data[idx] = rgba[0];
      data[idx + 1] = rgba[1];
      data[idx + 2] = rgba[2];
      data[idx + 3] = rgba[3];
    }
  });
  const rainFieldLayer = new RainFieldLayer().addTo(map);

  // ==================== SOLAR DAY / NIGHT TERMINATOR LAYER ====================
  function getForecastDate(stepIdx) {
    const sample = state.anchorMatrix[0]?.[0]?.series?.[Math.round(stepIdx)];
    if (sample && sample.time) {
      const parsed = new Date(sample.time);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    const base = state.lastUpdated || new Date();
    return new Date(base.getTime() + stepIdx * 3600000);
  }

  const TerminatorCanvasLayer = createScalarCanvasLayer({
    paneName: 'terminatorPane',
    className: 'terminator-canvas',
    isVisible: () => state.terminatorVisible,
    getAlpha: () => 1,
    shadeCell: (data, idx, lat, lon, timeVal, isDark) => {
      const dt = getForecastDate(timeVal);
      const elev = S.calcSolarElevationDeg(lat, lon, dt);
      if (elev >= 1.0) {
        data[idx + 3] = 0;
        return;
      }
      // Smooth twilight transition from +1° down to -12°
      const f = Math.min(1, Math.max(0, (1.0 - elev) / 13.0));
      data[idx] = isDark ? 4 : 15;
      data[idx + 1] = isDark ? 8 : 23;
      data[idx + 2] = isDark ? 20 : 42;
      data[idx + 3] = Math.round(f * (isDark ? 120 : 95));
    }
  });
  const terminatorLayer = new TerminatorCanvasLayer().addTo(map);

  // ==================== ZERO-GC TYPED-ARRAY WIND PARTICLES ====================
  const TRAIL_LEN = 12;
  const WindParticlesCanvasLayer = L.Layer.extend({
    onAdd(targetMap) {
      this._map = targetMap;
      this._canvas = L.DomUtil.create('canvas', 'wind-particles-canvas');
      this._ctx = this._canvas.getContext('2d');
      this._rafId = null;
      this._lastTs = 0;
      this._pausedForMove = false;
      this._count = 0;
      this._field = null;
      this._allocBuffers(0);

      targetMap.getPane('windParticlePane').appendChild(this._canvas);
      targetMap.on('movestart zoomstart', this._onMoveStart, this);
      targetMap.on('moveend zoomend viewreset resize', this._onMoveEnd, this);
      this._onVisibilityChange = () => {
        if (document.hidden) {
          this._stopLoop();
        } else if (state.particlesVisible) {
          this._lastTs = 0;
          this._startLoop();
        }
      };
      document.addEventListener('visibilitychange', this._onVisibilityChange);
      this.rebuildField();
    },

    onRemove(targetMap) {
      this._stopLoop();
      targetMap.off('movestart zoomstart', this._onMoveStart, this);
      targetMap.off('moveend zoomend viewreset resize', this._onMoveEnd, this);
      if (this._onVisibilityChange) {
        document.removeEventListener('visibilitychange', this._onVisibilityChange);
      }
      if (this._canvas && this._canvas.parentNode) {
        this._canvas.parentNode.removeChild(this._canvas);
      }
      this._canvas = null;
      this._ctx = null;
      this._map = null;
      this._field = null;
    },

    _allocBuffers(count) {
      this._count = count;
      this._px = new Float32Array(count);
      this._py = new Float32Array(count);
      this._age = new Float32Array(count);
      this._maxAge = new Float32Array(count);
      this._trailX = new Float32Array(count * TRAIL_LEN);
      this._trailY = new Float32Array(count * TRAIL_LEN);
      this._trailHead = new Uint8Array(count);
      this._trailLen = new Uint8Array(count);
    },

    _spawnAt(i, randomAge) {
      const f = this._field;
      const x = f.x0 + Math.random() * (f.x1 - f.x0);
      const y = f.y0 + Math.random() * (f.y1 - f.y0);
      const maxAge = 1.6 + Math.random() * 1.6;
      this._px[i] = x;
      this._py[i] = y;
      this._age[i] = randomAge ? Math.random() * maxAge : 0;
      this._maxAge[i] = maxAge;
      this._trailHead[i] = 0;
      this._trailLen[i] = 1;
      const base = i * TRAIL_LEN;
      this._trailX[base] = x;
      this._trailY[base] = y;
    },

    _onMoveStart() {
      this._pausedForMove = true;
      this._clearCanvas();
    },

    _onMoveEnd() {
      this._pausedForMove = false;
      this.rebuildField();
    },

    _syncCanvasSize() {
      if (!this._map || !this._canvas || !this._ctx) return null;
      const size = this._map.getSize();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const topLeft = this._map.containerPointToLayerPoint([0, 0]);
      L.DomUtil.setPosition(this._canvas, topLeft);

      const targetW = Math.max(1, Math.round(size.x * dpr));
      const targetH = Math.max(1, Math.round(size.y * dpr));
      if (this._canvas.width !== targetW || this._canvas.height !== targetH) {
        this._canvas.width = targetW;
        this._canvas.height = targetH;
      }
      this._canvas.style.width = `${size.x}px`;
      this._canvas.style.height = `${size.y}px`;
      this._ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return size;
    },

    _clearCanvas() {
      if (!this._map || !this._canvas || !this._ctx) return;
      const size = this._map.getSize();
      this._ctx.clearRect(0, 0, size.x, size.y);
    },

    _getSpeedBucket(speedKt) {
      if (speedKt < 5) return 0;
      if (speedKt < 10) return 1;
      if (speedKt < 16) return 2;
      if (speedKt < 22) return 3;
      if (speedKt < 30) return 4;
      return 5;
    },

    rebuildField() {
      if (!this._map || !this._canvas || !this._ctx) return;
      const size = this._syncCanvasSize();
      if (!size) return;

      if (!state.particlesVisible || !state.anchorMatrix[0]?.[0]?.series) {
        this._field = null;
        this._allocBuffers(0);
        this._clearCanvas();
        this._stopLoop();
        return;
      }

      const visW = size.x;
      const visH = size.y;
      if (visW < 16 || visH < 16) {
        this._field = null;
        this._allocBuffers(0);
        this._clearCanvas();
        this._stopLoop();
        return;
      }

      const step = 14;
      const cols = Math.max(2, Math.ceil(visW / step) + 1);
      const rows = Math.max(2, Math.ceil(visH / step) + 1);
      const vxArr = new Float32Array(rows * cols);
      const vyArr = new Float32Array(rows * cols);
      const spdArr = new Float32Array(rows * cols);

      for (let r = 0; r < rows; r++) {
        const py = Math.min(visH, r * step);
        for (let c = 0; c < cols; c++) {
          const px = Math.min(visW, c * step);
          const ll = this._map.containerPointToLatLng([px, py]);
          const cur = D.interpolateAnchorGrid(state.anchorMatrix, ll.lat, ll.lng, state.forecastIndex);
          const idx = r * cols + c;
          if (!cur) {
            vxArr[idx] = 0;
            vyArr[idx] = 0;
            spdArr[idx] = 0;
            continue;
          }
          const flowRad = (D.getFlowAngle(cur.wind_direction_10m) * Math.PI) / 180;
          const pxPerSec = 14 + Math.pow(Math.max(0, cur.wind_speed_10m), 0.85) * 6.8;
          vxArr[idx] = Math.sin(flowRad) * pxPerSec;
          vyArr[idx] = -Math.cos(flowRad) * pxPerSec;
          spdArr[idx] = cur.wind_speed_10m;
        }
      }

      this._field = { x0: 0, y0: 0, x1: visW, y1: visH, step, cols, rows, vxArr, vyArr, spdArr };

      const areaCount = Math.round((visW * visH) / 135);
      let targetCount = Math.max(1000, Math.min(2400, areaCount));
      if (state.particleDensity === 'low') targetCount = Math.round(targetCount * 0.45);
      else if (state.particleDensity === 'high') targetCount = Math.min(3400, Math.round(targetCount * 1.45));

      if (this._count !== targetCount) {
        this._allocBuffers(targetCount);
        for (let i = 0; i < targetCount; i++) this._spawnAt(i, true);
      } else {
        for (let i = 0; i < this._count; i++) {
          if (this._px[i] < 0 || this._px[i] > visW || this._py[i] < 0 || this._py[i] > visH) {
            this._spawnAt(i, true);
          }
        }
      }

      if (!document.hidden) {
        this._startLoop();
      }
    },

    _sampleField(px, py) {
      const f = this._field;
      if (!f || px < 0 || px > f.x1 || py < 0 || py > f.y1) return null;
      const fx = Math.max(0, Math.min(f.cols - 1.001, px / f.step));
      const fy = Math.max(0, Math.min(f.rows - 1.001, py / f.step));
      const c0 = fx | 0;
      const r0 = fy | 0;
      const c1 = Math.min(f.cols - 1, c0 + 1);
      const r1 = Math.min(f.rows - 1, r0 + 1);
      const tx = fx - c0;
      const ty = fy - r0;

      const i00 = r0 * f.cols + c0;
      const i01 = r0 * f.cols + c1;
      const i10 = r1 * f.cols + c0;
      const i11 = r1 * f.cols + c1;

      const w00 = (1 - tx) * (1 - ty);
      const w01 = tx * (1 - ty);
      const w10 = (1 - tx) * ty;
      const w11 = tx * ty;

      return {
        vx: f.vxArr[i00] * w00 + f.vxArr[i01] * w01 + f.vxArr[i10] * w10 + f.vxArr[i11] * w11,
        vy: f.vyArr[i00] * w00 + f.vyArr[i01] * w01 + f.vyArr[i10] * w10 + f.vyArr[i11] * w11,
        speedKt: f.spdArr[i00] * w00 + f.spdArr[i01] * w01 + f.spdArr[i10] * w10 + f.spdArr[i11] * w11
      };
    },

    setEnabled(enabled) {
      if (enabled) this.rebuildField();
      else {
        this._stopLoop();
        this._clearCanvas();
      }
    },

    _startLoop() {
      if (this._rafId != null) return;
      this._lastTs = 0;
      const stepFrame = (ts) => {
        this._rafId = requestAnimationFrame(stepFrame);
        this._tick(ts);
      };
      this._rafId = requestAnimationFrame(stepFrame);
    },

    _stopLoop() {
      if (this._rafId != null) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
      this._lastTs = 0;
    },

    _tick(ts) {
      if (!state.particlesVisible || this._pausedForMove || !this._field || !this._ctx || !this._map) return;
      if (!this._lastTs) {
        this._lastTs = ts;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
      this._lastTs = ts;

      const size = this._map.getSize();
      const ctx = this._ctx;
      ctx.clearRect(0, 0, size.x, size.y);

      const isDark = state.theme === 'dark';
      const palette = D.getWindPalette(state.theme, state.paletteMode);
      const bucketStarts = Array.from({ length: 6 }, () => []);
      const f = this._field;

      for (let i = 0; i < this._count; i++) {
        this._age[i] += dt;
        const vec = this._sampleField(this._px[i], this._py[i]);
        if (!vec || this._age[i] >= this._maxAge[i]) {
          this._spawnAt(i, false);
          continue;
        }
        const nx = this._px[i] + vec.vx * dt;
        const ny = this._py[i] + vec.vy * dt;
        if (nx < 0 || nx > f.x1 || ny < 0 || ny > f.y1) {
          this._spawnAt(i, false);
          continue;
        }
        this._px[i] = nx;
        this._py[i] = ny;

        const nextHead = (this._trailHead[i] + 1) % TRAIL_LEN;
        this._trailHead[i] = nextHead;
        const base = i * TRAIL_LEN;
        this._trailX[base + nextHead] = nx;
        this._trailY[base + nextHead] = ny;
        if (this._trailLen[i] < TRAIL_LEN) {
          this._trailLen[i]++;
        }
        if (this._trailLen[i] >= 2) {
          bucketStarts[this._getSpeedBucket(vec.speedKt)].push(i);
        }
      }

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.5)' : 'rgba(255, 255, 255, 0.5)';
      ctx.shadowBlur = 1.2;

      const bands = [
        { fromFrac: 0, toFrac: 0.38, alpha: isDark ? 0.25 : 0.28, width: 1.0 },
        { fromFrac: 0.35, toFrac: 0.74, alpha: isDark ? 0.58 : 0.58, width: 1.45 },
        { fromFrac: 0.70, toFrac: 1.0, alpha: isDark ? 0.94 : 0.9, width: 1.85 }
      ];

      for (let b = 0; b < 6; b++) {
        const list = bucketStarts[b];
        if (!list.length) continue;
        ctx.strokeStyle = palette[b].color;

        for (let bandIdx = 0; bandIdx < 3; bandIdx++) {
          const band = bands[bandIdx];
          ctx.globalAlpha = band.alpha;
          ctx.lineWidth = band.width;
          ctx.beginPath();

          for (let k = 0; k < list.length; k++) {
            const pIdx = list[k];
            const len = this._trailLen[pIdx];
            const head = this._trailHead[pIdx];
            const startStep = Math.floor((len - 1) * band.fromFrac);
            const endStep = Math.ceil((len - 1) * band.toFrac);
            if (endStep <= startStep) continue;

            const base = pIdx * TRAIL_LEN;
            for (let s = startStep; s <= endStep; s++) {
              const offsetFromOldest = len - 1 - s;
              const ringIdx = (head - offsetFromOldest + TRAIL_LEN) % TRAIL_LEN;
              const x = this._trailX[base + ringIdx];
              const y = this._trailY[base + ringIdx];
              if (s === startStep) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
          }
          ctx.stroke();
        }
      }

      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  });
  const windParticlesLayer = new WindParticlesCanvasLayer().addTo(map);

  // ==================== SYNOPTIC WIND BARBS CANVAS LAYER ====================
  const WindBarbsCanvasLayer = L.Layer.extend({
    onAdd(targetMap) {
      this._map = targetMap;
      this._canvas = L.DomUtil.create('canvas', 'wind-barbs-canvas');
      this._ctx = this._canvas.getContext('2d');
      targetMap.getPane('windBarbsPane').appendChild(this._canvas);
      targetMap.on('moveend zoomend viewreset resize', this.redraw, this);
      targetMap.on('movestart', this._clear, this);
      this.redraw();
    },

    onRemove(targetMap) {
      targetMap.off('moveend zoomend viewreset resize', this.redraw, this);
      targetMap.off('movestart', this._clear, this);
      if (this._canvas && this._canvas.parentNode) this._canvas.parentNode.removeChild(this._canvas);
      this._canvas = null;
      this._ctx = null;
      this._map = null;
    },

    _clear() {
      if (!this._ctx || !this._map) return;
      const s = this._map.getSize();
      this._ctx.clearRect(0, 0, s.x, s.y);
    },

    _drawBarb(ctx, x, y, speedKt, dirFromDeg) {
      ctx.save();
      ctx.translate(x, y);
      if (speedKt < 2.5) {
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }
      // Rotate so shaft points into wind-from direction (0° = North = -Y)
      ctx.rotate((dirFromDeg * Math.PI) / 180);
      const staffLen = 22;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -staffLen);

      let rem = Math.round(speedKt / 5) * 5;
      let pos = -staffLen;
      while (rem >= 50 && pos < -6) {
        ctx.moveTo(0, pos);
        ctx.lineTo(9, pos + 3);
        ctx.lineTo(0, pos + 6);
        pos += 6.5;
        rem -= 50;
      }
      while (rem >= 10 && pos < -4) {
        ctx.moveTo(0, pos);
        ctx.lineTo(9, pos - 3);
        pos += 4;
        rem -= 10;
      }
      if (rem >= 5) {
        ctx.moveTo(0, pos);
        ctx.lineTo(5, pos - 1.8);
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },

    redraw() {
      if (!this._map || !this._canvas || !this._ctx) return;
      const size = this._map.getSize();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const topLeft = this._map.containerPointToLayerPoint([0, 0]);
      L.DomUtil.setPosition(this._canvas, topLeft);
      this._canvas.width = Math.max(1, Math.round(size.x * dpr));
      this._canvas.height = Math.max(1, Math.round(size.y * dpr));
      this._canvas.style.width = `${size.x}px`;
      this._canvas.style.height = `${size.y}px`;

      const ctx = this._ctx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.x, size.y);

      if (!state.barbsVisible || !state.anchorMatrix[0]?.[0]?.series) return;

      const isDark = state.theme === 'dark';
      ctx.strokeStyle = isDark ? 'rgba(241, 245, 249, 0.85)' : 'rgba(15, 23, 42, 0.82)';
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const step = 72;
      for (let py = 54; py < size.y - 54; py += step) {
        for (let px = 48; px < size.x - 48; px += step) {
          const ll = this._map.containerPointToLatLng([px, py]);
          const cur = D.interpolateAnchorGrid(state.anchorMatrix, ll.lat, ll.lng, state.forecastIndex);
          if (cur) {
            this._drawBarb(ctx, px, py, cur.wind_speed_10m, cur.wind_direction_10m);
          }
        }
      }
    }
  });
  const windBarbsLayer = new WindBarbsCanvasLayer().addTo(map);

  // ==================== SYNOPTIC AIR PRESSURE ISOBAR LAYER ====================
  const PressureIsobarLayer = L.Layer.extend({
    onAdd(targetMap) {
      this._map = targetMap;
      this._canvas = L.DomUtil.create('canvas', 'pressure-isobar-canvas');
      this._ctx = this._canvas.getContext('2d');
      targetMap.getPane('pressureIsobarPane').appendChild(this._canvas);
      targetMap.on('move moveend zoomend viewreset resize', this.redraw, this);
      this.redraw();
    },

    onRemove(targetMap) {
      targetMap.off('move moveend zoomend viewreset resize', this.redraw, this);
      if (this._canvas && this._canvas.parentNode) this._canvas.parentNode.removeChild(this._canvas);
      this._canvas = null;
      this._ctx = null;
      this._map = null;
    },

    _smoothField(grid, rows, cols, passes) {
      let src = grid;
      const dst = new Float64Array(rows * cols);
      for (let p = 0; p < passes; p++) {
        for (let r = 0; r < rows; r++) {
          const rowOff = r * cols;
          for (let c = 0; c < cols; c++) {
            const cl = Math.max(0, c - 1);
            const cr = Math.min(cols - 1, c + 1);
            dst[rowOff + c] = 0.25 * src[rowOff + cl] + 0.5 * src[rowOff + c] + 0.25 * src[rowOff + cr];
          }
        }
        for (let r = 0; r < rows; r++) {
          const ru = Math.max(0, r - 1) * cols;
          const rm = r * cols;
          const rd = Math.min(rows - 1, r + 1) * cols;
          for (let c = 0; c < cols; c++) {
            src[rm + c] = 0.25 * dst[ru + c] + 0.5 * dst[rm + c] + 0.25 * dst[rd + c];
          }
        }
      }
      return src;
    },

    _extractLevelSegments(field, rows, cols, cellW, cellH, level) {
      const segments = [];
      const edgeFrac = (va, vb) => {
        const diff = vb - va;
        if (Math.abs(diff) < 1e-6) return 0.5;
        return Math.max(0, Math.min(1, (level - va) / diff));
      };
      const EDGE_MAP = {
        1: [['L', 'B']],
        2: [['B', 'R']],
        3: [['L', 'R']],
        4: [['T', 'R']],
        6: [['T', 'B']],
        7: [['T', 'L']],
        8: [['T', 'L']],
        9: [['T', 'B']],
        11: [['T', 'R']],
        12: [['L', 'R']],
        13: [['B', 'R']],
        14: [['L', 'B']]
      };

      for (let r = 0; r < rows - 1; r++) {
        const y0 = r * cellH;
        const y1 = (r + 1) * cellH;
        const rOff0 = r * cols;
        const rOff1 = (r + 1) * cols;
        for (let c = 0; c < cols - 1; c++) {
          const v0 = field[rOff0 + c];
          const v1 = field[rOff0 + c + 1];
          const v2 = field[rOff1 + c + 1];
          const v3 = field[rOff1 + c];
          const code = (v0 >= level ? 8 : 0) | (v1 >= level ? 4 : 0) | (v2 >= level ? 2 : 0) | (v3 >= level ? 1 : 0);
          if (code === 0 || code === 15) continue;

          let pairs = EDGE_MAP[code];
          if (!pairs) {
            const center = 0.25 * (v0 + v1 + v2 + v3);
            if (code === 5) pairs = center >= level ? [['T', 'L'], ['B', 'R']] : [['T', 'R'], ['L', 'B']];
            else pairs = center >= level ? [['T', 'R'], ['L', 'B']] : [['T', 'L'], ['B', 'R']];
          }

          const x0 = c * cellW;
          const x1 = (c + 1) * cellW;
          const edgePt = (edge) => {
            if (edge === 'T') return [x0 + edgeFrac(v0, v1) * cellW, y0];
            if (edge === 'R') return [x1, y0 + edgeFrac(v1, v2) * cellH];
            if (edge === 'B') return [x0 + edgeFrac(v3, v2) * cellW, y1];
            return [x0, y0 + edgeFrac(v0, v3) * cellH];
          };
          for (let i = 0; i < pairs.length; i++) {
            const pA = edgePt(pairs[i][0]);
            const pB = edgePt(pairs[i][1]);
            segments.push([pA[0], pA[1], pB[0], pB[1]]);
          }
        }
      }
      return segments;
    },

    _findPressureCenters(field, rows, cols, cellW, cellH, pMean, size) {
      let bestHigh = null;
      let bestLow = null;
      for (let r = 4; r <= rows - 5; r++) {
        const y = r * cellH;
        if (y < 78 || y > size.y - 96) continue;
        for (let c = 4; c <= cols - 5; c++) {
          const x = c * cellW;
          if (x < 95 || x > size.x - 95) continue;
          const val = field[r * cols + c];
          let isMax = val >= pMean + 0.7;
          let isMin = val <= pMean - 0.7;
          if (!isMax && !isMin) continue;
          for (let dr = -3; dr <= 3 && (isMax || isMin); dr++) {
            for (let dc = -3; dc <= 3; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nb = field[(r + dr) * cols + (c + dc)];
              if (isMax && nb >= val) isMax = false;
              if (isMin && nb <= val) isMin = false;
            }
          }
          if (isMax && (!bestHigh || val > bestHigh.val)) bestHigh = { type: 'H', x, y, val };
          if (isMin && (!bestLow || val < bestLow.val)) bestLow = { type: 'L', x, y, val };
        }
      }
      const centers = [];
      if (bestHigh) centers.push(bestHigh);
      if (bestLow) centers.push(bestLow);
      return centers;
    },

    redraw() {
      if (!this._map || !this._canvas || !this._ctx) return;
      const size = this._map.getSize();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const topLeft = this._map.containerPointToLayerPoint([0, 0]);
      L.DomUtil.setPosition(this._canvas, topLeft);

      const targetW = Math.max(1, Math.round(size.x * dpr));
      const targetH = Math.max(1, Math.round(size.y * dpr));
      if (this._canvas.width !== targetW || this._canvas.height !== targetH) {
        this._canvas.width = targetW;
        this._canvas.height = targetH;
      }
      this._canvas.style.width = `${size.x}px`;
      this._canvas.style.height = `${size.y}px`;

      const ctx = this._ctx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.x, size.y);

      if (!state.pressureVisible || !state.anchorMatrix[0]?.[0]?.series) return;
      if (size.x < 16 || size.y < 16) return;

      const cols = 48;
      const rows = 36;
      const cellW = size.x / (cols - 1);
      const cellH = size.y / (rows - 1);
      const lons = new Float64Array(cols);
      const lats = new Float64Array(rows);
      for (let c = 0; c < cols; c++) lons[c] = this._map.containerPointToLatLng([c * cellW, 0]).lng;
      for (let r = 0; r < rows; r++) lats[r] = this._map.containerPointToLatLng([0, r * cellH]).lat;

      const rawField = new Float64Array(rows * cols);
      const timeVal = state.forecastFloat;
      for (let r = 0; r < rows; r++) {
        const lat = lats[r];
        const rowOff = r * cols;
        for (let c = 0; c < cols; c++) {
          const p = D.interpolatePressureOnly(state.anchorMatrix, lat, lons[c], timeVal);
          if (p == null || !Number.isFinite(p)) return;
          rawField[rowOff + c] = p;
        }
      }

      const field = this._smoothField(rawField, rows, cols, 2);
      let pMin = Infinity;
      let pMax = -Infinity;
      let pSum = 0;
      for (let i = 0; i < field.length; i++) {
        const v = field[i];
        if (v < pMin) pMin = v;
        if (v > pMax) pMax = v;
        pSum += v;
      }
      const range = pMax - pMin;
      if (!Number.isFinite(range) || range < 0.05) return;

      const pMean = pSum / field.length;
      const step = range < 1.8 ? 0.5 : range < 7 ? 1 : range < 20 ? 2 : 4;
      const startLevel = Math.ceil(pMin / step) * step;

      const isDark = state.theme === 'dark';
      const majorStroke = isDark ? 'rgba(241, 245, 249, 0.64)' : 'rgba(15, 23, 42, 0.54)';
      const minorStroke = isDark ? 'rgba(241, 245, 249, 0.34)' : 'rgba(15, 23, 42, 0.30)';
      const haloStroke = isDark ? 'rgba(18, 20, 24, 0.86)' : 'rgba(255, 255, 255, 0.88)';
      const labelInk = isDark ? 'rgba(241, 245, 249, 0.94)' : 'rgba(15, 23, 42, 0.88)';

      const placedLabels = [];
      const isFarFromLabels = (x, y, minDist) => {
        const minDistSq = minDist * minDist;
        for (let i = 0; i < placedLabels.length; i++) {
          const dx = x - placedLabels[i].x;
          const dy = y - placedLabels[i].y;
          if (dx * dx + dy * dy < minDistSq) return false;
        }
        return true;
      };

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const pendingLabels = [];
      for (let rawLvl = startLevel; rawLvl <= pMax + 1e-6; rawLvl += step) {
        const level = Math.round(rawLvl * 10) / 10;
        const segments = this._extractLevelSegments(field, rows, cols, cellW, cellH, level);
        if (!segments.length) continue;

        const modBase = step >= 2 ? 4 : 2;
        const isMajor = Math.abs(Math.round(level / modBase) * modBase - level) < 0.01;
        ctx.strokeStyle = isMajor ? majorStroke : minorStroke;
        ctx.lineWidth = isMajor ? 1.45 : 0.95;
        ctx.beginPath();
        for (let i = 0; i < segments.length; i++) {
          const seg = segments[i];
          ctx.moveTo(seg[0], seg[1]);
          ctx.lineTo(seg[2], seg[3]);
        }
        ctx.stroke();

        const safeSegs = [];
        for (let i = 0; i < segments.length; i++) {
          const seg = segments[i];
          const mx = 0.5 * (seg[0] + seg[2]);
          const my = 0.5 * (seg[1] + seg[3]);
          if (mx >= 76 && mx <= size.x - 76 && my >= 64 && my <= size.y - 78) {
            safeSegs.push({ x: mx, y: my });
          }
        }
        if (safeSegs.length) {
          const picks = safeSegs.length >= 6 ? [0.35, 0.7] : [0.5];
          const text = `${Number.isInteger(level) ? level : level.toFixed(1)} hPa`;
          for (let p = 0; p < picks.length; p++) {
            const pt = safeSegs[Math.min(safeSegs.length - 1, Math.floor(safeSegs.length * picks[p]))];
            if (isFarFromLabels(pt.x, pt.y, 95)) {
              placedLabels.push(pt);
              pendingLabels.push({ x: pt.x, y: pt.y, text });
            }
          }
        }
      }

      ctx.font = "600 10.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = haloStroke;
      ctx.fillStyle = labelInk;
      for (let i = 0; i < pendingLabels.length; i++) {
        const lbl = pendingLabels[i];
        ctx.strokeText(lbl.text, lbl.x, lbl.y);
        ctx.fillText(lbl.text, lbl.x, lbl.y);
      }

      const centers = this._findPressureCenters(field, rows, cols, cellW, cellH, pMean, size);
      const refIdx = state.forecastIndex >= 3 ? state.forecastIndex - 3 : Math.min(D.FORECAST_STEPS - 1, state.forecastIndex + 3);
      for (let i = 0; i < centers.length; i++) {
        const center = centers[i];
        if (!isFarFromLabels(center.x, center.y, 65)) continue;
        placedLabels.push({ x: center.x, y: center.y });

        const ll = this._map.containerPointToLatLng([center.x, center.y]);
        const pNow = D.interpolatePressureOnly(state.anchorMatrix, ll.lat, ll.lng, state.forecastIndex);
        const pRef = D.interpolatePressureOnly(state.anchorMatrix, ll.lat, ll.lng, refIdx);
        let tendArrow = '→';
        if (pNow != null && pRef != null) {
          const dP = state.forecastIndex >= 3 ? pNow - pRef : pRef - pNow;
          if (dP >= 0.6) tendArrow = '↗';
          else if (dP <= -0.6) tendArrow = '↘';
        }

        const color = center.type === 'H' ? (isDark ? '#60a5fa' : '#1d4ed8') : isDark ? '#f87171' : '#dc2626';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = "700 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
        ctx.lineWidth = 4;
        ctx.strokeStyle = haloStroke;
        ctx.fillStyle = color;
        ctx.strokeText(center.type, center.x, center.y - 6);
        ctx.fillText(center.type, center.x, center.y - 6);

        ctx.font = "600 10px -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif";
        ctx.lineWidth = 3.2;
        const valText = `${Math.round(center.val)} hPa ${tendArrow}`;
        ctx.strokeText(valText, center.x, center.y + 8);
        ctx.fillText(valText, center.x, center.y + 8);
      }
    }
  });
  const pressureIsobarLayer = new PressureIsobarLayer().addTo(map);

  // ==================== HELPERS & I18N SYNC ====================
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showAlert(message, actionLabel = '', onAction = null, actionLabel2 = '', onAction2 = null) {
    el.alertMessage.textContent = message;
    if (actionLabel && onAction) {
      el.alertAction.textContent = actionLabel;
      el.alertAction.classList.remove('hidden');
      el.alertAction.onclick = () => {
        hideAlert();
        onAction();
      };
    } else {
      el.alertAction.classList.add('hidden');
      el.alertAction.onclick = null;
    }

    if (actionLabel2 && onAction2) {
      el.alertAction2.textContent = actionLabel2;
      el.alertAction2.classList.remove('hidden');
      el.alertAction2.onclick = () => {
        hideAlert();
        onAction2();
      };
    } else {
      el.alertAction2.classList.add('hidden');
      el.alertAction2.onclick = null;
    }

    el.alertBanner.classList.remove('hidden');
  }

  function hideAlert() {
    el.alertBanner.classList.add('hidden');
  }

  function setStatus(mode, text) {
    el.liveDot.classList.remove('loading', 'error');
    if (mode === 'loading') el.liveDot.classList.add('loading');
    if (mode === 'error') el.liveDot.classList.add('error');
    el.statusText.textContent = text;
  }

  function lockMinZoomToGreece() {
    const minZ = Math.max(5.5, Math.ceil(map.getBoundsZoom(D.GREECE_MAX_BOUNDS, true) * 4) / 4);
    map.setMinZoom(minZ);
    if (map.getZoom() < minZ) map.setZoom(minZ);
  }

  function fitGreeceView(animate = true) {
    const minZ = Math.max(5.5, Math.ceil(map.getBoundsZoom(D.GREECE_MAX_BOUNDS, true) * 4) / 4);
    map.setMinZoom(minZ);
    map.setView(D.GREECE_CENTER, minZ, { animate });
  }

  function flyToWithCardPadding(lat, lon, targetZoom) {
    const cardOpen = !el.detailCard.classList.contains('hidden') && window.innerWidth > 780;
    if (!cardOpen) {
      map.flyTo([lat, lon], targetZoom, { animate: true, duration: 0.7 });
      return;
    }
    const targetPoint = map.project([lat, lon], targetZoom);
    // Offset slightly left in screen space so the inspected point appears right of the 332px card
    const offsetPoint = L.point(targetPoint.x - 140, targetPoint.y);
    const offsetLatLng = map.unproject(offsetPoint, targetZoom);
    map.flyTo(offsetLatLng, targetZoom, { animate: true, duration: 0.7 });
  }

  function syncStaticLabels() {
    document.documentElement.lang = state.lang;
    document.title = tr('appTitle');
    el.locationSearchInput.placeholder = tr('searchPlaceholder');
    el.btnToggleMap.textContent = tr('map');
    el.btnLayers.textContent = tr('layers');
    el.legendTitle.textContent = tr('legendTitle');
    el.btnManualPin.textContent = state.manualPinMode ? tr('clickMapToPin') : tr('pinOnMap');
    el.btnMeasure.textContent = tr('measure');
    el.btnSnapshot.textContent = tr('snapshot');
    el.btnDemoMode.textContent = tr('demoMode');
    el.btnZen.textContent = tr('zenModeBtn');
    el.btnFullscreen.textContent = tr('fullscreenBtn');
    el.btnZenExit.textContent = tr('zenExit');

    // Layers / Settings tabs
    el.layersTabs.querySelectorAll('.detail-tab').forEach((btn) => {
      const k = btn.getAttribute('data-ltab');
      btn.textContent = tr(k === 'settings' ? 'tabSettings' : 'tabLayers');
      btn.classList.toggle('active', k === state.layersTab);
      btn.setAttribute('aria-selected', String(k === state.layersTab));
    });
    el.layersPanelLayers.classList.toggle('hidden', state.layersTab !== 'layers');
    el.layersPanelSettings.classList.toggle('hidden', state.layersTab !== 'settings');

    el.langGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-lang') === state.lang);
    });
    el.tempUnitGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-tunit') === state.tempUnit);
    });
    el.windUnitGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-wunit') === state.windUnit);
    });

    el.keyRainTitle.textContent = tr('rain');
    el.keyWindTitle.textContent = tr('wind');
    el.extremesTitle.textContent = tr('extremesTitle');
    el.compareTitle.textContent = tr('compareTitle');
    el.compareClear.textContent = tr('clearAll');
    el.helpTitle.textContent = tr('helpTitle');

    el.btnCopySummary.textContent = tr('copySummary');
    el.btnExportCsv.textContent = tr('exportCsv');
    el.btnShareLink.textContent = tr('shareLink');
    el.btnPrintBriefing.textContent = tr('printBriefing');

    el.ctxInspect.textContent = tr('ctxInspect');
    el.ctxPin.textContent = tr('ctxPin');
    el.ctxCompare.textContent = tr('ctxCompare');
    el.ctxMeasure.textContent = tr('ctxMeasure');
    el.ctxCopyCoords.textContent = tr('ctxCopyCoords');

    // Detail tabs
    const tabMap = { overview: 'tabOverview', chart: 'tabChart', daily: 'tabDaily' };
    el.detailTabs.querySelectorAll('.detail-tab').forEach((btn) => {
      const k = btn.getAttribute('data-tab');
      btn.textContent = tr(tabMap[k]);
      btn.classList.toggle('active', k === state.detailTab);
      btn.setAttribute('aria-selected', String(k === state.detailTab));
    });

    // Help tabs
    const hTabMap = { overview: 'helpTabOverview', science: 'helpTabScience', shortcuts: 'helpTabShortcuts' };
    el.helpTabs.querySelectorAll('.detail-tab').forEach((btn) => {
      const k = btn.getAttribute('data-htab');
      btn.textContent = tr(hTabMap[k]);
      btn.classList.toggle('active', k === state.helpTab);
    });

    // Data-i18n labels inside layers menu
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      node.textContent = tr(node.getAttribute('data-i18n'));
    });

    // Region buttons
    el.regionJumps.querySelectorAll('[data-region]').forEach((btn) => {
      const rKey = btn.getAttribute('data-region');
      if (D.REGIONS[rKey]) btn.textContent = tr(D.REGIONS[rKey].labelKey);
    });

    // Map styles
    el.mapStyleGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      const s = btn.getAttribute('data-style');
      btn.textContent = tr(s);
      btn.classList.toggle('active', s === state.mapStyle);
    });

    // Primary field buttons
    const fMap = { temp: 'fieldTemp', feels: 'fieldFeels', gusts: 'fieldGusts', humidity: 'fieldHumidity', fire: 'fieldFire', off: 'fieldOff' };
    el.primaryFieldGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      const f = btn.getAttribute('data-field');
      btn.textContent = tr(fMap[f]);
      btn.classList.toggle('active', f === state.primaryField);
    });

    // Presets
    const pMap = { default: 'presetDefault', sailing: 'presetSailing', storm: 'presetStorm', fire: 'presetFire' };
    el.presetGroup.querySelectorAll('.chip-btn').forEach((btn) => {
      const p = btn.getAttribute('data-preset');
      btn.textContent = tr(pMap[p]);
      btn.classList.toggle('active', p === state.activePreset);
    });

    // Preference groups
    el.badgesGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      const v = btn.getAttribute('data-badges');
      btn.textContent = tr(v === 'auto' ? 'badgesAuto' : v === 'dots' ? 'badgesDots' : 'badgesPills');
      btn.classList.toggle('active', v === state.stationBadgeMode);
    });
    el.densityGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      const v = btn.getAttribute('data-density');
      btn.textContent = tr(v === 'low' ? 'densityLow' : v === 'high' ? 'densityHigh' : 'densityNormal');
      btn.classList.toggle('active', v === state.particleDensity);
    });
    el.paletteGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      const v = btn.getAttribute('data-palette');
      btn.textContent = tr(v === 'colorblind' ? 'paletteColorblind' : 'paletteStandard');
      btn.classList.toggle('active', v === state.paletteMode);
    });
    el.pressureUnitGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-punit') === state.pressureUnit);
    });
    el.distUnitGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-dunit') === state.distUnit);
    });
    el.themeGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      const v = btn.getAttribute('data-theme');
      btn.textContent = tr(v === 'dark' ? 'themeDark' : v === 'auto' ? 'themeAuto' : 'themeLight');
      btn.classList.toggle('active', v === state.themeMode);
    });

    el.toggleParticles.checked = state.particlesVisible;
    el.toggleBarbs.checked = state.barbsVisible;
    el.toggleClouds.checked = state.cloudsVisible;
    el.toggleRain.checked = state.rainVisible;
    el.togglePressure.checked = state.pressureVisible;
    el.toggleTerminator.checked = state.terminatorVisible;
    el.toggleMarkers.checked = state.markersVisible;
    el.toggleProbe.checked = state.probeVisible;
    el.sliderOpacity.value = String(Math.round(state.overlayOpacity * 100));
    el.opacityVal.textContent = `${Math.round(state.overlayOpacity * 100)}%`;
  }

  function renderKeys() {
    el.windKeyUnit.textContent = D.getWindUnitLabel(state.windUnit);
    const palette = D.getWindPalette(state.theme, state.paletteMode);
    el.windKeySwatches.innerHTML = palette
      .map((tier) => `<span class="wind-key-swatch" style="background:${tier.color}" title="${tier.label}"></span>`)
      .join('');

    const ticksKt = [0, 5, 10, 16, 22, 30];
    el.windKeyTicks.innerHTML = ticksKt
      .map((kt) => {
        if (state.windUnit === 'bf') return `<span>${D.getBeaufort(kt).scale}</span>`;
        const val = Math.round(D.convertWind(kt, state.windUnit));
        return `<span>${val}${kt === 30 ? '+' : ''}</span>`;
      })
      .join('');

    // Dynamic Primary Scalar Field Key
    const legend = D.FIELD_LEGENDS[state.primaryField];
    if (legend) {
      el.keyPrimaryTitle.textContent = tr(legend.titleKey);
      let unitText = '';
      let ticks = [];
      if (state.primaryField === 'temp' || state.primaryField === 'feels') {
        unitText = `°${state.tempUnit}`;
        ticks = state.tempUnit === 'F' ? legend.ticksF : legend.ticksC;
      } else if (state.primaryField === 'gusts') {
        unitText = D.getWindUnitLabel(state.windUnit);
        ticks = [0, 15, 30, 45].map((kt) =>
          state.windUnit === 'bf' ? `${D.getBeaufort(kt).scale}` : `${Math.round(D.convertWind(kt, state.windUnit))}${kt === 45 ? '+' : ''}`
        );
      } else if (state.primaryField === 'humidity') {
        unitText = '%';
        ticks = legend.ticksRaw;
      } else if (state.primaryField === 'fire') {
        unitText = '1–5';
        ticks = legend.ticksRaw;
      }
      el.keyPrimaryUnit.textContent = unitText;
      el.primaryKeyBar.style.background = state.paletteMode === 'colorblind' && legend.gradientCb ? legend.gradientCb : legend.gradient;
      el.primaryKeyTicks.innerHTML = ticks.map((tk) => `<span>${tk}</span>`).join('');
    }
    el.keyRainUnit.textContent = state.distUnit === 'nm' || state.tempUnit === 'F' ? 'mm/h' : 'mm/h';
  }

  function syncKeyVisibility() {
    const showPrimary = state.primaryField !== 'off';
    const showWind = state.particlesVisible;
    const showRain = state.rainVisible;
    el.legendPrimaryRow.classList.toggle('hidden', !showPrimary);
    el.legendWindRow.classList.toggle('hidden', !showWind);
    el.legendRainRow.classList.toggle('hidden', !showRain);
    el.mapLegend.classList.toggle('hidden', !showPrimary && !showWind && !showRain);
  }

  function applyTheme() {
    state.theme = resolveTheme(state.themeMode);
    document.documentElement.setAttribute('data-theme', state.theme);
    renderKeys();
    applyBasemapState();
    cloudCoverLayer.redraw();
    rainFieldLayer.redraw();
    terminatorLayer.redraw();
    windBarbsLayer.redraw();
    pressureIsobarLayer.redraw();
    syncKeyVisibility();
    renderDetailCard();
  }

  function applyBasemapState() {
    Object.values(tileLayers).forEach((layer) => {
      if (map.hasLayer(layer)) map.removeLayer(layer);
    });

    el.mapContainer.classList.remove('basemap-clean-light', 'basemap-clean-dark');
    el.btnToggleMap.classList.toggle('active', state.mapEnabled);

    if (state.mapEnabled) {
      if (state.mapStyle === 'clean') {
        el.mapContainer.classList.add(state.theme === 'dark' ? 'basemap-clean-dark' : 'basemap-clean-light');
      }
      tileLayers[state.mapStyle].addTo(map);
      el.mapStyleGroup.classList.remove('disabled');
    } else {
      el.mapStyleGroup.classList.add('disabled');
    }

    renderGraticule();
    primaryFieldLayer.redraw();
    cloudCoverLayer.redraw();
    rainFieldLayer.redraw();
    terminatorLayer.redraw();
    windBarbsLayer.redraw();
    pressureIsobarLayer.redraw();
  }

  function renderGraticule() {
    graticuleLayer.clearLayers();
    if (state.mapEnabled) return;
    const lineColor = state.theme === 'dark' ? 'rgba(156, 163, 175, 0.24)' : 'rgba(100, 116, 139, 0.28)';

    for (let lat = 35; lat <= 41; lat += 2) {
      L.polyline([[lat, 19.2], [lat, 29.7]], { pane: 'graticulePane', color: lineColor, weight: 1, dashArray: '3 4', interactive: false }).addTo(graticuleLayer);
      L.marker([lat, 19.25], {
        pane: 'graticulePane',
        interactive: false,
        icon: L.divIcon({
          className: 'grid-cell-wrapper',
          html: `<div class="graticule-label">${lat}°N</div>`,
          iconSize: [36, 16],
          iconAnchor: [0, 8]
        })
      }).addTo(graticuleLayer);
    }

    for (let lon = 20; lon <= 29; lon += 2) {
      L.polyline([[34.7, lon], [41.8, lon]], { pane: 'graticulePane', color: lineColor, weight: 1, dashArray: '3 4', interactive: false }).addTo(graticuleLayer);
      L.marker([34.85, lon], {
        pane: 'graticulePane',
        interactive: false,
        icon: L.divIcon({
          className: 'grid-cell-wrapper',
          html: `<div class="graticule-label">${lon}°E</div>`,
          iconSize: [36, 16],
          iconAnchor: [18, 0]
        })
      }).addTo(graticuleLayer);
    }
  }

  function handleLayerClick(e, onSelect) {
    L.DomEvent.stopPropagation(e);
    if (state.measureMode) {
      addMeasurePoint(e.latlng.lat, e.latlng.lng);
      return;
    }
    if (state.manualPinMode) {
      hideAlert();
      setUserLocation(e.latlng.lat, e.latlng.lng, null, 'manual');
      return;
    }
    onSelect();
  }

  // ==================== STATIONS & COMPACT PILL BADGES ====================
  function renderStations() {
    stationLayer.clearLayers();
    if (!state.markersVisible) return;

    const zoom = map.getZoom();
    const usePills =
      state.stationBadgeMode === 'pills' || (state.stationBadgeMode === 'auto' && zoom >= 7.75);

    // Simple collision guard when rendering pills so labels stay clean
    const placedBoxes = [];

    state.stationData.forEach((st) => {
      const cur = st.series ? st.series[state.forecastIndex] || st.series[0] : null;
      const temp = cur ? cur.temperature_2m : null;
      const dotColor = D.getTempColor(temp, state.paletteMode);
      const isSelected = state.selectedItem && state.selectedItem.type === 'station' && state.selectedItem.id === st.id;
      const stName = state.lang === 'el' && st.nameEl ? st.nameEl : st.name;

      let showPill = usePills && cur;
      if (showPill && !isSelected) {
        const pt = map.latLngToContainerPoint([st.lat, st.lon]);
        const collides = placedBoxes.some((b) => Math.abs(b.x - pt.x) < 62 && Math.abs(b.y - pt.y) < 22);
        if (collides) showPill = false;
        else placedBoxes.push({ x: pt.x, y: pt.y });
      }

      const icon = showPill
        ? L.divIcon({
            className: 'station-marker-wrapper',
            html: `<div class="station-pill-marker ${isSelected ? 'selected' : ''}"><span class="station-pill-dot" style="background:${dotColor}"></span><span>${Math.round(D.convertTemp(temp, state.tempUnit))}° · ${D.formatWind(cur.wind_speed_10m, state.windUnit, false)}</span></div>`,
            iconSize: [0, 0],
            iconAnchor: [0, 0]
          })
        : L.divIcon({
            className: 'station-marker-wrapper',
            html: `<div class="station-dot-marker ${isSelected ? 'selected' : ''}" style="background:${dotColor}"></div>`,
            iconSize: [10, 10],
            iconAnchor: [5, 5]
          });

      const marker = L.marker([st.lat, st.lon], { pane: 'stationPane', icon });
      const tooltipText = cur
        ? `${stName} · ${D.formatTemp(temp, state.tempUnit)} · ${D.formatWind(cur.wind_speed_10m, state.windUnit)}`
        : stName;

      marker.bindTooltip(tooltipText, {
        className: 'station-tooltip',
        direction: 'top',
        offset: [0, -8]
      });

      marker.on('click', (e) => {
        handleLayerClick(e, () => selectItem({ type: 'station', id: st.id }));
      });
      marker.addTo(stationLayer);
    });
  }

  function renderUserLocationMarker() {
    userLocationLayer.clearLayers();
    const loc = state.userLocation;
    if (!loc) return;

    if (loc.accuracy && loc.source === 'gps') {
      const isCoarse = loc.accuracy > 1000;
      L.circle([loc.lat, loc.lon], {
        pane: 'userPane',
        radius: Math.min(loc.accuracy, 20000),
        color: '#2563eb',
        weight: 1.25,
        dashArray: isCoarse ? '4 4' : null,
        fillColor: '#3b82f6',
        fillOpacity: isCoarse ? 0.06 : 0.12,
        interactive: false
      }).addTo(userLocationLayer);
    }

    const marker = L.marker([loc.lat, loc.lon], {
      pane: 'userPane',
      draggable: true,
      icon: L.divIcon({
        className: 'user-marker-wrapper',
        html: `
          <div class="user-location-marker" title="${escapeHtml(tr('dragToAdjust'))}">
            <span class="user-core-dot"></span>
            <span class="user-tag">You</span>
          </div>
        `,
        iconSize: [18, 18],
        iconAnchor: [9, 9]
      })
    });

    marker.on('click', (e) => {
      handleLayerClick(e, () => selectItem({ type: 'user', id: 'user' }));
    });

    marker.on('dragend', (e) => {
      const pos = e.target.getLatLng();
      const baseLabel = loc.label ? loc.label.replace(/\s*\(Adjusted\)$/, '') : '';
      const nextLabel = baseLabel ? `${baseLabel} (Adjusted)` : '';
      setUserLocation(pos.lat, pos.lng, null, 'manual', nextLabel, false);
    });

    marker.addTo(userLocationLayer);
  }

  // ==================== GEODESIC DISTANCE & BEARING RULER ====================
  function renderMeasureRuler() {
    measureLayer.clearLayers();
    if (!state.measurePoints.length) return;

    state.measurePoints.forEach((pt) => {
      L.circleMarker([pt.lat, pt.lon], {
        pane: 'measurePane',
        radius: 5,
        color: '#1d4ed8',
        fillColor: '#ffffff',
        fillOpacity: 1,
        weight: 2.5
      }).addTo(measureLayer);
    });

    if (state.measurePoints.length === 2) {
      const [a, b] = state.measurePoints;
      L.polyline([[a.lat, a.lon], [b.lat, b.lon]], {
        pane: 'measurePane',
        color: '#1d4ed8',
        weight: 2.5,
        dashArray: '6 4'
      }).addTo(measureLayer);

      const km = D.haversineKm(a.lat, a.lon, b.lat, b.lon);
      const brg = Math.round(D.bearingDeg(a.lat, a.lon, b.lat, b.lon));
      const comp = I.compass(state.lang, brg);
      const distStr = D.formatDistance(km, state.distUnit);
      const midLat = (a.lat + b.lat) / 2;
      const midLon = (a.lon + b.lon) / 2;

      L.marker([midLat, midLon], {
        pane: 'measurePane',
        interactive: false,
        icon: L.divIcon({
          className: 'measure-label-wrapper',
          html: `<div class="measure-badge">${escapeHtml(distStr)} · ${brg}° ${escapeHtml(comp)}</div>`,
          iconSize: [0, 0]
        })
      }).addTo(measureLayer);

      showAlert(tr('measureResult', { dist: distStr, bearing: brg, comp }));
    }
  }

  function addMeasurePoint(lat, lon) {
    if (state.measurePoints.length >= 2) {
      state.measurePoints = [{ lat, lon }];
    } else {
      state.measurePoints.push({ lat, lon });
    }
    renderMeasureRuler();
  }

  function toggleMeasureMode(forceOff = false) {
    state.measureMode = forceOff ? false : !state.measureMode;
    el.btnMeasure.classList.toggle('active', state.measureMode);
    if (state.measureMode) {
      state.manualPinMode = false;
      el.btnManualPin.classList.remove('active');
      el.mapContainer.classList.add('manual-pin-cursor');
      state.measurePoints = [];
      renderMeasureRuler();
      showAlert(tr('measurePrompt'));
    } else {
      el.mapContainer.classList.remove('manual-pin-cursor');
      state.measurePoints = [];
      renderMeasureRuler();
      hideAlert();
    }
  }

  // ==================== TIMELINE HEADER & EVENT MARKERS ====================
  function renderTimelineEvents() {
    const item = resolveSelectedContext();
    const series = item?.series || state.stationData[0]?.series;
    if (!series || !series.length) {
      el.timelineEvents.innerHTML = '';
      return;
    }

    const dots = [];
    let peakWindIdx = -1;
    let peakWindVal = 20;
    series.forEach((pt, idx) => {
      if (!pt) return;
      const pct = (idx / (D.FORECAST_STEPS - 1)) * 100;
      if ((pt.precipitation ?? 0) >= 0.35) {
        dots.push(`<span class="timeline-event-dot rain" style="left:${pct}%" title="Rain +${idx}h"></span>`);
      }
      if ((pt.wind_speed_10m ?? 0) > peakWindVal) {
        peakWindVal = pt.wind_speed_10m;
        peakWindIdx = idx;
      }
    });
    if (peakWindIdx >= 0) {
      const pct = (peakWindIdx / (D.FORECAST_STEPS - 1)) * 100;
      dots.push(`<span class="timeline-event-dot wind" style="left:${pct}%" title="Peak Wind +${peakWindIdx}h"></span>`);
    }
    el.timelineEvents.innerHTML = dots.join('');
  }

  function renderTimelineHeader() {
    const offsetStr = state.forecastIndex <= 0 ? tr('now') : `+${state.forecastIndex}h`;
    const sampleSlice = state.anchorMatrix[0]?.[0]?.series?.[state.forecastIndex];
    const timePart = sampleSlice && sampleSlice.time ? ` · ${sampleSlice.time.slice(11, 16)}` : '';
    el.forecastLabel.textContent = `${offsetStr}${timePart}`;
    el.forecastSlider.value = String(state.forecastIndex);
    el.extremesHour.textContent = `${offsetStr}${timePart}`;

    if (state.demoMode) {
      setStatus('live', state.forecastIndex === 0 ? tr('demoStatus') : `${tr('demoMode')} ${offsetStr}${timePart}`);
    } else if (state.lastUpdated) {
      if (state.forecastIndex === 0) {
        const t = state.lastUpdated.toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Europe/Athens'
        });
        setStatus('live', `${tr('live')} · ${t}`);
      } else {
        setStatus('live', `${tr('forecast')} ${offsetStr}${timePart}`);
      }
    }
  }

  // ==================== POINT EXTRAS (7-DAY, AQI/DUST, MARINE WAVES) ====================
  const extrasCache = new Map();
  let activeExtrasAbort = null;

  function getExtrasKey(lat, lon) {
    return `${lat.toFixed(2)},${lon.toFixed(2)}`;
  }

  function getCachedExtras(lat, lon) {
    const key = getExtrasKey(lat, lon);
    const entry = extrasCache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.ts > 600000) {
      extrasCache.delete(key);
      return null;
    }
    return entry.data;
  }

  async function fetchPointExtras(lat, lon) {
    const key = getExtrasKey(lat, lon);
    const cached = getCachedExtras(lat, lon);
    if (cached) return cached;
    if (state.demoMode) return null;

    if (activeExtrasAbort) activeExtrasAbort.abort();
    activeExtrasAbort = new AbortController();
    const signal = activeExtrasAbort.signal;

    const forecastUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
      `&hourly=uv_index,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max,sunrise,sunset` +
      `&forecast_days=7&wind_speed_unit=kn&timezone=Europe%2FAthens`;
    const aqiUrl =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
      `&current=european_aqi,pm10,pm2_5,dust&timezone=Europe%2FAthens`;
    const marineUrl =
      `https://marine-api.open-meteo.com/v1/marine?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
      `&current=wave_height,wave_direction,wave_period,sea_surface_temperature&timezone=Europe%2FAthens`;

    const fetchOpt = async (u) => {
      const res = await fetch(u, { signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    };

    const [fRes, aRes, mRes] = await Promise.allSettled([
      fetchOpt(forecastUrl),
      fetchOpt(aqiUrl),
      fetchOpt(marineUrl)
    ]);

    const extras = {
      daily: fRes.status === 'fulfilled' ? fRes.value.daily : null,
      hourlyExtra: fRes.status === 'fulfilled' ? fRes.value.hourly : null,
      aqi: aRes.status === 'fulfilled' ? aRes.value.current : null,
      marine: mRes.status === 'fulfilled' ? mRes.value.current : null
    };

    if (extrasCache.size >= 40) {
      const oldest = extrasCache.keys().next().value;
      extrasCache.delete(oldest);
    }
    extrasCache.set(key, { ts: Date.now(), data: extras });

    if (state.selectedItem) renderDetailCard();
    return extras;
  }

  // ==================== SELECTED ITEM CONTEXT, FAVORITES & COMPARE ====================
  function resolveSelectedContext() {
    if (!state.selectedItem) return null;
    const offsetStr = state.forecastIndex <= 0 ? tr('now') : `+${state.forecastIndex}h`;

    if (state.selectedItem.type === 'station') {
      const st = state.stationData.find((s) => s.id === state.selectedItem.id);
      if (!st) return null;
      const stName = state.lang === 'el' && st.nameEl ? st.nameEl : st.name;
      return {
        key: `station:${st.id}`,
        type: 'station',
        id: st.id,
        lat: st.lat,
        lon: st.lon,
        elevation: st.elevation || 20,
        category: 'Station',
        title: stName,
        sub: `${st.region} · ${st.elevation}m · ${offsetStr}`,
        series: st.series
      };
    }

    if (state.selectedItem.type === 'point') {
      const { lat, lon, label, category } = state.selectedItem;
      const series = [];
      if (state.anchorMatrix[0]?.[0]?.series) {
        for (let i = 0; i < D.FORECAST_STEPS; i++) {
          series.push(D.interpolateAnchorGrid(state.anchorMatrix, lat, lon, i));
        }
      }
      return {
        key: `point:${lat.toFixed(3)},${lon.toFixed(3)}`,
        type: 'point',
        lat,
        lon,
        elevation: 20,
        category: category || 'Point',
        title: label || tr('pointTitle'),
        sub: `${lat.toFixed(3)}°N, ${lon.toFixed(3)}°E · ${offsetStr}`,
        series
      };
    }

    if (state.selectedItem.type === 'user' && state.userLocation) {
      const loc = state.userLocation;
      return {
        key: `user:${loc.lat.toFixed(3)},${loc.lon.toFixed(3)}`,
        type: 'user',
        lat: loc.lat,
        lon: loc.lon,
        elevation: 20,
        category: loc.category || 'Pin',
        title: loc.label || (loc.source === 'gps' ? tr('yourLocation') : tr('pinnedLocation')),
        sub: `${loc.lat.toFixed(4)}°N, ${loc.lon.toFixed(4)}°E · ${offsetStr}`,
        series: loc.series,
        userLoc: loc
      };
    }
    return null;
  }

  function renderFavoritesBar() {
    const activeCtx = resolveSelectedContext();
    el.favoritesBar.innerHTML = state.favorites
      .map((fav, idx) => {
        const isAct = activeCtx && D.haversineKm(activeCtx.lat, activeCtx.lon, fav.lat, fav.lon) < 0.4;
        return `<button type="button" class="fav-pill ${isAct ? 'active' : ''}" data-fav-idx="${idx}">★ ${escapeHtml(fav.label)}</button>`;
      })
      .join('');

    el.favoritesBar.querySelectorAll('.fav-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fav = state.favorites[Number(btn.getAttribute('data-fav-idx'))];
        if (!fav) return;
        if (fav.type === 'station' && fav.id) {
          selectItem({ type: 'station', id: fav.id });
          flyToWithCardPadding(fav.lat, fav.lon, Math.max(map.getZoom(), 9.5));
        } else {
          selectItem({ type: 'point', lat: fav.lat, lon: fav.lon, label: fav.label, category: fav.category });
          flyToWithCardPadding(fav.lat, fav.lon, Math.max(map.getZoom(), 11));
        }
      });
    });
  }

  function toggleFavoriteCurrent() {
    const ctx = resolveSelectedContext();
    if (!ctx) return;
    const existingIdx = state.favorites.findIndex((f) => D.haversineKm(f.lat, f.lon, ctx.lat, ctx.lon) < 0.4);
    if (existingIdx >= 0) {
      state.favorites.splice(existingIdx, 1);
    } else {
      state.favorites.unshift({
        key: ctx.key,
        label: ctx.title.split('—')[0].trim().slice(0, 22),
        type: ctx.type === 'station' ? 'station' : 'point',
        id: ctx.id,
        lat: ctx.lat,
        lon: ctx.lon,
        category: ctx.category
      });
      if (state.favorites.length > 8) state.favorites.pop();
    }
    savePrefs();
    renderFavoritesBar();
    renderDetailCard();
  }

  function updateCompareButton() {
    el.compareCount.textContent = String(state.compareList.length);
    el.btnCompareOpen.classList.toggle('hidden', state.compareList.length === 0);
  }

  function addCurrentToCompare(overrideCtx = null) {
    const ctx = overrideCtx || resolveSelectedContext();
    if (!ctx) return;
    const exists = state.compareList.findIndex((c) => D.haversineKm(c.lat, c.lon, ctx.lat, ctx.lon) < 0.5);
    if (exists >= 0) {
      state.compareList.splice(exists, 1);
    } else {
      if (state.compareList.length >= 4) state.compareList.shift();
      state.compareList.push({
        key: ctx.key,
        title: ctx.title.slice(0, 26),
        type: ctx.type,
        id: ctx.id,
        lat: ctx.lat,
        lon: ctx.lon
      });
    }
    savePrefs();
    updateCompareButton();
    renderCompareDrawer();
    renderDetailCard();
  }

  function renderCompareDrawer() {
    updateCompareButton();
    if (el.compareDrawer.classList.contains('hidden')) return;
    if (!state.compareList.length) {
      el.compareBody.innerHTML = `<div class="detail-meta">${escapeHtml(tr('compareEmpty'))}</div>`;
      return;
    }

    const rows = state.compareList.map((item, idx) => {
      let cur = null;
      if (item.type === 'station' && item.id) {
        const st = state.stationData.find((s) => s.id === item.id);
        cur = st?.series?.[state.forecastIndex] || st?.series?.[0];
      } else if (
        item.type === 'user' &&
        state.userLocation?.series &&
        D.haversineKm(state.userLocation.lat, state.userLocation.lon, item.lat, item.lon) < 0.2
      ) {
        cur = state.userLocation.series[state.forecastIndex] || state.userLocation.series[0];
      } else {
        cur = D.interpolateAnchorGrid(state.anchorMatrix, item.lat, item.lon, state.forecastIndex);
      }
      if (!cur) return `<tr><td>${escapeHtml(item.title)}</td><td colspan="5">--</td></tr>`;
      const fire = S.calcFireRisk(cur.temperature_2m, cur.relative_humidity_2m, cur.wind_speed_10m, cur.wind_gusts_10m, cur.precipitation);
      return `
        <tr>
          <td><strong>${escapeHtml(item.title)}</strong></td>
          <td style="color:${D.getTempColor(cur.temperature_2m, state.paletteMode)}">${D.formatTemp(cur.temperature_2m, state.tempUnit)}</td>
          <td>${D.formatWind(cur.wind_speed_10m, state.windUnit)} ${I.compass(state.lang, cur.wind_direction_10m)}</td>
          <td>${cur.relative_humidity_2m}%</td>
          <td>${D.formatPressure(cur.pressure_msl ?? cur.surface_pressure, state.pressureUnit)}</td>
          <td><span style="color:${fire.color}">${tr(fire.key)}</span></td>
          <td><button type="button" class="icon-close" data-cmp-rm="${idx}" aria-label="Remove">&times;</button></td>
        </tr>
      `;
    });

    el.compareBody.innerHTML = `
      <table class="compare-table">
        <thead>
          <tr>
            <th>Location</th>
            <th>${escapeHtml(tr('fieldTemp'))}</th>
            <th>${escapeHtml(tr('wind'))}</th>
            <th>${escapeHtml(tr('humidity'))}</th>
            <th>${escapeHtml(tr('pressure'))}</th>
            <th>${escapeHtml(tr('fireRisk'))}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>${rows.join('')}</tbody>
      </table>
    `;

    el.compareBody.querySelectorAll('[data-cmp-rm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.compareList.splice(Number(btn.getAttribute('data-cmp-rm')), 1);
        savePrefs();
        renderCompareDrawer();
        renderDetailCard();
      });
    });
  }

  // ==================== GREECE EXTREMES LEADERBOARD ====================
  function renderExtremesPopover() {
    if (el.extremesPopover.classList.contains('hidden')) return;
    const valid = state.stationData
      .map((st) => ({ st, cur: st.series?.[state.forecastIndex] || st.series?.[0] }))
      .filter((x) => x.cur && Number.isFinite(x.cur.temperature_2m));

    if (!valid.length) {
      el.extremesBody.innerHTML = `<div class="detail-meta">${escapeHtml(tr('loadingWeather'))}</div>`;
      return;
    }

    const warmest = valid.reduce((a, b) => (b.cur.temperature_2m > a.cur.temperature_2m ? b : a));
    const coldest = valid.reduce((a, b) => (b.cur.temperature_2m < a.cur.temperature_2m ? b : a));
    const windiest = valid.reduce((a, b) => ((b.cur.wind_speed_10m ?? 0) > (a.cur.wind_speed_10m ?? 0) ? b : a));
    const wettest = valid.reduce((a, b) => ((b.cur.precipitation ?? 0) > (a.cur.precipitation ?? 0) ? b : a));

    const entries = [
      { label: `🔥 ${tr('warmest')}`, item: warmest, val: D.formatTemp(warmest.cur.temperature_2m, state.tempUnit) },
      { label: `❄ ${tr('coldest')}`, item: coldest, val: D.formatTemp(coldest.cur.temperature_2m, state.tempUnit) },
      { label: `💨 ${tr('windiest')}`, item: windiest, val: `${D.formatWind(windiest.cur.wind_speed_10m, state.windUnit)} ${I.compass(state.lang, windiest.cur.wind_direction_10m)}` },
      { label: `🌧 ${tr('wettest')}`, item: wettest, val: D.formatRain(wettest.cur.precipitation ?? 0) }
    ];

    el.extremesBody.innerHTML = entries
      .map((e) => {
        const stName = state.lang === 'el' && e.item.st.nameEl ? e.item.st.nameEl : e.item.st.name;
        return `
          <button type="button" class="extreme-row" data-ext-id="${e.item.st.id}">
            <span>${escapeHtml(e.label)} · <strong>${escapeHtml(stName)}</strong></span>
            <span class="extreme-val">${escapeHtml(e.val)}</span>
          </button>
        `;
      })
      .join('');

    el.extremesBody.querySelectorAll('[data-ext-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = state.stationData.find((s) => s.id === btn.getAttribute('data-ext-id'));
        if (!st) return;
        el.extremesPopover.classList.add('hidden');
        el.btnExtremes.classList.remove('active');
        selectItem({ type: 'station', id: st.id });
        flyToWithCardPadding(st.lat, st.lon, Math.max(map.getZoom(), 9));
      });
    });
  }

  // ==================== INTERACTIVE 48H SVG METEOGRAM ====================
  function renderMeteogramSvg(series) {
    if (!Array.isArray(series) || series.length < 2) {
      return `<div class="detail-meta">${escapeHtml(tr('loadingWeather'))}</div>`;
    }
    const W = 304;
    const H = 150;
    const padL = 28;
    const padR = 10;
    const padT = 14;
    const padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const n = series.length;

    const xOf = (i) => padL + (i / (n - 1)) * plotW;

    let valsA = [];
    let valsB = [];
    let colorA = '#ef4444';
    let colorB = '#3b82f6';
    let unitSuffix = '';

    if (state.chartMode === 'temp') {
      valsA = series.map((p) => D.convertTemp(p.temperature_2m, state.tempUnit));
      valsB = series.map((p) => D.convertTemp(p.apparent_temperature ?? p.temperature_2m, state.tempUnit));
      colorA = '#ef4444';
      colorB = '#f59e0b';
      unitSuffix = `°${state.tempUnit}`;
    } else if (state.chartMode === 'wind') {
      valsA = series.map((p) => D.convertWind(p.wind_speed_10m, state.windUnit));
      valsB = series.map((p) => D.convertWind(p.wind_gusts_10m ?? p.wind_speed_10m, state.windUnit));
      colorA = '#0d9488';
      colorB = '#f97316';
      unitSuffix = ` ${D.getWindUnitLabel(state.windUnit)}`;
    } else if (state.chartMode === 'rain') {
      valsA = series.map((p) => p.precipitation ?? 0);
      valsB = series.map((p) => p.cloud_cover ?? 0);
      colorA = '#2563eb';
      colorB = '#94a3b8';
      unitSuffix = ' mm';
    } else {
      valsA = series.map((p) => p.pressure_msl ?? p.surface_pressure ?? 1013);
      valsB = [];
      colorA = '#6366f1';
      unitSuffix = ' hPa';
    }

    const allNums = [...valsA, ...valsB].filter((v) => v != null && Number.isFinite(v));
    let minV = Math.min(...allNums);
    let maxV = Math.max(...allNums);
    if (state.chartMode === 'rain') {
      minV = 0;
      maxV = Math.max(4, maxV);
    } else if (maxV - minV < 2) {
      minV -= 1;
      maxV += 1;
    }
    const yOf = (v) => padT + plotH - ((v - minV) / (maxV - minV)) * plotH;

    const buildPath = (arr) =>
      arr.map((v, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');

    const cursorX = xOf(state.forecastIndex).toFixed(1);
    const curVal = valsA[state.forecastIndex];
    const curValText = curVal != null ? `${curVal.toFixed(state.chartMode === 'pressure' ? 0 : 1)}${unitSuffix}` : '';

    let bodySvg = '';
    if (state.chartMode === 'rain') {
      // Cloud area background (0..100%)
      const cloudPath =
        `M${xOf(0).toFixed(1)},${(padT + plotH).toFixed(1)} ` +
        valsB.map((c, i) => `L${xOf(i).toFixed(1)},${(padT + plotH - (c / 100) * plotH).toFixed(1)}`).join(' ') +
        ` L${xOf(n - 1).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
      bodySvg += `<path d="${cloudPath}" fill="rgba(148, 163, 184, 0.22)" />`;
      // Rain bars
      const barW = Math.max(2, plotW / n - 1);
      bodySvg += valsA
        .map((r, i) => {
          if (r <= 0.05) return '';
          const bh = Math.max(2, (r / maxV) * plotH);
          return `<rect x="${(xOf(i) - barW / 2).toFixed(1)}" y="${(padT + plotH - bh).toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="1" fill="#2563eb" opacity="0.85" />`;
        })
        .join('');
    } else {
      if (valsB.length) {
        bodySvg += `<path d="${buildPath(valsB)}" fill="none" stroke="${colorB}" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.85" />`;
      }
      bodySvg += `<path d="${buildPath(valsA)}" fill="none" stroke="${colorA}" stroke-width="2.1" stroke-linecap="round" />`;
    }

    const curY = curVal != null && state.chartMode !== 'rain' ? yOf(curVal).toFixed(1) : padT + 10;

    return `
      <div class="chart-mode-bar">
        <button type="button" class="chart-mode-btn ${state.chartMode === 'temp' ? 'active' : ''}" data-cmode="temp">${escapeHtml(tr('chartTempFeels'))}</button>
        <button type="button" class="chart-mode-btn ${state.chartMode === 'wind' ? 'active' : ''}" data-cmode="wind">${escapeHtml(tr('chartWindGusts'))}</button>
        <button type="button" class="chart-mode-btn ${state.chartMode === 'rain' ? 'active' : ''}" data-cmode="rain">${escapeHtml(tr('chartRainClouds'))}</button>
        <button type="button" class="chart-mode-btn ${state.chartMode === 'pressure' ? 'active' : ''}" data-cmode="pressure">${escapeHtml(tr('chartPressure'))}</button>
      </div>
      <svg id="meteogram-svg" class="meteogram-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="48 hour forecast chart">
        <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="var(--border-subtle)" stroke-dasharray="2 3" />
        <line x1="${padL}" y1="${padT + plotH / 2}" x2="${W - padR}" y2="${padT + plotH / 2}" stroke="var(--border-subtle)" stroke-dasharray="2 3" />
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--border)" />
        <text x="2" y="${padT + 4}" font-size="9" fill="var(--ink-muted)">${maxV.toFixed(0)}</text>
        <text x="2" y="${padT + plotH}" font-size="9" fill="var(--ink-muted)">${minV.toFixed(0)}</text>
        ${bodySvg}
        <line x1="${cursorX}" y1="${padT}" x2="${cursorX}" y2="${padT + plotH}" stroke="var(--accent)" stroke-width="1.4" />
        <circle cx="${cursorX}" cy="${curY}" r="3.5" fill="var(--accent)" />
        <text x="${Math.min(W - 44, Math.max(padL + 2, Number(cursorX) + 4))}" y="${padT + 9}" font-size="9.5" font-weight="700" fill="var(--accent)">${escapeHtml(curValText)}</text>
        <text x="${padL}" y="${H - 5}" font-size="9" fill="var(--ink-muted)">Now</text>
        <text x="${xOf(12).toFixed(1)}" y="${H - 5}" font-size="9" text-anchor="middle" fill="var(--ink-muted)">+12h</text>
        <text x="${xOf(24).toFixed(1)}" y="${H - 5}" font-size="9" text-anchor="middle" fill="var(--ink-muted)">+24h</text>
        <text x="${xOf(36).toFixed(1)}" y="${H - 5}" font-size="9" text-anchor="middle" fill="var(--ink-muted)">+36h</text>
        <text x="${W - padR}" y="${H - 5}" font-size="9" text-anchor="end" fill="var(--ink-muted)">+48h</text>
      </svg>
      <div class="chart-hint">${escapeHtml(tr('chartScrubHint'))}</div>
    `;
  }

  // ==================== DETAIL CARD RENDERER ====================
  function renderDetailCard() {
    const ctx = resolveSelectedContext();
    if (!ctx) {
      el.detailCard.classList.add('hidden');
      renderFavoritesBar();
      return;
    }

    el.detailTitle.textContent = ctx.title;
    el.detailSub.textContent = ctx.sub;

    const isFav = state.favorites.some((f) => D.haversineKm(f.lat, f.lon, ctx.lat, ctx.lon) < 0.4);
    el.btnFavToggle.textContent = isFav ? '★' : '☆';
    el.btnFavToggle.classList.toggle('active', isFav);

    const isCmp = state.compareList.some((c) => D.haversineKm(c.lat, c.lon, ctx.lat, ctx.lon) < 0.5);
    el.btnAddCompare.classList.toggle('active-blue', isCmp);

    const series = ctx.series;
    const cur = series ? series[state.forecastIndex] || series[0] : null;
    if (!cur) {
      el.detailBody.innerHTML = `<div class="detail-meta">${escapeHtml(tr('loadingWeather'))}</div>`;
      el.detailCard.classList.remove('hidden');
      renderFavoritesBar();
      return;
    }

    const extras = getCachedExtras(ctx.lat, ctx.lon);
    if (!extras && !state.demoMode) {
      fetchPointExtras(ctx.lat, ctx.lon);
    }

    // Tab 2: 48h Chart
    if (state.detailTab === 'chart') {
      el.detailBody.innerHTML = renderMeteogramSvg(series);
      el.detailCard.classList.remove('hidden');
      el.detailBody.querySelectorAll('[data-cmode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.chartMode = btn.getAttribute('data-cmode');
          renderDetailCard();
        });
      });
      const svg = document.getElementById('meteogram-svg');
      if (svg) {
        let dragging = false;
        const scrubFromEvent = (ev) => {
          const rect = svg.getBoundingClientRect();
          const rel = Math.max(0, Math.min(1, (ev.clientX - rect.left - 28 * (rect.width / 304)) / ((266 / 304) * rect.width)));
          const step = Math.round(rel * (D.FORECAST_STEPS - 1));
          if (state.isPlaying) setPlayState(false);
          setForecastIndex(step);
        };
        svg.addEventListener('pointerdown', (ev) => {
          dragging = true;
          svg.setPointerCapture(ev.pointerId);
          scrubFromEvent(ev);
        });
        svg.addEventListener('pointermove', (ev) => {
          if (dragging) scrubFromEvent(ev);
        });
        svg.addEventListener('pointerup', () => {
          dragging = false;
        });
      }
      renderFavoritesBar();
      return;
    }

    // Tab 3: 7-Day & Astronomy
    if (state.detailTab === 'daily') {
      const fDate = getForecastDate(state.forecastIndex);
      const sun = S.calcSunTimes(ctx.lat, ctx.lon, fDate);
      const moon = S.calcMoonPhase(fDate);
      const dlHrs = Math.floor(sun.daylightMinutes / 60);
      const dlMins = sun.daylightMinutes % 60;

      let dailyHtml = '';
      if (extras && extras.daily && Array.isArray(extras.daily.time)) {
        const d = extras.daily;
        const gMin = Math.min(...d.temperature_2m_min);
        const gMax = Math.max(...d.temperature_2m_max);
        const span = Math.max(1, gMax - gMin);
        dailyHtml = `<div class="daily-list">${d.time
          .map((dateStr, i) => {
            const dt = new Date(`${dateStr}T12:00:00`);
            const dayName = i === 0 ? tr('now') : dt.toLocaleDateString(state.lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'short', day: 'numeric' });
            const wmo = D.getWmoInfo(d.weather_code[i], state.lang);
            const tMin = d.temperature_2m_min[i];
            const tMax = d.temperature_2m_max[i];
            const leftPct = ((tMin - gMin) / span) * 100;
            const widthPct = Math.max(8, ((tMax - tMin) / span) * 100);
            const rainSum = d.precipitation_sum?.[i] ?? 0;
            return `
              <div class="daily-row">
                <span>${escapeHtml(dayName)}</span>
                <span title="${escapeHtml(wmo.label)}">${wmo.icon}</span>
                <div class="daily-bar-track"><div class="daily-bar-fill" style="left:${leftPct.toFixed(0)}%;width:${widthPct.toFixed(0)}%"></div></div>
                <span>${Math.round(D.convertTemp(tMin, state.tempUnit))}°/${Math.round(D.convertTemp(tMax, state.tempUnit))}°</span>
                <span>${rainSum > 0.2 ? `${rainSum.toFixed(1)}mm` : `${Math.round(d.wind_speed_10m_max[i])}kt`}</span>
              </div>
            `;
          })
          .join('')}</div>`;
      } else {
        dailyHtml = `<div class="detail-meta">${state.demoMode ? '7-day daily forecast requires live internet connection.' : escapeHtml(tr('loadingWeather'))}</div>`;
      }

      el.detailBody.innerHTML = `
        ${dailyHtml}
        <div class="astro-card">
          <div>☀ ${escapeHtml(tr('sunrise'))}: <strong>${sun.sunrise}</strong></div>
          <div>🌇 ${escapeHtml(tr('sunset'))}: <strong>${sun.sunset}</strong></div>
          <div>✨ ${escapeHtml(tr('goldenHour'))}: <strong>${sun.goldenHourStart}</strong></div>
          <div>⏱ ${escapeHtml(tr('daylight'))}: <strong>${dlHrs}h ${dlMins}m</strong></div>
          <div style="grid-column:1/-1">${moon.icon} ${escapeHtml(tr('moonPhase'))}: <strong>${escapeHtml(tr(moon.key))} (${moon.illuminationPct}%)</strong></div>
        </div>
      `;
      el.detailCard.classList.remove('hidden');
      renderFavoritesBar();
      return;
    }

    // Tab 1: Overview
    const tempColor = D.getTempColor(cur.temperature_2m, state.paletteMode);
    const compass = I.compass(state.lang, cur.wind_direction_10m);
    const windPrimary = D.formatWind(cur.wind_speed_10m, state.windUnit);
    const gusts = D.formatWind(cur.wind_gusts_10m, state.windUnit);
    const wmo = D.getWmoInfo(cur.weather_code, state.lang);
    const bf = D.getBeaufort(cur.wind_speed_10m);

    const dewPoint = S.calcDewPointC(cur.temperature_2m, cur.relative_humidity_2m);
    const wetBulb = S.calcWetBulbC(cur.temperature_2m, cur.relative_humidity_2m);
    const cloudBase = S.calcCloudBaseMeters(cur.temperature_2m, dewPoint);
    const tend = S.calcPressureTendency(series, state.forecastIndex);
    const fire = S.calcFireRisk(cur.temperature_2m, cur.relative_humidity_2m, cur.wind_speed_10m, cur.wind_gusts_10m, cur.precipitation);
    const regime = S.detectGreekWindRegime({
      lat: ctx.lat,
      lon: ctx.lon,
      windKt: cur.wind_speed_10m,
      windDirDeg: cur.wind_direction_10m,
      tempC: cur.temperature_2m,
      rh: cur.relative_humidity_2m
    });
    const hazards = S.evaluateHazards(cur, extras?.aqi);
    const digest = S.buildForecastDigest(series, state.forecastIndex, state.lang);
    const { activities, clothing } = S.calcActivityScores(cur, extras, ctx.category, state.lang);

    const badges = [];
    hazards.forEach((h) => {
      badges.push(`<span class="badge-pill ${h.level}">${h.icon} ${escapeHtml(tr(h.key))}</span>`);
    });
    if (regime) {
      const rName = state.lang === 'el' ? regime.nameEl : regime.nameEn;
      const rDesc = state.lang === 'el' ? regime.descEl : regime.descEn;
      badges.push(`<span class="badge-pill" title="${escapeHtml(rDesc)}">🌬 ${escapeHtml(rName)}</span>`);
    }

    const jumpChips = [];
    if (digest && digest.peakWindStep !== state.forecastIndex && digest.peakWind >= 14) {
      jumpChips.push(
        `<button type="button" class="jump-chip" data-jump-step="${digest.peakWindStep}">💨 ${escapeHtml(
          tr('jumpPeakWind', { val: D.formatWind(digest.peakWind, state.windUnit), off: `+${digest.peakWindStep}h` })
        )}</button>`
      );
    }
    if (digest && digest.firstRainStep !== null && digest.firstRainStep !== state.forecastIndex) {
      jumpChips.push(
        `<button type="button" class="jump-chip" data-jump-step="${digest.firstRainStep}">🌧 ${escapeHtml(
          tr('jumpRain', { off: `+${digest.firstRainStep}h` })
        )}</button>`
      );
    }

    const uvNow = extras?.hourlyExtra?.uv_index?.[state.forecastIndex];
    const rainProb = extras?.hourlyExtra?.precipitation_probability?.[state.forecastIndex];

    let aqiHtml = '';
    if (extras?.aqi && extras.aqi.european_aqi != null) {
      const dustVal = extras.aqi.dust != null ? Math.round(extras.aqi.dust) : 0;
      aqiHtml = `<div class="aqi-strip">🌬 <strong>${escapeHtml(tr('aqiLabel'))}:</strong> EU AQI ${Math.round(extras.aqi.european_aqi)} · PM2.5 ${Math.round(extras.aqi.pm2_5 ?? 0)} · <strong>${escapeHtml(tr('saharanDust'))}:</strong> ${dustVal} μg/m³ <button type="button" class="info-dot" data-glossary="saharanDust">ⓘ</button></div>`;
    }

    let marineHtml = '';
    if (extras?.marine && extras.marine.wave_height != null) {
      const m = extras.marine;
      marineHtml = `<div class="marine-strip">🌊 <strong>${escapeHtml(tr('waves'))}:</strong> ${m.wave_height.toFixed(1)} m (${Math.round(m.wave_period ?? 0)}s ${I.compass(state.lang, m.wave_direction)})${
        m.sea_surface_temperature != null ? ` · <strong>${escapeHtml(tr('seaTemp'))}:</strong> ${D.formatTemp(m.sea_surface_temperature, state.tempUnit)}` : ''
      }</div>`;
    }

    let nearestHtml = '';
    if (ctx.type !== 'station') {
      const near = D.findNearestStation(ctx.lat, ctx.lon, state.stationData);
      if (near) {
        const stName = state.lang === 'el' && near.station.nameEl ? near.station.nameEl : near.station.name;
        nearestHtml = `<div class="nearest-station-line">📡 ${escapeHtml(tr('nearestStation'))}: <strong>${escapeHtml(stName)}</strong> (${D.formatDistance(near.distKm, state.distUnit)} ${I.compass(state.lang, near.bearing)})</div>`;
      }
    }

    let extraNote = '';
    let footerHtml = '';
    if (ctx.type === 'user' && ctx.userLoc) {
      if (ctx.userLoc.source === 'gps' && ctx.userLoc.accuracy && ctx.userLoc.accuracy > 500) {
        const accStr =
          ctx.userLoc.accuracy >= 1000 ? `±${(ctx.userLoc.accuracy / 1000).toFixed(1)} km` : `±${Math.round(ctx.userLoc.accuracy)} m`;
        extraNote = `<div class="detail-note">${escapeHtml(tr('gpsEstimate', { acc: accStr }))}</div>`;
      }
      footerHtml = `
        <div class="detail-actions">
          <span>${escapeHtml(tr('dragToAdjust'))}</span>
          <button type="button" id="btn-clear-location" class="link-btn">${escapeHtml(tr('removePin'))}</button>
        </div>
      `;
    }

    const freezingLevel = S.estimateFreezingLevelMeters(cur.temperature_2m, ctx.elevation);

    el.detailBody.innerHTML = `
      ${badges.length ? `<div class="detail-badges">${badges.join('')}</div>` : ''}
      <div class="detail-hero">
        <div class="detail-hero-left">
          <span class="detail-temp" style="color:${tempColor}">${D.formatTemp(cur.temperature_2m, state.tempUnit)}</span>
          <span class="detail-cond">${wmo.icon} ${escapeHtml(wmo.label)} · ${escapeHtml(tr('feelsLike'))} ${D.formatTemp(cur.apparent_temperature, state.tempUnit)}</span>
        </div>
        <div class="detail-hero-right">
          <div class="detail-wind-main">${windPrimary} · ${compass}</div>
          <div class="detail-wind-sub">${cur.wind_direction_10m}° (${bf.scale} Bf) · ${escapeHtml(tr('gusts'))} ${gusts}</div>
        </div>
      </div>
      ${digest ? `<div class="detail-digest">${escapeHtml(digest.summary)}</div>` : ''}
      ${jumpChips.length ? `<div class="quick-jump-row">${jumpChips.join('')}</div>` : ''}
      <div class="core-grid">
        <div class="core-tile">
          <div class="core-tile-label"><span>${escapeHtml(tr('humidity'))}</span></div>
          <div class="core-tile-val">${cur.relative_humidity_2m}%</div>
          <div class="core-tile-sub">${escapeHtml(tr('dewPoint'))} ${D.formatTemp(dewPoint, state.tempUnit)} · ${escapeHtml(tr(S.getDewPointComfortKey(dewPoint)))}</div>
        </div>
        <div class="core-tile">
          <div class="core-tile-label"><span>${escapeHtml(tr('pressureMsl'))}</span><button type="button" class="info-dot" data-glossary="pressure">ⓘ</button></div>
          <div class="core-tile-val">${D.formatPressure(cur.pressure_msl ?? cur.surface_pressure, state.pressureUnit)} ${tend.arrow}</div>
          <div class="core-tile-sub">${escapeHtml(tr('cloudCover'))} ${Math.round(cur.cloud_cover ?? 0)}%</div>
        </div>
        <div class="core-tile">
          <div class="core-tile-label"><span>${escapeHtml(tr('rainRate'))}</span></div>
          <div class="core-tile-val">${D.formatRain(cur.precipitation ?? 0)}</div>
          <div class="core-tile-sub">${rainProb != null ? `${Math.round(rainProb)}%` : '—'}</div>
        </div>
        <div class="core-tile">
          <div class="core-tile-label"><span>${escapeHtml(tr('fireRisk'))}</span><button type="button" class="info-dot" data-glossary="fireRisk">ⓘ</button></div>
          <div class="core-tile-val" style="color:${fire.color}">${tr(fire.key)}</div>
          <div class="core-tile-sub">${uvNow != null ? `UV ${uvNow.toFixed(1)}` : `${fire.tier}/5`}</div>
        </div>
      </div>
      ${aqiHtml || marineHtml ? `<div class="air-sea-row">${aqiHtml}${marineHtml}</div>` : ''}
      <details class="detail-more" ${state.detailMoreOpen ? 'open' : ''}>
        <summary class="detail-more-summary">${escapeHtml(tr('moreScienceActivities'))}</summary>
        <div class="detail-more-body">
          <div class="lab-grid">
            <div class="lab-cell"><div class="lab-cell-label"><span>${escapeHtml(tr('dewPoint'))}</span><button type="button" class="info-dot" data-glossary="dewPoint">ⓘ</button></div><div class="lab-cell-val">${D.formatTemp(dewPoint, state.tempUnit)}</div></div>
            <div class="lab-cell"><div class="lab-cell-label"><span>${escapeHtml(tr('wetBulb'))}</span><button type="button" class="info-dot" data-glossary="wetBulb">ⓘ</button></div><div class="lab-cell-val">${D.formatTemp(wetBulb, state.tempUnit)}</div></div>
            <div class="lab-cell"><div class="lab-cell-label"><span>${escapeHtml(tr('cloudBase'))}</span><button type="button" class="info-dot" data-glossary="cloudBase">ⓘ</button></div><div class="lab-cell-val">${cloudBase != null ? `${cloudBase} m` : '--'}</div></div>
            <div class="lab-cell"><div class="lab-cell-label"><span>${escapeHtml(tr('freezingLevel'))}</span><button type="button" class="info-dot" data-glossary="beaufort">ⓘ</button></div><div class="lab-cell-val">${freezingLevel != null ? `${freezingLevel} m` : '--'}</div></div>
          </div>
          ${nearestHtml}
          <div class="activities-grid">
            ${activities.map((a) => `<span class="activity-chip ${a.tone}">${a.icon} ${escapeHtml(tr(a.key))}: <strong>${escapeHtml(tr(a.ratingKey))}</strong></span>`).join('')}
          </div>
          <div class="clothing-line">👕 <strong>${escapeHtml(tr('clothingTip'))}:</strong> ${escapeHtml(clothing)}</div>
        </div>
      </details>
      ${extraNote}
      ${footerHtml}
    `;

    const moreDetails = el.detailBody.querySelector('.detail-more');
    if (moreDetails) {
      moreDetails.addEventListener('toggle', () => {
        state.detailMoreOpen = moreDetails.open;
      });
    }

    el.detailBody.querySelectorAll('[data-jump-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.isPlaying) setPlayState(false);
        setForecastIndex(Number(btn.getAttribute('data-jump-step')));
      });
    });

    el.detailBody.querySelectorAll('[data-glossary]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openGlossary(btn.getAttribute('data-glossary'));
      });
    });

    const clearBtn = document.getElementById('btn-clear-location');
    if (clearBtn) clearBtn.addEventListener('click', clearUserLocation);

    el.detailCard.classList.remove('hidden');
    renderFavoritesBar();
  }

  function openGlossary(termKey) {
    const entry = S.GLOSSARY[termKey];
    if (!entry) return;
    el.glossaryTitle.textContent = state.lang === 'el' ? entry.titleEl : entry.titleEn;
    el.glossaryBody.textContent = state.lang === 'el' ? entry.bodyEl : entry.bodyEn;
    el.glossaryPopover.classList.remove('hidden');
  }

  function renderAllDynamic() {
    primaryFieldLayer.redraw();
    cloudCoverLayer.redraw();
    rainFieldLayer.redraw();
    terminatorLayer.redraw();
    windParticlesLayer.rebuildField();
    windBarbsLayer.redraw();
    pressureIsobarLayer.redraw();
    syncKeyVisibility();
    renderStations();
    renderUserLocationMarker();
    renderTimelineEvents();
    renderTimelineHeader();
    renderDetailCard();
    renderExtremesPopover();
    renderCompareDrawer();
  }

  function selectItem(item) {
    state.selectedItem = item;
    el.detailCard.classList.remove('sheet-collapsed');
    primaryFieldLayer.redraw();
    renderStations();
    renderTimelineEvents();
    renderDetailCard();
  }

  // ==================== OPEN-METEO BATCH FETCHER & SNAPSHOT CACHE ====================
  function buildSeriesFromApiEntry(entry) {
    if (!entry) return null;
    const cur = entry.current;
    const hr = entry.hourly;
    const series = [];
    for (let i = 0; i < D.FORECAST_STEPS; i++) {
      if (i === 0 && cur) {
        series.push({
          ...cur,
          pressure_msl: cur.pressure_msl ?? cur.surface_pressure,
          cloud_cover: cur.cloud_cover ?? 0,
          precipitation: cur.precipitation ?? 0
        });
        continue;
      }
      if (hr && Array.isArray(hr.time) && hr.time[i] != null) {
        series.push({
          time: hr.time[i],
          temperature_2m: hr.temperature_2m[i],
          relative_humidity_2m: hr.relative_humidity_2m[i],
          apparent_temperature: hr.apparent_temperature[i],
          wind_speed_10m: hr.wind_speed_10m[i],
          wind_direction_10m: hr.wind_direction_10m[i],
          wind_gusts_10m: hr.wind_gusts_10m[i],
          weather_code: hr.weather_code[i],
          surface_pressure: hr.surface_pressure[i],
          pressure_msl: hr.pressure_msl?.[i] ?? hr.surface_pressure[i],
          cloud_cover: hr.cloud_cover?.[i] ?? 0,
          precipitation: hr.precipitation?.[i] ?? 0
        });
      } else if (cur) {
        series.push({
          ...cur,
          pressure_msl: cur.pressure_msl ?? cur.surface_pressure,
          cloud_cover: cur.cloud_cover ?? 0,
          precipitation: cur.precipitation ?? 0
        });
      }
    }
    return series.length ? series : null;
  }

  async function fetchOpenMeteoChunk(points, timeoutMs = 25000, retries = 2) {
    const lats = points.map((p) => p.lat.toFixed(4)).join(',');
    const lons = points.map((p) => p.lon.toFixed(4)).join(',');
    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${lats}&longitude=${lons}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,surface_pressure,pressure_msl,cloud_cover,precipitation` +
      `&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,surface_pressure,pressure_msl,cloud_cover,precipitation` +
      `&forecast_hours=50&wind_speed_unit=kn&timezone=Europe%2FAthens`;

    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
        const json = await res.json();
        return Array.isArray(json) ? json : [json];
      } catch (err) {
        if (attempt === retries) throw err;
        await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
      } finally {
        clearTimeout(timer);
      }
    }
  }

  async function fetchOpenMeteoBatch(points, timeoutMs = 25000) {
    const CHUNK_SIZE = 56;
    if (points.length <= CHUNK_SIZE) return fetchOpenMeteoChunk(points, timeoutMs);
    const chunks = [];
    for (let i = 0; i < points.length; i += CHUNK_SIZE) {
      chunks.push(points.slice(i, i + CHUNK_SIZE));
    }
    const results = [];
    for (let i = 0; i < chunks.length; i++) {
      if (i > 0) await new Promise((r) => setTimeout(r, 140));
      results.push(await fetchOpenMeteoChunk(chunks[i], timeoutMs));
    }
    return results.flat();
  }

  function buildSeedSeries(lat, lon) {
    if (!state.anchorMatrix[0]?.[0]?.series) return null;
    const { latMin, latMax, lonMin, lonMax } = D.FIELD_CONFIG;
    if (lat < latMin || lat > latMax || lon < lonMin || lon > lonMax) return null;
    const out = [];
    for (let i = 0; i < D.FORECAST_STEPS; i++) {
      out.push(D.interpolateAnchorGrid(state.anchorMatrix, lat, lon, i));
    }
    return out;
  }

  function saveWeatherSnapshot() {
    try {
      // Save compact first 25 steps to keep localStorage well under 1.5MB
      const compactAnchors = state.anchorPoints.map((p) => (p.series ? p.series.slice(0, 25) : null));
      const compactStations = state.stationData.map((s) => (s.series ? s.series.slice(0, 25) : null));
      localStorage.setItem(
        WEATHER_CACHE_KEY,
        JSON.stringify({ ts: Date.now(), anchors: compactAnchors, stations: compactStations })
      );
    } catch (_) {}
  }

  function hydrateWeatherSnapshot() {
    try {
      const raw = localStorage.getItem(WEATHER_CACHE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.ts || Date.now() - parsed.ts > 6 * 3600 * 1000) return false;
      if (!Array.isArray(parsed.anchors) || !Array.isArray(parsed.stations)) return false;

      const padSeries = (s) => {
        if (!Array.isArray(s) || !s.length) return null;
        const out = s.slice();
        while (out.length < D.FORECAST_STEPS) out.push(out[out.length - 1]);
        return out;
      };

      state.anchorPoints.forEach((pt, idx) => {
        pt.series = padSeries(parsed.anchors[idx]);
      });
      state.stationData.forEach((st, idx) => {
        st.series = padSeries(parsed.stations[idx]);
      });
      state.lastUpdated = new Date(parsed.ts);
      renderAllDynamic();
      const mins = Math.max(1, Math.round((Date.now() - parsed.ts) / 60000));
      showAlert(tr('cachedNotice', { age: `${mins}m` }));
      return true;
    } catch (_) {
      return false;
    }
  }

  function activateDemoMode() {
    state.demoMode = true;
    el.btnDemoMode.classList.add('active');
    D.populateDemoDataset(state.anchorPoints, state.stationData, new Date());
    if (state.userLocation) {
      state.userLocation.series = buildSeedSeries(state.userLocation.lat, state.userLocation.lon);
    }
    state.lastUpdated = new Date();
    hideAlert();
    renderAllDynamic();
  }

  async function refreshWeatherData() {
    if (state.isFetching) return;
    state.isFetching = true;
    state.demoMode = false;
    el.btnDemoMode.classList.remove('active');
    setStatus('loading', tr('updating'));
    el.refreshIcon.classList.add('spinning');

    try {
      const [anchorResults, stationResults] = await Promise.all([
        fetchOpenMeteoBatch(state.anchorPoints),
        fetchOpenMeteoBatch(state.stationData)
      ]);

      state.anchorPoints.forEach((pt, idx) => {
        const s = buildSeriesFromApiEntry(anchorResults[idx]);
        if (s) pt.series = s;
      });
      state.stationData.forEach((st, idx) => {
        const s = buildSeriesFromApiEntry(stationResults[idx]);
        if (s) st.series = s;
      });

      if (state.userLocation) {
        const userResults = await fetchOpenMeteoBatch([state.userLocation]);
        const s = buildSeriesFromApiEntry(userResults[0]);
        if (s) state.userLocation.series = s;
      }

      state.lastUpdated = new Date();
      saveWeatherSnapshot();
      hideAlert();
      renderAllDynamic();
    } catch (err) {
      console.error('Meteolab weather fetch failed:', err);
      setStatus('error', tr('offline'));
      showAlert(tr('offlineNotice'), tr('retryBtn'), refreshWeatherData, tr('offlineDemoBtn'), activateDemoMode);
    } finally {
      state.isFetching = false;
      el.refreshIcon.classList.remove('spinning');
    }
  }

  // ==================== EXPORT, SHARE & PNG SNAPSHOT ====================
  function exportCurrentSummary() {
    const ctx = resolveSelectedContext();
    if (!ctx || !ctx.series) return;
    const cur = ctx.series[state.forecastIndex] || ctx.series[0];
    const dp = S.calcDewPointC(cur.temperature_2m, cur.relative_humidity_2m);
    const text =
      `${ctx.title} (${ctx.sub})\n` +
      `Temp: ${D.formatTemp(cur.temperature_2m, state.tempUnit)} (Feels ${D.formatTemp(cur.apparent_temperature, state.tempUnit)})\n` +
      `Wind: ${D.formatWind(cur.wind_speed_10m, state.windUnit)} ${I.compass(state.lang, cur.wind_direction_10m)} (Gusts ${D.formatWind(cur.wind_gusts_10m, state.windUnit)})\n` +
      `Humidity: ${cur.relative_humidity_2m}% · Dew Point: ${D.formatTemp(dp, state.tempUnit)} · Pressure: ${D.formatPressure(cur.pressure_msl ?? cur.surface_pressure, state.pressureUnit)}\n` +
      `Clouds: ${Math.round(cur.cloud_cover ?? 0)}% · Rain: ${D.formatRain(cur.precipitation ?? 0)}`;
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
    showAlert(tr('copiedMsg'));
  }

  function exportCurrentCsv() {
    const ctx = resolveSelectedContext();
    if (!ctx || !ctx.series) return;
    const lines = ['hour_offset,time,temp_c,feels_c,humidity_pct,wind_kt,wind_dir_deg,gusts_kt,pressure_hpa,clouds_pct,rain_mmh'];
    ctx.series.forEach((p, idx) => {
      if (!p) return;
      lines.push(
        `${idx},${p.time || ''},${p.temperature_2m},${p.apparent_temperature},${p.relative_humidity_2m},${p.wind_speed_10m.toFixed(1)},${p.wind_direction_10m},${(p.wind_gusts_10m ?? p.wind_speed_10m).toFixed(1)},${(p.pressure_msl ?? p.surface_pressure).toFixed(1)},${Math.round(p.cloud_cover ?? 0)},${(p.precipitation ?? 0).toFixed(2)}`
      );
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `meteolab_${ctx.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}_48h.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    showAlert(tr('csvExported'));
  }

  function copyShareLink() {
    const center = map.getCenter();
    const url = new URL(window.location.href);
    url.searchParams.set('lat', center.lat.toFixed(4));
    url.searchParams.set('lon', center.lng.toFixed(4));
    url.searchParams.set('z', map.getZoom().toFixed(2));
    url.searchParams.set('t', String(state.forecastIndex));
    url.searchParams.set('field', state.primaryField);
    url.searchParams.set('lang', state.lang);
    if (navigator.clipboard) navigator.clipboard.writeText(url.toString()).catch(() => {});
    showAlert(tr('linkCopied'));
  }

  function exportMapSnapshot() {
    const size = map.getSize();
    const out = document.createElement('canvas');
    out.width = size.x;
    out.height = size.y;
    const ctx = out.getContext('2d');
    ctx.fillStyle = state.theme === 'dark' ? '#101318' : '#f1f4f8';
    ctx.fillRect(0, 0, size.x, size.y);

    const drawWeatherAndOverlay = (includeTiles) => {
      if (includeTiles && state.mapEnabled) {
        const tileImgs = el.mapContainer.querySelectorAll('.leaflet-tile-pane img');
        tileImgs.forEach((img) => {
          if (!img.complete || img.naturalWidth === 0) return;
          const r = img.getBoundingClientRect();
          const mr = el.mapContainer.getBoundingClientRect();
          ctx.drawImage(img, r.left - mr.left, r.top - mr.top, r.width, r.height);
        });
      }
      const canvases = el.mapContainer.querySelectorAll('canvas');
      canvases.forEach((c) => {
        if (c.width > 0 && c.height > 0) {
          ctx.drawImage(c, 0, 0, size.x, size.y);
        }
      });
      // Title bar watermark
      ctx.fillStyle = state.theme === 'dark' ? 'rgba(22, 25, 31, 0.86)' : 'rgba(255, 255, 255, 0.9)';
      ctx.fillRect(12, 12, 310, 30);
      ctx.fillStyle = state.theme === 'dark' ? '#f1f5f9' : '#0f172a';
      ctx.font = '600 13px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';
      ctx.fillText(`Meteolab — Greece · ${el.forecastLabel.textContent}`, 22, 31);
    };

    try {
      drawWeatherAndOverlay(true);
      const dataUrl = out.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `meteolab_greece_${Date.now()}.png`;
      a.click();
    } catch (_) {
      // Fallback if external tile server didn't send CORS headers
      ctx.fillStyle = state.theme === 'dark' ? '#101318' : '#f1f4f8';
      ctx.fillRect(0, 0, size.x, size.y);
      drawWeatherAndOverlay(false);
      const a = document.createElement('a');
      a.href = out.toDataURL('image/png');
      a.download = `meteolab_greece_${Date.now()}.png`;
      a.click();
    }
    showAlert(tr('snapshotSaved'));
  }

  // ==================== USER LOCATION, RECENT SEARCHES & PLACE SEARCH ====================
  function saveUserLocationToStorage(loc) {
    try {
      localStorage.setItem(
        USER_LOCATION_STORAGE_KEY,
        JSON.stringify({ lat: loc.lat, lon: loc.lon, accuracy: loc.accuracy || null, source: loc.source, label: loc.label || '' })
      );
    } catch (_) {}
  }

  function getRecentSearches() {
    try {
      const raw = localStorage.getItem(RECENT_SEARCH_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function pushRecentSearch(item) {
    try {
      const list = getRecentSearches().filter((x) => x.name !== item.name);
      list.unshift({ name: item.name, subtitle: item.subtitle, category: item.category, lat: item.lat, lon: item.lon });
      localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(list.slice(0, 6)));
    } catch (_) {}
  }

  let activeGeoWatchId = null;
  let activeGeoStopTimer = null;

  function stopActiveGeoWatch() {
    if (activeGeoWatchId != null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(activeGeoWatchId);
      activeGeoWatchId = null;
    }
    if (activeGeoStopTimer != null) {
      clearTimeout(activeGeoStopTimer);
      activeGeoStopTimer = null;
    }
  }

  function clearUserLocation() {
    stopActiveGeoWatch();
    el.btnLocate.classList.remove('active-state');
    state.userLocation = null;
    try {
      localStorage.removeItem(USER_LOCATION_STORAGE_KEY);
    } catch (_) {}
    if (state.selectedItem && state.selectedItem.type === 'user') state.selectedItem = null;
    renderAllDynamic();
  }

  async function setUserLocation(lat, lon, accuracy, source, label = '', flyToUser = true) {
    if (source !== 'gps') {
      stopActiveGeoWatch();
      el.btnLocate.classList.remove('active-state');
    }
    const instantSeed = buildSeedSeries(lat, lon);
    state.userLocation = { lat, lon, accuracy, source, label, series: instantSeed };
    saveUserLocationToStorage(state.userLocation);

    state.manualPinMode = false;
    el.mapContainer.classList.remove('manual-pin-cursor');
    el.btnManualPin.classList.remove('active');
    el.btnManualPin.textContent = tr('pinOnMap');

    renderUserLocationMarker();
    selectItem({ type: 'user', id: 'user' });

    if (flyToUser) {
      const targetZoom = source === 'search' ? Math.max(map.getZoom(), 13) : Math.max(map.getZoom(), 11);
      flyToWithCardPadding(lat, lon, targetZoom);
    }

    if (!state.demoMode) {
      try {
        const res = await fetchOpenMeteoBatch([{ lat, lon }], 10000);
        const s = buildSeriesFromApiEntry(res[0]);
        if (s && state.userLocation) {
          state.userLocation.series = s;
          renderUserLocationMarker();
          renderDetailCard();
        }
      } catch (err) {
        console.warn('Exact point fetch slow/failed:', err);
      }
    }
  }

  function handleLocateMe(flyToUser = true) {
    if (!('geolocation' in navigator)) {
      showAlert('Browser geolocation unavailable. Search a place or drop a pin.', tr('pinOnMap'), toggleManualPin);
      return;
    }
    stopActiveGeoWatch();
    el.btnLocate.classList.add('active-state');

    let bestAccuracy = Infinity;
    let hasReceivedFix = false;

    const finishWatch = () => {
      stopActiveGeoWatch();
      el.btnLocate.classList.remove('active-state');
    };
    activeGeoStopTimer = setTimeout(finishWatch, 5500);

    activeGeoWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const isFirst = !hasReceivedFix;
        hasReceivedFix = true;
        if (isFirst || accuracy < bestAccuracy) {
          bestAccuracy = accuracy;
          hideAlert();
          setUserLocation(latitude, longitude, accuracy, 'gps', '', isFirst ? flyToUser : false);
        }
        if (accuracy <= 80) finishWatch();
      },
      (err) => {
        if (hasReceivedFix) {
          finishWatch();
          return;
        }
        finishWatch();
        const reason =
          err.code === 1
            ? 'Location access denied. Search a school/place or pin on the map.'
            : 'GPS unavailable. Search a school/place or pin on the map.';
        showAlert(reason, tr('pinOnMap'), toggleManualPin);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  function toggleManualPin() {
    if (state.measureMode) toggleMeasureMode(true);
    state.manualPinMode = !state.manualPinMode;
    el.layersMenu.classList.add('hidden');
    el.btnLayers.setAttribute('aria-expanded', 'false');

    if (state.manualPinMode) {
      el.mapContainer.classList.add('manual-pin-cursor');
      el.btnManualPin.classList.add('active');
      el.btnManualPin.textContent = tr('clickMapToPin');
      showAlert(tr('clickMapToPin'));
    } else {
      el.mapContainer.classList.remove('manual-pin-cursor');
      el.btnManualPin.classList.remove('active');
      el.btnManualPin.textContent = tr('pinOnMap');
      hideAlert();
    }
  }

  async function fetchJsonWithTimeout(url, timeoutMs = 5500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function formatCategoryTag(raw) {
    if (!raw) return 'Place';
    const clean = String(raw).replace(/_/g, ' ');
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  }

  function selectSearchItem(item) {
    if (!item) return;
    ++activeSearchSeq;
    clearTimeout(searchDebounceTimer);
    el.locationSearchInput.value = '';
    el.searchClear.classList.add('hidden');
    el.locationSearchResults.classList.add('hidden');
    pushRecentSearch(item);

    if (item.source === 'station' && item.stationId) {
      selectItem({ type: 'station', id: item.stationId });
      flyToWithCardPadding(item.lat, item.lon, Math.max(map.getZoom(), 10));
      return;
    }
    const label = item.subtitle ? `${item.name} (${item.subtitle.split(',')[0]})` : item.name;
    setUserLocation(item.lat, item.lon, null, 'search', label, true);
  }

  function renderPlaceSearchResults(items, sectionHeader = '') {
    state.currentSearchItems = items;
    state.searchActiveIdx = -1;

    if (!items.length) {
      el.locationSearchResults.innerHTML = `<div class="search-result-btn"><span class="search-result-sub">${escapeHtml(tr('noMatches'))}</span></div>`;
      el.locationSearchResults.classList.remove('hidden');
      return;
    }

    const headerHtml = sectionHeader
      ? `<div class="search-section-head"><span>${escapeHtml(sectionHeader)}</span><button type="button" id="btn-clear-recent" class="link-btn">${escapeHtml(tr('clearHistory'))}</button></div>`
      : '';

    el.locationSearchResults.innerHTML =
      headerHtml +
      items
        .map(
          (item, i) => `
          <button type="button" class="search-result-btn" data-idx="${i}" role="option">
            <div class="search-result-top">
              <span class="search-result-name">${escapeHtml(item.name)}</span>
              <span class="search-result-cat">${escapeHtml(item.category || 'Place')}</span>
            </div>
            <span class="search-result-sub">${escapeHtml(item.subtitle)}</span>
          </button>
        `
        )
        .join('');

    const clrBtn = document.getElementById('btn-clear-recent');
    if (clrBtn) {
      clrBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        try {
          localStorage.removeItem(RECENT_SEARCH_KEY);
        } catch (_) {}
        el.locationSearchResults.classList.add('hidden');
      });
    }

    el.locationSearchResults.querySelectorAll('.search-result-btn[data-idx]').forEach((btn) => {
      btn.addEventListener('click', () => selectSearchItem(items[Number(btn.getAttribute('data-idx'))]));
    });

    el.locationSearchResults.classList.remove('hidden');
  }

  let searchDebounceTimer = null;
  let activeSearchSeq = 0;

  async function searchLocationQuery(query) {
    const trimmed = query.trim();
    el.searchClear.classList.toggle('hidden', trimmed.length === 0);

    if (!trimmed) {
      const recents = getRecentSearches();
      if (recents.length) renderPlaceSearchResults(recents, tr('recentSearches'));
      else el.locationSearchResults.classList.add('hidden');
      return;
    }

    const coordHit = D.parseCoordinateQuery(trimmed);
    if (coordHit) {
      renderPlaceSearchResults([
        {
          name: `${coordHit.lat.toFixed(4)}°N, ${coordHit.lon.toFixed(4)}°E`,
          subtitle: tr('goToCoords'),
          category: 'Coords',
          lat: coordHit.lat,
          lon: coordHit.lon
        }
      ]);
      return;
    }

    if (trimmed.length < 2) {
      el.locationSearchResults.classList.add('hidden');
      return;
    }

    const seq = ++activeSearchSeq;
    const localHits = D.searchLocalPlaces(trimmed, state.stationData, state.lang);
    if (localHits.length) {
      renderPlaceSearchResults(localHits);
    }

    if (state.demoMode) return;

    el.searchSpinner.classList.remove('hidden');
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&lat=38.35&lon=24.0&limit=6`;
    const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}&format=jsonv2&addressdetails=1&limit=5&viewbox=19.2,41.8,29.7,34.7`;

    const [photonRes, nomRes] = await Promise.allSettled([
      fetchJsonWithTimeout(photonUrl, 5500),
      fetchJsonWithTimeout(nominatimUrl, 5500)
    ]);

    if (seq !== activeSearchSeq) return;
    el.searchSpinner.classList.add('hidden');

    const remoteHits = [];
    if (photonRes.status === 'fulfilled' && Array.isArray(photonRes.value?.features)) {
      photonRes.value.features.forEach((f) => {
        const coords = f.geometry?.coordinates;
        const p = f.properties || {};
        if (!coords || coords.length < 2) return;
        const name = p.name || p.street || p.city;
        if (!name) return;
        const subtitle = [p.district || p.locality, p.city || p.county, p.country].filter(Boolean).join(', ');
        remoteHits.push({
          name,
          subtitle: subtitle || 'OpenStreetMap',
          category: formatCategoryTag(p.osm_value || p.type || 'Place'),
          lat: Number(coords[1]),
          lon: Number(coords[0]),
          isGreece: p.countrycode === 'GR'
        });
      });
    }

    if (nomRes.status === 'fulfilled' && Array.isArray(nomRes.value)) {
      nomRes.value.forEach((item) => {
        const addr = item.address || {};
        const name = item.name || (item.display_name ? item.display_name.split(',')[0] : '');
        if (!name) return;
        const subtitle = [addr.suburb || addr.town || addr.city || addr.village, addr.country].filter(Boolean).join(', ');
        remoteHits.push({
          name,
          subtitle: subtitle || item.display_name || 'OpenStreetMap',
          category: formatCategoryTag(item.type || item.class || 'Place'),
          lat: Number(item.lat),
          lon: Number(item.lon),
          isGreece: addr.country_code === 'gr'
        });
      });
    }

    remoteHits.sort((a, b) => Number(b.isGreece) - Number(a.isGreece));
    const merged = [...localHits];
    remoteHits.forEach((hit) => {
      const duplicate = merged.some(
        (existing) =>
          D.haversineKm(existing.lat, existing.lon, hit.lat, hit.lon) < 0.25 &&
          existing.name.toLowerCase().includes(hit.name.toLowerCase().slice(0, 6))
      );
      if (!duplicate) merged.push(hit);
    });

    renderPlaceSearchResults(merged.slice(0, 8));
  }

  // ==================== TIMELINE, PRESETS & CONTROLS ====================
  let playTimer = null;

  function setPlayState(playing) {
    state.isPlaying = playing;
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = null;
    }

    if (playing) {
      el.playIcon.innerHTML = '<rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/>';
      el.btnPlayForecast.classList.add('active-state');
      const speed = PLAY_SPEEDS[state.playSpeedIdx];
      const intervalMs = Math.round(680 / speed);
      playTimer = setInterval(() => {
        const next = (state.forecastIndex + 1) % D.FORECAST_STEPS;
        setForecastIndex(next);
      }, intervalMs);
    } else {
      el.playIcon.innerHTML = '<polygon points="7,5 19,12 7,19"/>';
      el.btnPlayForecast.classList.remove('active-state');
    }
  }

  function setForecastIndex(idx) {
    const clamped = Math.max(0, Math.min(D.FORECAST_STEPS - 1, Number(idx) || 0));
    state.forecastFloat = clamped;
    if (state.forecastIndex === clamped) {
      renderTimelineHeader();
      return;
    }
    state.forecastIndex = clamped;
    renderAllDynamic();
  }

  function applyPreset(presetName) {
    state.activePreset = presetName;
    if (presetName === 'default') {
      state.primaryField = 'temp';
      state.particlesVisible = true;
      state.barbsVisible = false;
      state.cloudsVisible = true;
      state.rainVisible = true;
      state.pressureVisible = true;
      state.markersVisible = true;
    } else if (presetName === 'sailing') {
      state.primaryField = 'gusts';
      state.particlesVisible = true;
      state.barbsVisible = true;
      state.cloudsVisible = false;
      state.rainVisible = false;
      state.pressureVisible = true;
      state.markersVisible = true;
    } else if (presetName === 'storm') {
      state.primaryField = 'humidity';
      state.particlesVisible = true;
      state.barbsVisible = false;
      state.cloudsVisible = true;
      state.rainVisible = true;
      state.pressureVisible = true;
      state.markersVisible = true;
    } else if (presetName === 'fire') {
      state.primaryField = 'fire';
      state.particlesVisible = true;
      state.barbsVisible = true;
      state.cloudsVisible = false;
      state.rainVisible = false;
      state.pressureVisible = false;
      state.markersVisible = true;
    }
    savePrefs();
    syncStaticLabels();
    renderKeys();
    renderAllDynamic();
  }

  function renderHelpModalBody() {
    const mapBody = {
      overview: tr('helpOverviewHtml'),
      science: tr('helpScienceHtml'),
      shortcuts: tr('helpShortcutsHtml')
    };
    el.helpBody.innerHTML = mapBody[state.helpTab] || mapBody.overview;
  }

  // ==================== EVENT BINDINGS ====================
  function cycleWindUnit() {
    const idx = WIND_UNITS_ORDER.indexOf(state.windUnit);
    state.windUnit = WIND_UNITS_ORDER[(idx + 1) % WIND_UNITS_ORDER.length];
    savePrefs();
    syncStaticLabels();
    renderKeys();
    renderAllDynamic();
  }

  function toggleTempUnit() {
    state.tempUnit = state.tempUnit === 'C' ? 'F' : 'C';
    savePrefs();
    syncStaticLabels();
    renderKeys();
    renderAllDynamic();
  }

  el.btnToggleMap.addEventListener('click', () => {
    state.mapEnabled = !state.mapEnabled;
    savePrefs();
    applyBasemapState();
  });

  el.layersTabs.querySelectorAll('.detail-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.layersTab = btn.getAttribute('data-ltab');
      syncStaticLabels();
    });
  });

  el.langGroup.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lang = btn.getAttribute('data-lang');
      savePrefs();
      syncStaticLabels();
      renderKeys();
      renderAllDynamic();
      renderHelpModalBody();
    });
  });

  el.tempUnitGroup.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tempUnit = btn.getAttribute('data-tunit');
      savePrefs();
      syncStaticLabels();
      renderKeys();
      renderAllDynamic();
    });
  });

  el.windUnitGroup.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.windUnit = btn.getAttribute('data-wunit');
      savePrefs();
      syncStaticLabels();
      renderKeys();
      renderAllDynamic();
    });
  });

  el.windKeyUnit.addEventListener('click', (e) => {
    e.stopPropagation();
    cycleWindUnit();
  });

  el.keyPrimaryUnit.addEventListener('click', (e) => {
    e.stopPropagation();
    if (state.primaryField === 'temp' || state.primaryField === 'feels') {
      toggleTempUnit();
    } else if (state.primaryField === 'gusts') {
      cycleWindUnit();
    }
  });

  el.legendToggle.addEventListener('click', () => {
    const collapsed = el.mapLegend.classList.toggle('collapsed');
    el.legendToggle.setAttribute('aria-expanded', String(!collapsed));
  });

  el.btnExtremes.addEventListener('click', (e) => {
    e.stopPropagation();
    el.layersMenu.classList.add('hidden');
    el.btnLayers.classList.remove('active');
    const isHidden = el.extremesPopover.classList.toggle('hidden');
    el.btnExtremes.classList.toggle('active', !isHidden);
    el.btnExtremes.setAttribute('aria-expanded', String(!isHidden));
    renderExtremesPopover();
  });

  el.btnCompareOpen.addEventListener('click', () => {
    el.compareDrawer.classList.toggle('hidden');
    renderCompareDrawer();
  });
  el.compareClose.addEventListener('click', () => el.compareDrawer.classList.add('hidden'));
  el.compareClear.addEventListener('click', () => {
    state.compareList = [];
    savePrefs();
    renderCompareDrawer();
    renderDetailCard();
  });

  el.btnLayers.addEventListener('click', (e) => {
    e.stopPropagation();
    el.extremesPopover.classList.add('hidden');
    el.btnExtremes.classList.remove('active');
    const isHidden = el.layersMenu.classList.toggle('hidden');
    el.btnLayers.setAttribute('aria-expanded', String(!isHidden));
    el.btnLayers.classList.toggle('active', !isHidden);
  });

  el.btnHelp.addEventListener('click', () => {
    renderHelpModalBody();
    el.helpModal.classList.remove('hidden');
  });
  el.helpClose.addEventListener('click', () => el.helpModal.classList.add('hidden'));
  el.helpModal.addEventListener('click', (e) => {
    if (e.target === el.helpModal) el.helpModal.classList.add('hidden');
  });
  el.helpTabs.querySelectorAll('.detail-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.helpTab = btn.getAttribute('data-htab');
      syncStaticLabels();
      renderHelpModalBody();
    });
  });

  el.detailTabs.querySelectorAll('.detail-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.detailTab = btn.getAttribute('data-tab');
      syncStaticLabels();
      renderDetailCard();
    });
  });

  el.sheetHandle.addEventListener('click', () => {
    el.detailCard.classList.toggle('sheet-collapsed');
  });

  el.btnFavToggle.addEventListener('click', toggleFavoriteCurrent);
  el.btnAddCompare.addEventListener('click', () => addCurrentToCompare());
  el.btnExportToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = el.exportMenu.classList.toggle('hidden');
    el.btnExportToggle.setAttribute('aria-expanded', String(!isHidden));
  });
  el.btnCopySummary.addEventListener('click', () => {
    el.exportMenu.classList.add('hidden');
    exportCurrentSummary();
  });
  el.btnExportCsv.addEventListener('click', () => {
    el.exportMenu.classList.add('hidden');
    exportCurrentCsv();
  });
  el.btnShareLink.addEventListener('click', () => {
    el.exportMenu.classList.add('hidden');
    copyShareLink();
  });
  el.btnPrintBriefing.addEventListener('click', () => {
    el.exportMenu.classList.add('hidden');
    window.print();
  });

  el.regionJumps.querySelectorAll('[data-region]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rKey = btn.getAttribute('data-region');
      const r = D.REGIONS[rKey];
      if (!r) return;
      el.regionJumps.querySelectorAll('.chip-btn').forEach((b) => b.classList.toggle('active', b === btn));
      if (rKey === 'greece') fitGreeceView(true);
      else map.flyTo(r.center, r.zoom, { animate: true, duration: 0.7 });
    });
  });

  el.mapStyleGroup.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mapStyle = btn.getAttribute('data-style');
      savePrefs();
      syncStaticLabels();
      applyBasemapState();
    });
  });

  el.primaryFieldGroup.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.primaryField = btn.getAttribute('data-field');
      savePrefs();
      syncStaticLabels();
      renderKeys();
      syncKeyVisibility();
      primaryFieldLayer.redraw();
    });
  });

  el.presetGroup.querySelectorAll('.chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyPreset(btn.getAttribute('data-preset')));
  });

  el.toggleParticles.addEventListener('change', (e) => {
    state.particlesVisible = e.target.checked;
    savePrefs();
    syncKeyVisibility();
    windParticlesLayer.setEnabled(state.particlesVisible);
  });
  el.toggleBarbs.addEventListener('change', (e) => {
    state.barbsVisible = e.target.checked;
    savePrefs();
    windBarbsLayer.redraw();
  });
  el.toggleClouds.addEventListener('change', (e) => {
    state.cloudsVisible = e.target.checked;
    savePrefs();
    cloudCoverLayer.redraw();
  });
  el.toggleRain.addEventListener('change', (e) => {
    state.rainVisible = e.target.checked;
    savePrefs();
    syncKeyVisibility();
    rainFieldLayer.redraw();
  });
  el.togglePressure.addEventListener('change', (e) => {
    state.pressureVisible = e.target.checked;
    savePrefs();
    pressureIsobarLayer.redraw();
  });
  el.toggleTerminator.addEventListener('change', (e) => {
    state.terminatorVisible = e.target.checked;
    savePrefs();
    terminatorLayer.redraw();
  });
  el.toggleMarkers.addEventListener('change', (e) => {
    state.markersVisible = e.target.checked;
    savePrefs();
    renderStations();
  });
  el.toggleProbe.addEventListener('change', (e) => {
    state.probeVisible = e.target.checked;
    if (!state.probeVisible) el.cursorProbe.classList.add('hidden');
    savePrefs();
  });

  el.sliderOpacity.addEventListener('input', (e) => {
    state.overlayOpacity = Number(e.target.value) / 100;
    el.opacityVal.textContent = `${e.target.value}%`;
    savePrefs();
    primaryFieldLayer.redraw();
    cloudCoverLayer.redraw();
    rainFieldLayer.redraw();
  });

  el.badgesGroup.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.stationBadgeMode = btn.getAttribute('data-badges');
      savePrefs();
      syncStaticLabels();
      renderStations();
    });
  });

  el.densityGroup.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.particleDensity = btn.getAttribute('data-density');
      savePrefs();
      syncStaticLabels();
      windParticlesLayer.rebuildField();
    });
  });

  el.paletteGroup.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.paletteMode = btn.getAttribute('data-palette');
      savePrefs();
      syncStaticLabels();
      renderKeys();
      renderAllDynamic();
    });
  });

  el.pressureUnitGroup.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.pressureUnit = btn.getAttribute('data-punit');
      savePrefs();
      syncStaticLabels();
      renderDetailCard();
      renderCompareDrawer();
    });
  });

  el.distUnitGroup.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.distUnit = btn.getAttribute('data-dunit');
      savePrefs();
      syncStaticLabels();
      renderDetailCard();
      renderMeasureRuler();
    });
  });

  el.themeGroup.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.themeMode = btn.getAttribute('data-theme');
      savePrefs();
      syncStaticLabels();
      applyTheme();
    });
  });

  if (darkMediaQuery && darkMediaQuery.addEventListener) {
    darkMediaQuery.addEventListener('change', () => {
      if (state.themeMode === 'auto') applyTheme();
    });
  }

  // Timeline controls
  el.forecastSlider.addEventListener('input', (e) => {
    if (state.isPlaying) setPlayState(false);
    setForecastIndex(Number(e.target.value));
  });
  el.btnPlayForecast.addEventListener('click', () => setPlayState(!state.isPlaying));
  el.btnPlaySpeed.addEventListener('click', () => {
    state.playSpeedIdx = (state.playSpeedIdx + 1) % PLAY_SPEEDS.length;
    el.btnPlaySpeed.textContent = `${PLAY_SPEEDS[state.playSpeedIdx]}×`;
    if (state.isPlaying) setPlayState(true);
  });
  el.forecastLabel.addEventListener('click', () => {
    if (state.isPlaying) setPlayState(false);
    if (state.forecastIndex !== 0) setForecastIndex(0);
  });

  // Action buttons
  el.btnLocate.addEventListener('click', () => handleLocateMe(true));
  el.btnManualPin.addEventListener('click', toggleManualPin);
  el.btnMeasure.addEventListener('click', () => {
    el.layersMenu.classList.add('hidden');
    toggleMeasureMode();
  });
  el.btnSnapshot.addEventListener('click', () => {
    el.layersMenu.classList.add('hidden');
    exportMapSnapshot();
  });
  el.btnDemoMode.addEventListener('click', () => {
    el.layersMenu.classList.add('hidden');
    if (state.demoMode) refreshWeatherData();
    else activateDemoMode();
  });
  el.btnRefresh.addEventListener('click', refreshWeatherData);

  function toggleZenMode() {
    state.zenMode = !state.zenMode;
    document.body.classList.toggle('zen-mode', state.zenMode);
    el.btnZenExit.classList.toggle('hidden', !state.zenMode);
    setTimeout(() => map.invalidateSize(), 60);
  }
  el.btnZen.addEventListener('click', toggleZenMode);
  el.btnZenExit.addEventListener('click', toggleZenMode);

  el.btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  el.detailClose.addEventListener('click', () => selectItem(null));
  el.glossaryClose.addEventListener('click', () => el.glossaryPopover.classList.add('hidden'));
  el.alertClose.addEventListener('click', hideAlert);

  // Search box events + keyboard navigation
  el.locationSearchInput.addEventListener('focus', () => {
    if (!el.locationSearchInput.value.trim()) searchLocationQuery('');
  });
  el.locationSearchInput.addEventListener('input', (e) => {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => searchLocationQuery(e.target.value), 240);
  });
  el.searchClear.addEventListener('click', () => {
    el.locationSearchInput.value = '';
    el.searchClear.classList.add('hidden');
    el.locationSearchResults.classList.add('hidden');
    el.locationSearchInput.focus();
  });

  el.locationSearchInput.addEventListener('keydown', (e) => {
    const btns = Array.from(el.locationSearchResults.querySelectorAll('.search-result-btn[data-idx]'));
    if (e.key === 'ArrowDown' && btns.length) {
      e.preventDefault();
      state.searchActiveIdx = (state.searchActiveIdx + 1) % btns.length;
      btns.forEach((b, i) => b.classList.toggle('active', i === state.searchActiveIdx));
    } else if (e.key === 'ArrowUp' && btns.length) {
      e.preventDefault();
      state.searchActiveIdx = (state.searchActiveIdx - 1 + btns.length) % btns.length;
      btns.forEach((b, i) => b.classList.toggle('active', i === state.searchActiveIdx));
    } else if (e.key === 'Enter' && btns.length) {
      e.preventDefault();
      const idx = state.searchActiveIdx >= 0 ? state.searchActiveIdx : 0;
      selectSearchItem(state.currentSearchItems[idx]);
    } else if (e.key === 'Escape') {
      ++activeSearchSeq;
      clearTimeout(searchDebounceTimer);
      el.locationSearchResults.classList.add('hidden');
      el.locationSearchInput.blur();
    }
  });

  // Global click-outside dismissal
  document.addEventListener('click', (e) => {
    if (!el.locationSearchResults.contains(e.target) && e.target !== el.locationSearchInput) {
      el.locationSearchResults.classList.add('hidden');
    }
    if (!el.layersMenu.contains(e.target) && e.target !== el.btnLayers) {
      el.layersMenu.classList.add('hidden');
      el.btnLayers.setAttribute('aria-expanded', 'false');
      el.btnLayers.classList.remove('active');
    }
    if (!el.extremesPopover.contains(e.target) && e.target !== el.btnExtremes) {
      el.extremesPopover.classList.add('hidden');
      el.btnExtremes.classList.remove('active');
    }
    if (!el.exportMenu.contains(e.target) && e.target !== el.btnExportToggle) {
      el.exportMenu.classList.add('hidden');
    }
    if (!el.contextMenu.contains(e.target)) {
      el.contextMenu.classList.add('hidden');
    }
  });

  // ==================== RIGHT-CLICK CONTEXT MENU & MAP EVENTS ====================
  let ctxLatLng = null;

  map.on('contextmenu', (e) => {
    ctxLatLng = e.latlng;
    const x = Math.min(window.innerWidth - 200, e.originalEvent.clientX);
    const y = Math.min(window.innerHeight - 190, e.originalEvent.clientY);
    el.contextMenu.style.left = `${x}px`;
    el.contextMenu.style.top = `${y}px`;
    el.contextMenu.classList.remove('hidden');
  });

  el.ctxInspect.addEventListener('click', () => {
    el.contextMenu.classList.add('hidden');
    if (ctxLatLng) selectItem({ type: 'point', lat: ctxLatLng.lat, lon: ctxLatLng.lng });
  });
  el.ctxPin.addEventListener('click', () => {
    el.contextMenu.classList.add('hidden');
    if (ctxLatLng) setUserLocation(ctxLatLng.lat, ctxLatLng.lng, null, 'manual', '', false);
  });
  el.ctxCompare.addEventListener('click', () => {
    el.contextMenu.classList.add('hidden');
    if (ctxLatLng) {
      addCurrentToCompare({
        key: `point:${ctxLatLng.lat.toFixed(3)},${ctxLatLng.lon?.toFixed(3) || ctxLatLng.lng.toFixed(3)}`,
        title: `${ctxLatLng.lat.toFixed(2)}°N, ${ctxLatLng.lng.toFixed(2)}°E`,
        type: 'point',
        lat: ctxLatLng.lat,
        lon: ctxLatLng.lng
      });
    }
  });
  el.ctxMeasure.addEventListener('click', () => {
    el.contextMenu.classList.add('hidden');
    if (ctxLatLng) {
      if (!state.measureMode) toggleMeasureMode();
      addMeasurePoint(ctxLatLng.lat, ctxLatLng.lng);
    }
  });
  el.ctxCopyCoords.addEventListener('click', () => {
    el.contextMenu.classList.add('hidden');
    if (ctxLatLng) {
      const coords = `${ctxLatLng.lat.toFixed(5)}, ${ctxLatLng.lng.toFixed(5)}`;
      if (navigator.clipboard) navigator.clipboard.writeText(coords).catch(() => {});
      showAlert(tr('coordsCopied', { coords }));
    }
  });

  map.on('movestart zoomstart', () => {
    state.isMapMoving = true;
  });
  map.on('moveend zoomend', () => {
    state.isMapMoving = false;
    primaryFieldLayer.redraw();
    cloudCoverLayer.redraw();
    rainFieldLayer.redraw();
    terminatorLayer.redraw();
    renderStations();
  });

  // Live Cursor Weather Probe (throttled via RAF)
  let probePending = null;
  map.on('mousemove', (e) => {
    if (!state.probeVisible || !state.anchorMatrix[0]?.[0]?.series || window.innerWidth <= 780) return;
    if (probePending) return;
    const ll = e.latlng;
    probePending = requestAnimationFrame(() => {
      probePending = null;
      const cur = D.interpolateAnchorGrid(state.anchorMatrix, ll.lat, ll.lng, state.forecastIndex);
      if (!cur) {
        el.cursorProbe.classList.add('hidden');
        return;
      }
      const rainTxt = (cur.precipitation ?? 0) >= 0.1 ? ` · 🌧 ${D.formatRain(cur.precipitation)}` : '';
      el.cursorProbe.textContent = `${ll.lat.toFixed(2)}°N ${ll.lng.toFixed(2)}°E · ${D.formatTemp(cur.temperature_2m, state.tempUnit)} · ${D.formatWind(cur.wind_speed_10m, state.windUnit)} ${I.compass(state.lang, cur.wind_direction_10m)} · ${D.formatPressure(cur.pressure_msl ?? cur.surface_pressure, state.pressureUnit)}${rainTxt}`;
      el.cursorProbe.classList.remove('hidden');
    });
  });
  map.on('mouseout', () => el.cursorProbe.classList.add('hidden'));

  map.on('click', (e) => {
    el.contextMenu.classList.add('hidden');
    if (state.measureMode) {
      addMeasurePoint(e.latlng.lat, e.latlng.lng);
      return;
    }
    if (state.manualPinMode) {
      hideAlert();
      setUserLocation(e.latlng.lat, e.latlng.lng, null, 'manual', '', true);
      return;
    }
    const { lat, lng } = e.latlng;
    if (state.anchorMatrix.length) {
      selectItem({ type: 'point', lat, lon: lng });
      return;
    }
    if (state.selectedItem) selectItem(null);
  });

  // ==================== GUARDED KEYBOARD SHORTCUTS ====================
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      el.layersMenu.classList.add('hidden');
      el.extremesPopover.classList.add('hidden');
      el.exportMenu.classList.add('hidden');
      el.contextMenu.classList.add('hidden');
      el.glossaryPopover.classList.add('hidden');
      el.helpModal.classList.add('hidden');
      el.btnLayers.classList.remove('active');
      el.btnExtremes.classList.remove('active');
      if (state.measureMode) toggleMeasureMode(true);
      if (state.zenMode) toggleZenMode();
      return;
    }

    if (e.target && e.target.matches('input, textarea, select')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    const key = e.key.toLowerCase();
    if (key === '/') {
      e.preventDefault();
      el.locationSearchInput.focus();
    } else if (e.key === ' ') {
      e.preventDefault();
      setPlayState(!state.isPlaying);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (state.isPlaying) setPlayState(false);
      setForecastIndex(state.forecastIndex + (e.shiftKey ? 6 : 1));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (state.isPlaying) setPlayState(false);
      setForecastIndex(state.forecastIndex - (e.shiftKey ? 6 : 1));
    } else if (key === '0' || key === 'n') {
      if (state.isPlaying) setPlayState(false);
      setForecastIndex(0);
    } else if (['1', '2', '3', '4', '5', '6'].includes(key)) {
      state.primaryField = PRIMARY_FIELDS_ORDER[Number(key) - 1];
      savePrefs();
      syncStaticLabels();
      renderKeys();
      syncKeyVisibility();
      primaryFieldLayer.redraw();
    } else if (key === 'm') {
      el.btnToggleMap.click();
    } else if (key === 'u') {
      cycleWindUnit();
    } else if (key === 'd') {
      const order = ['light', 'dark', 'auto'];
      state.themeMode = order[(order.indexOf(state.themeMode) + 1) % order.length];
      savePrefs();
      syncStaticLabels();
      applyTheme();
    } else if (key === 'g') {
      fitGreeceView(true);
    } else if (key === 'l') {
      el.btnLayers.click();
    } else if (key === 'e') {
      el.btnExtremes.click();
    } else if (key === 'c') {
      el.compareDrawer.classList.toggle('hidden');
      renderCompareDrawer();
    } else if (key === 'z') {
      toggleZenMode();
    } else if (e.key === '?') {
      el.btnHelp.click();
    }
  });

  window.addEventListener('resize', () => {
    map.invalidateSize();
    lockMinZoomToGreece();
    primaryFieldLayer.redraw();
    windParticlesLayer.rebuildField();
    windBarbsLayer.redraw();
    renderStations();
  });

  window.addEventListener('online', () => {
    if (!state.demoMode) refreshWeatherData();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !state.demoMode && state.lastUpdated && Date.now() - state.lastUpdated.getTime() > 900000) {
      refreshWeatherData();
    }
  });

  // ==================== BOOT & URL DEEP-LINK RESTORE ====================
  function applyUrlParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const lang = params.get('lang');
      if (lang === 'en' || lang === 'el') state.lang = lang;
      const field = params.get('field');
      if (PRIMARY_FIELDS_ORDER.includes(field)) state.primaryField = field;
      const t = Number(params.get('t'));
      if (!Number.isNaN(t) && t >= 0 && t < D.FORECAST_STEPS) {
        state.forecastIndex = t;
        state.forecastFloat = t;
      }
      const lat = Number(params.get('lat'));
      const lon = Number(params.get('lon'));
      const z = Number(params.get('z'));
      if (Number.isFinite(lat) && Number.isFinite(lon) && lat >= 34 && lat <= 42.5 && lon >= 18.5 && lon <= 30) {
        map.setView([lat, lon], Number.isFinite(z) ? z : D.GREECE_ZOOM, { animate: false });
        return true;
      }
    } catch (_) {}
    return false;
  }

  function initUserLocation() {
    try {
      const savedRaw = localStorage.getItem(USER_LOCATION_STORAGE_KEY);
      if (savedRaw) {
        const saved = JSON.parse(savedRaw);
        if (saved && typeof saved.lat === 'number' && typeof saved.lon === 'number') {
          state.userLocation = { ...saved, series: null };
          renderUserLocationMarker();
          return;
        }
      }
    } catch (_) {}

    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((perm) => {
          if (perm.state === 'granted') handleLocateMe(false);
        })
        .catch(() => {});
    }
  }

  if (window.location.protocol.startsWith('http') && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  const hadUrlCoords = applyUrlParams();
  if (!hadUrlCoords) fitGreeceView(false);
  lockMinZoomToGreece();
  syncStaticLabels();
  syncKeyVisibility();
  applyTheme();
  renderFavoritesBar();
  updateCompareButton();
  renderTimelineHeader();
  initUserLocation();
  hydrateWeatherSnapshot();
  refreshWeatherData();

  setInterval(() => {
    if (!state.demoMode) refreshWeatherData();
  }, 300000);
})();
