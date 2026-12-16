(function () {
  'use strict';

  const D = window.METEOLAB_DATA;

  const TILE_SOURCES = {
    clean: {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19
    },
    street: {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19
    },
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Esri',
      maxZoom: 18
    }
  };

  const USER_LOCATION_STORAGE_KEY = 'meteolab_user_location';
  const THEME_STORAGE_KEY = 'meteolab_theme';

  const savedTheme = (() => {
    try {
      const t = localStorage.getItem(THEME_STORAGE_KEY);
      return t === 'dark' || t === 'light' ? t : 'light';
    } catch (_) {
      return 'light';
    }
  })();

  const state = {
    theme: savedTheme,
    windUnit: 'kt', // 'kt' | 'kmh'
    mapEnabled: true,
    mapStyle: 'clean', // 'clean' | 'street' | 'satellite'
    tempVisible: true,
    cloudsVisible: true,
    rainVisible: true,
    markersVisible: true,
    particlesVisible: true,
    pressureVisible: true,
    forecastIndex: 0, // 0..24 -> Now to +24h
    isPlaying: false,
    manualPinMode: false,
    anchorPoints: D.generateAnchorPoints(), // 12x14 = 168 Greece anchor points
    anchorMatrix: [],
    stationData: D.GREECE_STATIONS.map((s) => ({ ...s, series: null })),
    userLocation: null, // { lat, lon, accuracy, source, label, series }
    selectedItem: null, // { type: 'station' | 'point' | 'user', id?, lat?, lon? }
    lastUpdated: null,
    isFetching: false
  };

  for (let r = 0; r < D.FIELD_CONFIG.anchorRows; r++) {
    state.anchorMatrix[r] = [];
  }
  state.anchorPoints.forEach((pt) => {
    state.anchorMatrix[pt.row][pt.col] = pt;
  });

  const el = {
    mapContainer: document.getElementById('map'),
    overlayTL: document.querySelector('.map-overlay-tl'),
    overlayTR: document.querySelector('.map-overlay-tr'),
    overlayBR: document.querySelector('.map-overlay-br'),
    keyRain: document.querySelector('.key-rain'),
    keyTemp: document.querySelector('.key-temp'),
    keyWind: document.querySelector('.key-wind'),
    windKeyUnit: document.getElementById('wind-key-unit'),
    windKeySwatches: document.getElementById('wind-key-swatches'),
    windKeyTicks: document.getElementById('wind-key-ticks'),
    timelinePill: document.querySelector('.timeline-pill'),
    locationSearchInput: document.getElementById('location-search-input'),
    locationSearchResults: document.getElementById('location-search-results'),
    detailCard: document.getElementById('detail-card'),
    detailTitle: document.getElementById('detail-title'),
    detailSub: document.getElementById('detail-sub'),
    detailClose: document.getElementById('detail-close'),
    detailBody: document.getElementById('detail-body'),
    btnToggleMap: document.getElementById('btn-toggle-map'),
    unitKt: document.getElementById('unit-kt'),
    unitKmh: document.getElementById('unit-kmh'),
    btnLayers: document.getElementById('btn-layers'),
    layersMenu: document.getElementById('layers-menu'),
    mapStyleGroup: document.getElementById('map-style-group'),
    toggleTemp: document.getElementById('toggle-temp'),
    toggleClouds: document.getElementById('toggle-clouds'),
    toggleRain: document.getElementById('toggle-rain'),
    toggleParticles: document.getElementById('toggle-particles'),
    togglePressure: document.getElementById('toggle-pressure'),
    toggleMarkers: document.getElementById('toggle-markers'),
    btnManualPin: document.getElementById('btn-manual-pin'),
    btnResetView: document.getElementById('btn-reset-view'),
    btnTheme: document.getElementById('btn-theme'),
    liveDot: document.getElementById('live-dot'),
    statusText: document.getElementById('status-text'),
    btnRefresh: document.getElementById('btn-refresh'),
    refreshIcon: document.getElementById('refresh-icon'),
    alertBanner: document.getElementById('alert-banner'),
    alertMessage: document.getElementById('alert-message'),
    alertAction: document.getElementById('alert-action'),
    alertClose: document.getElementById('alert-close'),
    btnPlayForecast: document.getElementById('btn-play-forecast'),
    playIcon: document.getElementById('play-icon'),
    forecastLabel: document.getElementById('forecast-label'),
    forecastSlider: document.getElementById('forecast-slider'),
    btnLocate: document.getElementById('btn-locate')
  };

  // Prevent map clicks/scrolls through floating UI overlays
  [el.overlayTL, el.overlayTR, el.overlayBR, el.keyRain, el.keyTemp, el.keyWind, el.timelinePill, el.alertBanner].forEach((node) => {
    if (node) {
      L.DomEvent.disableClickPropagation(node);
      L.DomEvent.disableScrollPropagation(node);
    }
  });

  // Initialize Leaflet Map locked to Greece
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

  map.createPane('graticulePane');
  map.getPane('graticulePane').style.zIndex = 380;

  map.createPane('tempFieldPane');
  map.getPane('tempFieldPane').style.zIndex = 410;

  map.createPane('cloudCoverPane');
  map.getPane('cloudCoverPane').style.zIndex = 415;

  map.createPane('rainFieldPane');
  map.getPane('rainFieldPane').style.zIndex = 422;

  map.createPane('windParticlePane');
  map.getPane('windParticlePane').style.zIndex = 430;

  map.createPane('pressureIsobarPane');
  map.getPane('pressureIsobarPane').style.zIndex = 440;

  map.createPane('stationPane');
  map.getPane('stationPane').style.zIndex = 620;

  map.createPane('userPane');
  map.getPane('userPane').style.zIndex = 650;

  const tileLayers = {};
  Object.keys(TILE_SOURCES).forEach((key) => {
    const cfg = TILE_SOURCES[key];
    tileLayers[key] = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom
    });
  });

  const graticuleLayer = L.layerGroup().addTo(map);
  const stationLayer = L.layerGroup().addTo(map);
  const userLocationLayer = L.layerGroup().addTo(map);

  // ==================== FULL-VIEWPORT SCALAR FIELD CANVAS LAYERS ====================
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
          const bufW = Math.max(24, Math.min(200, Math.round(size.x / 4)));
          const bufH = Math.max(24, Math.min(160, Math.round(size.y / 4)));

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
          const timeIdx = state.forecastIndex;
          const isDark = state.theme === 'dark';

          for (let by = 0; by < bufH; by++) {
            const lat = lats[by];
            const rowOffset = by * bufW * 4;
            for (let bx = 0; bx < bufW; bx++) {
              shadeCell(data, rowOffset + bx * 4, lat, lons[bx], timeIdx, isDark);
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

  const TemperatureHeatmapLayer = createScalarCanvasLayer({
    paneName: 'tempFieldPane',
    className: 'temp-heatmap-canvas',
    isVisible: () => state.tempVisible,
    getAlpha: (isDark) => (state.mapEnabled ? (isDark ? 0.42 : 0.36) : 0.78),
    shadeCell: (data, idx, lat, lon, timeIdx) => {
      const t = D.interpolateTempOnly(state.anchorMatrix, lat, lon, timeIdx);
      if (t == null) {
        data[idx + 3] = 0;
        return;
      }
      const rgb = D.tempToRgb(t);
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
        ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = state.theme === 'dark' ? 'rgba(96, 165, 250, 0.25)' : 'rgba(29, 78, 216, 0.2)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = state.theme === 'dark' ? '#60a5fa' : '#1d4ed8';
        ctx.stroke();
        ctx.restore();
      }
    }
  });

  const tempHeatmapLayer = new TemperatureHeatmapLayer().addTo(map);

  const CloudCoverLayer = createScalarCanvasLayer({
    paneName: 'cloudCoverPane',
    className: 'cloud-cover-canvas',
    isVisible: () => state.cloudsVisible,
    getAlpha: () => 1,
    shadeCell: (data, idx, lat, lon, timeIdx, isDark) => {
      const cc = D.interpolateCloudOnly(state.anchorMatrix, lat, lon, timeIdx);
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
        data[idx + 3] = Math.round(curve * (state.mapEnabled ? 112 : 95));
      } else {
        data[idx] = Math.round(255 + (226 - 255) * f);
        data[idx + 1] = Math.round(255 + (232 - 255) * f);
        data[idx + 2] = Math.round(255 + (240 - 255) * f);
        data[idx + 3] = Math.round(curve * (state.mapEnabled ? 148 : 122));
      }
    }
  });

  const cloudCoverLayer = new CloudCoverLayer().addTo(map);

  const RainFieldLayer = createScalarCanvasLayer({
    paneName: 'rainFieldPane',
    className: 'rain-field-canvas',
    isVisible: () => state.rainVisible,
    getAlpha: () => 1,
    shadeCell: (data, idx, lat, lon, timeIdx) => {
      const mm = D.interpolateRainOnly(state.anchorMatrix, lat, lon, timeIdx);
      const rgba = D.rainToRgba(mm);
      data[idx] = rgba[0];
      data[idx + 1] = rgba[1];
      data[idx + 2] = rgba[2];
      data[idx + 3] = rgba[3];
    }
  });

  const rainFieldLayer = new RainFieldLayer().addTo(map);

  // ==================== SPEED-COLORED ANIMATED WIND PARTICLES ====================
  const WindParticlesCanvasLayer = L.Layer.extend({
    onAdd(targetMap) {
      this._map = targetMap;
      this._canvas = L.DomUtil.create('canvas', 'wind-particles-canvas');
      this._ctx = this._canvas.getContext('2d');
      this._rafId = null;
      this._lastTs = 0;
      this._pausedForMove = false;
      this._particles = [];
      this._field = null;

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
      this._particles = [];
      this._field = null;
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
        this._particles = [];
        this._clearCanvas();
        this._stopLoop();
        return;
      }

      const x0 = 0;
      const y0 = 0;
      const x1 = size.x;
      const y1 = size.y;

      const visW = size.x;
      const visH = size.y;
      if (visW < 16 || visH < 16) {
        this._field = null;
        this._particles = [];
        this._clearCanvas();
        this._stopLoop();
        return;
      }

      const step = 14;
      const cols = Math.max(2, Math.ceil(visW / step) + 1);
      const rows = Math.max(2, Math.ceil(visH / step) + 1);
      const cells = new Array(rows * cols);

      for (let r = 0; r < rows; r++) {
        const py = Math.min(y1, y0 + r * step);
        for (let c = 0; c < cols; c++) {
          const px = Math.min(x1, x0 + c * step);
          const ll = this._map.containerPointToLatLng([px, py]);
          const cur = D.interpolateAnchorGrid(state.anchorMatrix, ll.lat, ll.lng, state.forecastIndex);
          if (!cur) {
            cells[r * cols + c] = { vx: 0, vy: 0, speedKt: 0 };
            continue;
          }
          const flowRad = (D.getFlowAngle(cur.wind_direction_10m) * Math.PI) / 180;
          const pxPerSec = 14 + Math.pow(Math.max(0, cur.wind_speed_10m), 0.85) * 6.8;
          cells[r * cols + c] = {
            vx: Math.sin(flowRad) * pxPerSec,
            vy: -Math.cos(flowRad) * pxPerSec,
            speedKt: cur.wind_speed_10m
          };
        }
      }

      this._field = { x0, y0, x1, y1, step, cols, rows, cells };

      const targetCount = Math.max(1200, Math.min(2600, Math.round((visW * visH) / 130)));
      if (this._particles.length !== targetCount) {
        this._particles = [];
        for (let i = 0; i < targetCount; i++) {
          this._particles.push(this._spawnParticle(true));
        }
      } else {
        for (let i = 0; i < this._particles.length; i++) {
          const pt = this._particles[i];
          if (pt.x < x0 || pt.x > x1 || pt.y < y0 || pt.y > y1) {
            this._particles[i] = this._spawnParticle(true);
          }
        }
      }

      if (!document.hidden) {
        this._startLoop();
      }
    },

    _spawnParticle(randomAge) {
      const f = this._field;
      const x = f.x0 + Math.random() * (f.x1 - f.x0);
      const y = f.y0 + Math.random() * (f.y1 - f.y0);
      const maxAge = 1.6 + Math.random() * 1.6;
      return {
        x,
        y,
        age: randomAge ? Math.random() * maxAge : 0,
        maxAge,
        trail: [{ x, y }]
      };
    },

    _sampleField(px, py) {
      const f = this._field;
      if (!f || px < f.x0 || px > f.x1 || py < f.y0 || py > f.y1) return null;

      const fx = Math.max(0, Math.min(f.cols - 1.001, (px - f.x0) / f.step));
      const fy = Math.max(0, Math.min(f.rows - 1.001, (py - f.y0) / f.step));
      const c0 = Math.floor(fx);
      const r0 = Math.floor(fy);
      const c1 = Math.min(f.cols - 1, c0 + 1);
      const r1 = Math.min(f.rows - 1, r0 + 1);
      const tx = fx - c0;
      const ty = fy - r0;

      const p00 = f.cells[r0 * f.cols + c0];
      const p01 = f.cells[r0 * f.cols + c1];
      const p10 = f.cells[r1 * f.cols + c0];
      const p11 = f.cells[r1 * f.cols + c1];

      const w00 = (1 - tx) * (1 - ty);
      const w01 = tx * (1 - ty);
      const w10 = (1 - tx) * ty;
      const w11 = tx * ty;

      return {
        vx: p00.vx * w00 + p01.vx * w01 + p10.vx * w10 + p11.vx * w11,
        vy: p00.vy * w00 + p01.vy * w01 + p10.vy * w10 + p11.vy * w11,
        speedKt: p00.speedKt * w00 + p01.speedKt * w01 + p10.speedKt * w10 + p11.speedKt * w11
      };
    },

    setEnabled(enabled) {
      if (enabled) {
        this.rebuildField();
      } else {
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
      if (!state.particlesVisible || this._pausedForMove || !this._field || !this._ctx || !this._map) {
        return;
      }

      if (!this._lastTs) {
        this._lastTs = ts;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
      this._lastTs = ts;

      const size = this._map.getSize();
      const ctx = this._ctx;
      ctx.clearRect(0, 0, size.x, size.y);

      const TRAIL_LEN = 13;
      const isDark = state.theme === 'dark';
      const palette = D.getWindPalette(state.theme);
      const bands = [
        { alpha: isDark ? 0.25 : 0.28, width: 1.0 },
        { alpha: isDark ? 0.58 : 0.58, width: 1.45 },
        { alpha: isDark ? 0.94 : 0.9, width: 1.9 }
      ];

      const bucketPaths = Array.from({ length: 6 }, () => [[], [], []]);
      const f = this._field;

      for (let i = 0; i < this._particles.length; i++) {
        let p = this._particles[i];
        p.age += dt;
        const vec = this._sampleField(p.x, p.y);
        if (!vec || p.age >= p.maxAge) {
          this._particles[i] = this._spawnParticle(false);
          continue;
        }

        p.x += vec.vx * dt;
        p.y += vec.vy * dt;

        if (p.x < f.x0 || p.x > f.x1 || p.y < f.y0 || p.y > f.y1) {
          this._particles[i] = this._spawnParticle(false);
          continue;
        }

        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > TRAIL_LEN) {
          p.trail.shift();
        }

        const len = p.trail.length;
        if (len < 2) continue;

        const bucket = this._getSpeedBucket(vec.speedKt);
        const targetBands = bucketPaths[bucket];
        const cut1 = Math.max(1, Math.floor((len - 1) * 0.35));
        const cut2 = Math.max(cut1 + 1, Math.floor((len - 1) * 0.72));

        targetBands[0].push(p.trail.slice(0, cut1 + 1));
        if (cut2 > cut1) {
          targetBands[1].push(p.trail.slice(cut1, cut2 + 1));
        }
        if (len - 1 > cut2) {
          targetBands[2].push(p.trail.slice(cut2));
        }
      }

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(255, 255, 255, 0.55)';
      ctx.shadowBlur = 1.5;

      for (let b = 0; b < 6; b++) {
        ctx.strokeStyle = palette[b].color;
        for (let bandIdx = 0; bandIdx < 3; bandIdx++) {
          const polylines = bucketPaths[b][bandIdx];
          if (!polylines.length) continue;

          ctx.globalAlpha = bands[bandIdx].alpha;
          ctx.lineWidth = bands[bandIdx].width;
          ctx.beginPath();
          for (let k = 0; k < polylines.length; k++) {
            const poly = polylines[k];
            ctx.moveTo(poly[0].x, poly[0].y);
            for (let m = 1; m < poly.length; m++) {
              ctx.lineTo(poly[m].x, poly[m].y);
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
      if (this._canvas && this._canvas.parentNode) {
        this._canvas.parentNode.removeChild(this._canvas);
      }
      this._canvas = null;
      this._ctx = null;
      this._map = null;
    },

    _smoothField(grid, rows, cols, passes) {
      let src = grid;
      let dst = new Float64Array(rows * cols);
      for (let p = 0; p < passes; p++) {
        // Horizontal 1D [0.25, 0.5, 0.25] pass
        for (let r = 0; r < rows; r++) {
          const rowOff = r * cols;
          for (let c = 0; c < cols; c++) {
            const cl = Math.max(0, c - 1);
            const cr = Math.min(cols - 1, c + 1);
            dst[rowOff + c] = 0.25 * src[rowOff + cl] + 0.5 * src[rowOff + c] + 0.25 * src[rowOff + cr];
          }
        }
        // Vertical 1D [0.25, 0.5, 0.25] pass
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

          const code =
            (v0 >= level ? 8 : 0) |
            (v1 >= level ? 4 : 0) |
            (v2 >= level ? 2 : 0) |
            (v3 >= level ? 1 : 0);

          if (code === 0 || code === 15) continue;

          let pairs = EDGE_MAP[code];
          if (!pairs) {
            const center = 0.25 * (v0 + v1 + v2 + v3);
            if (code === 5) {
              pairs = center >= level ? [['T', 'L'], ['B', 'R']] : [['T', 'R'], ['L', 'B']];
            } else {
              pairs = center >= level ? [['T', 'R'], ['L', 'B']] : [['T', 'L'], ['B', 'R']];
            }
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

          if (isMax && (!bestHigh || val > bestHigh.val)) {
            bestHigh = { type: 'H', x, y, val };
          }
          if (isMin && (!bestLow || val < bestLow.val)) {
            bestLow = { type: 'L', x, y, val };
          }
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
      for (let c = 0; c < cols; c++) {
        lons[c] = this._map.containerPointToLatLng([c * cellW, 0]).lng;
      }
      for (let r = 0; r < rows; r++) {
        lats[r] = this._map.containerPointToLatLng([0, r * cellH]).lat;
      }

      const rawField = new Float64Array(rows * cols);
      const timeIdx = state.forecastIndex;
      for (let r = 0; r < rows; r++) {
        const lat = lats[r];
        const rowOff = r * cols;
        for (let c = 0; c < cols; c++) {
          const p = D.interpolatePressureOnly(state.anchorMatrix, lat, lons[c], timeIdx);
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

        // Candidate contour label positions inside safe viewport margins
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

      // Draw contour numeric labels with contrast halo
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

      // Optional High (H) and Low (L) pressure center markers
      const centers = this._findPressureCenters(field, rows, cols, cellW, cellH, pMean, size);
      for (let i = 0; i < centers.length; i++) {
        const center = centers[i];
        if (!isFarFromLabels(center.x, center.y, 65)) continue;
        placedLabels.push({ x: center.x, y: center.y });

        const color =
          center.type === 'H'
            ? isDark
              ? '#60a5fa'
              : '#1d4ed8'
            : isDark
              ? '#f87171'
              : '#dc2626';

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
        const valText = `${Math.round(center.val)} hPa`;
        ctx.strokeText(valText, center.x, center.y + 8);
        ctx.fillText(valText, center.x, center.y + 8);
      }
    }
  });

  const pressureIsobarLayer = new PressureIsobarLayer().addTo(map);

  // ==================== HELPERS ====================
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showAlert(message, actionLabel = '', onAction = null) {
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
    if (map.getZoom() < minZ) {
      map.setZoom(minZ);
    }
  }

  function fitGreeceView(animate = true) {
    const minZ = Math.max(5.5, Math.ceil(map.getBoundsZoom(D.GREECE_MAX_BOUNDS, true) * 4) / 4);
    map.setMinZoom(minZ);
    map.setView(D.GREECE_CENTER, minZ, { animate });
  }

  function renderKeys() {
    el.windKeyUnit.textContent = state.windUnit === 'kmh' ? 'km/h' : 'kt';
    const palette = D.getWindPalette(state.theme);
    el.windKeySwatches.innerHTML = palette
      .map((tier) => `<span class="wind-key-swatch" style="background:${tier.color}" title="${tier.label}"></span>`)
      .join('');

    const ticksKt = [0, 5, 10, 16, 22, 30];
    el.windKeyTicks.innerHTML = ticksKt
      .map((kt) => {
        const val = state.windUnit === 'kmh' ? Math.round(kt * D.KNOTS_TO_KMH) : kt;
        return `<span>${val}${kt === 30 ? '+' : ''}</span>`;
      })
      .join('');
  }

  function syncKeyVisibility() {
    el.keyTemp.classList.toggle('hidden', !state.tempVisible);
    el.keyWind.classList.toggle('hidden', !state.particlesVisible);
    el.keyRain.classList.toggle('hidden', !state.rainVisible);
    el.keyRain.classList.toggle('solo-bottom', !state.tempVisible);
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    el.btnTheme.textContent = state.theme === 'light' ? 'Dark' : 'Light';
    renderKeys();
    applyBasemapState();
    cloudCoverLayer.redraw();
    rainFieldLayer.redraw();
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
    tempHeatmapLayer.redraw();
    cloudCoverLayer.redraw();
    rainFieldLayer.redraw();
    pressureIsobarLayer.redraw();
  }

  function renderGraticule() {
    graticuleLayer.clearLayers();
    if (state.mapEnabled) return;

    const lineColor = state.theme === 'dark' ? 'rgba(156, 163, 175, 0.24)' : 'rgba(100, 116, 139, 0.28)';

    for (let lat = 35; lat <= 41; lat += 2) {
      L.polyline(
        [
          [lat, 19.2],
          [lat, 29.7]
        ],
        { pane: 'graticulePane', color: lineColor, weight: 1, dashArray: '3 4', interactive: false }
      ).addTo(graticuleLayer);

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
      L.polyline(
        [
          [34.7, lon],
          [41.8, lon]
        ],
        { pane: 'graticulePane', color: lineColor, weight: 1, dashArray: '3 4', interactive: false }
      ).addTo(graticuleLayer);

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
    if (state.manualPinMode) {
      hideAlert();
      setUserLocation(e.latlng.lat, e.latlng.lng, null, 'manual');
      return;
    }
    onSelect();
  }

  function renderStations() {
    stationLayer.clearLayers();
    if (!state.markersVisible) return;

    state.stationData.forEach((st) => {
      const cur = st.series ? st.series[state.forecastIndex] || st.series[0] : null;
      const temp = cur ? cur.temperature_2m : null;
      const dotColor = D.getTempColor(temp);
      const isSelected = state.selectedItem && state.selectedItem.type === 'station' && state.selectedItem.id === st.id;

      const marker = L.marker([st.lat, st.lon], {
        pane: 'stationPane',
        icon: L.divIcon({
          className: 'station-marker-wrapper',
          html: `<div class="station-dot-marker ${isSelected ? 'selected' : ''}" style="background:${dotColor}"></div>`,
          iconSize: [10, 10],
          iconAnchor: [5, 5]
        })
      });

      const tooltipText = cur
        ? `${st.name} · ${temp.toFixed(1)}°C · ${D.formatWind(cur.wind_speed_10m, state.windUnit)}`
        : st.name;

      marker.bindTooltip(tooltipText, {
        className: 'station-tooltip',
        direction: 'top',
        offset: [0, -7]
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
          <div class="user-location-marker" title="Drag to fine-tune your location">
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

  function renderTimelineHeader() {
    const offsetStr = D.formatForecastOffset(state.forecastIndex);
    const sampleSlice = state.anchorMatrix[0]?.[0]?.series?.[state.forecastIndex];
    const timePart = sampleSlice && sampleSlice.time ? ` · ${sampleSlice.time.slice(11, 16)}` : '';
    el.forecastLabel.textContent = `${offsetStr}${timePart}`;
    el.forecastSlider.value = String(state.forecastIndex);

    if (state.lastUpdated) {
      if (state.forecastIndex === 0) {
        const t = state.lastUpdated.toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Europe/Athens'
        });
        setStatus('live', `Live · ${t}`);
      } else {
        setStatus('live', `Forecast ${offsetStr}${timePart}`);
      }
    }
  }

  function renderDetailCard() {
    if (!state.selectedItem) {
      el.detailCard.classList.add('hidden');
      return;
    }

    let cur = null;
    let title = '';
    let sub = '';
    let isUser = false;
    let userLoc = null;
    const offsetStr = D.formatForecastOffset(state.forecastIndex);

    if (state.selectedItem.type === 'station') {
      const st = state.stationData.find((s) => s.id === state.selectedItem.id);
      if (!st) {
        el.detailCard.classList.add('hidden');
        return;
      }
      cur = st.series ? st.series[state.forecastIndex] || st.series[0] : null;
      title = st.name;
      sub = `${st.region} · ${offsetStr}`;
    } else if (state.selectedItem.type === 'point') {
      const { lat, lon } = state.selectedItem;
      cur = D.interpolateAnchorGrid(state.anchorMatrix, lat, lon, state.forecastIndex);
      title = 'Map Point';
      sub = `${lat.toFixed(3)}°N, ${lon.toFixed(3)}°E · ${offsetStr}`;
    } else if (state.selectedItem.type === 'user' && state.userLocation) {
      isUser = true;
      userLoc = state.userLocation;
      cur = userLoc.series ? userLoc.series[state.forecastIndex] || userLoc.series[0] : null;
      title = userLoc.label || (userLoc.source === 'gps' ? 'Your GPS Location' : 'Pinned Location');
      sub = `${userLoc.lat.toFixed(4)}°N, ${userLoc.lon.toFixed(4)}°E · ${offsetStr}`;
    } else {
      el.detailCard.classList.add('hidden');
      return;
    }

    el.detailTitle.textContent = title;
    el.detailSub.textContent = sub;

    if (!cur) {
      el.detailBody.innerHTML = `<div class="detail-meta">Loading weather…</div>`;
      el.detailCard.classList.remove('hidden');
      return;
    }

    const tempColor = D.getTempColor(cur.temperature_2m);
    const compass = D.degreesToCompass(cur.wind_direction_10m);
    const windPrimary = D.formatWind(cur.wind_speed_10m, state.windUnit);
    const gusts = D.formatWind(cur.wind_gusts_10m, state.windUnit);
    const wmo = D.getWmoInfo(cur.weather_code);

    let extraNote = '';
    let footerHtml = '';
    if (isUser && userLoc) {
      if (userLoc.source === 'gps' && userLoc.accuracy && userLoc.accuracy > 500) {
        const accStr =
          userLoc.accuracy >= 1000 ? `±${(userLoc.accuracy / 1000).toFixed(1)} km` : `±${Math.round(userLoc.accuracy)} m`;
        extraNote = `<div class="detail-note">Browser estimate (${accStr}). Drag the blue pin to adjust.</div>`;
      }
      footerHtml = `
        <div class="detail-actions">
          <span>Drag blue pin to adjust</span>
          <button type="button" id="btn-clear-location" class="link-btn">Remove pin</button>
        </div>
      `;
    }

    el.detailBody.innerHTML = `
      <div class="detail-main">
        <span class="detail-temp" style="color:${tempColor}">${cur.temperature_2m.toFixed(1)}°C</span>
        <span class="detail-wind-main">${windPrimary} · ${compass} ${cur.wind_direction_10m}°</span>
      </div>
      <div class="detail-meta">
        ${wmo.icon} ${wmo.label} · Feels ${cur.apparent_temperature.toFixed(1)}°C<br>
        Gusts ${gusts} · Humidity ${cur.relative_humidity_2m}% · ${Math.round(cur.pressure_msl ?? cur.surface_pressure)} hPa<br>
        Clouds ${Math.round(cur.cloud_cover ?? 0)}% · Rain ${(cur.precipitation ?? 0).toFixed(1)} mm/h
      </div>
      ${extraNote}
      ${footerHtml}
    `;

    const clearBtn = document.getElementById('btn-clear-location');
    if (clearBtn) {
      clearBtn.addEventListener('click', clearUserLocation);
    }

    el.detailCard.classList.remove('hidden');
  }

  function renderAllDynamic() {
    tempHeatmapLayer.redraw();
    cloudCoverLayer.redraw();
    rainFieldLayer.redraw();
    windParticlesLayer.rebuildField();
    pressureIsobarLayer.redraw();
    syncKeyVisibility();
    renderStations();
    renderUserLocationMarker();
    renderTimelineHeader();
    renderDetailCard();
  }

  function selectItem(item) {
    state.selectedItem = item;
    tempHeatmapLayer.redraw();
    renderStations();
    renderDetailCard();
  }

  // ==================== OPEN-METEO CURRENT + 24H FORECAST FETCHER ====================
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

  async function fetchOpenMeteoChunk(points, timeoutMs = 25000, retries = 1) {
    const lats = points.map((p) => p.lat.toFixed(4)).join(',');
    const lons = points.map((p) => p.lon.toFixed(4)).join(',');
    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${lats}&longitude=${lons}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,surface_pressure,pressure_msl,cloud_cover,precipitation` +
      `&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,surface_pressure,pressure_msl,cloud_cover,precipitation` +
      `&forecast_hours=26&wind_speed_unit=kn&timezone=Europe%2FAthens`;

    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`Open-Meteo HTTP ${res.status}`);
        }
        const json = await res.json();
        return Array.isArray(json) ? json : [json];
      } catch (err) {
        if (attempt === retries) throw err;
      } finally {
        clearTimeout(timer);
      }
    }
  }

  async function fetchOpenMeteoBatch(points, timeoutMs = 25000) {
    const CHUNK_SIZE = 56;
    if (points.length <= CHUNK_SIZE) {
      return fetchOpenMeteoChunk(points, timeoutMs);
    }
    const chunks = [];
    for (let i = 0; i < points.length; i += CHUNK_SIZE) {
      chunks.push(points.slice(i, i + CHUNK_SIZE));
    }
    const results = await Promise.all(chunks.map((c) => fetchOpenMeteoChunk(c, timeoutMs)));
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

  async function refreshWeatherData() {
    if (state.isFetching) return;
    state.isFetching = true;
    setStatus('loading', 'Updating…');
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
      hideAlert();
      renderAllDynamic();
    } catch (err) {
      console.error('Meteolab weather fetch failed:', err);
      setStatus('error', 'Offline');
      showAlert('Could not load live Open-Meteo data.', 'Retry', refreshWeatherData);
    } finally {
      state.isFetching = false;
      el.refreshIcon.classList.remove('spinning');
    }
  }

  // ==================== USER LOCATION & PLACE SEARCH ====================
  function saveUserLocationToStorage(loc) {
    try {
      localStorage.setItem(
        USER_LOCATION_STORAGE_KEY,
        JSON.stringify({
          lat: loc.lat,
          lon: loc.lon,
          accuracy: loc.accuracy || null,
          source: loc.source,
          label: loc.label || ''
        })
      );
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
    if (state.selectedItem && state.selectedItem.type === 'user') {
      state.selectedItem = null;
    }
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
    el.btnManualPin.textContent = 'Pin on map';

    renderUserLocationMarker();
    selectItem({ type: 'user', id: 'user' });

    if (flyToUser) {
      const targetZoom = source === 'search' ? Math.max(map.getZoom(), 13) : Math.max(map.getZoom(), 11);
      map.flyTo([lat, lon], targetZoom, { animate: true, duration: 0.7 });
    }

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

  function handleLocateMe(flyToUser = true) {
    if (!('geolocation' in navigator)) {
      showAlert('Browser geolocation unavailable. Search a place or drop a pin.', 'Pin on map', toggleManualPin);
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

        if (accuracy <= 80) {
          finishWatch();
        }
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
        showAlert(reason, 'Pin on map', toggleManualPin);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  function toggleManualPin() {
    state.manualPinMode = !state.manualPinMode;
    el.layersMenu.classList.add('hidden');
    el.btnLayers.setAttribute('aria-expanded', 'false');

    if (state.manualPinMode) {
      el.mapContainer.classList.add('manual-pin-cursor');
      el.btnManualPin.classList.add('active');
      el.btnManualPin.textContent = 'Click map…';
      showAlert('Click anywhere on the map to drop your pin.');
    } else {
      el.mapContainer.classList.remove('manual-pin-cursor');
      el.btnManualPin.classList.remove('active');
      el.btnManualPin.textContent = 'Pin on map';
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

  function renderPlaceSearchResults(items) {
    if (!items.length) {
      el.locationSearchResults.innerHTML = `<div class="search-result-btn"><span class="search-result-sub">No matching places found</span></div>`;
      el.locationSearchResults.classList.remove('hidden');
      return;
    }

    el.locationSearchResults.innerHTML = items
      .map(
        (item, i) => `
          <button type="button" class="search-result-btn" data-idx="${i}">
            <div class="search-result-top">
              <span class="search-result-name">${escapeHtml(item.name)}</span>
              <span class="search-result-cat">${escapeHtml(item.category || 'Place')}</span>
            </div>
            <span class="search-result-sub">${escapeHtml(item.subtitle)}</span>
          </button>
        `
      )
      .join('');

    el.locationSearchResults.querySelectorAll('.search-result-btn[data-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = items[Number(btn.getAttribute('data-idx'))];
        if (!item) return;
        ++activeSearchSeq;
        clearTimeout(searchDebounceTimer);
        const label = item.subtitle ? `${item.name} (${item.subtitle.split(',')[0]})` : item.name;
        el.locationSearchInput.value = '';
        el.locationSearchResults.classList.add('hidden');
        setUserLocation(item.lat, item.lon, null, 'search', label, true);
      });
    });

    el.locationSearchResults.classList.remove('hidden');
  }

  let searchDebounceTimer = null;
  let activeSearchSeq = 0;

  async function searchLocationQuery(query) {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      el.locationSearchResults.classList.add('hidden');
      el.locationSearchResults.innerHTML = '';
      return;
    }

    const seq = ++activeSearchSeq;
    const localHits = D.searchLocalPlaces(trimmed);
    if (localHits.length) {
      renderPlaceSearchResults(localHits);
    }

    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&lat=38.35&lon=24.0&limit=6`;
    const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}&format=jsonv2&addressdetails=1&limit=5&viewbox=19.2,41.8,29.7,34.7`;

    const [photonRes, nomRes] = await Promise.allSettled([
      fetchJsonWithTimeout(photonUrl, 5500),
      fetchJsonWithTimeout(nominatimUrl, 5500)
    ]);

    if (seq !== activeSearchSeq) return;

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
      if (!duplicate) {
        merged.push(hit);
      }
    });

    renderPlaceSearchResults(merged.slice(0, 8));
  }

  // ==================== TIMELINE & CONTROLS ====================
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
      playTimer = setInterval(() => {
        const next = (state.forecastIndex + 1) % D.FORECAST_STEPS;
        setForecastIndex(next);
      }, 650);
    } else {
      el.playIcon.innerHTML = '<polygon points="7,5 19,12 7,19"/>';
      el.btnPlayForecast.classList.remove('active-state');
    }
  }

  function setForecastIndex(idx) {
    const clamped = Math.max(0, Math.min(D.FORECAST_STEPS - 1, Number(idx) || 0));
    if (state.forecastIndex === clamped) {
      renderTimelineHeader();
      return;
    }
    state.forecastIndex = clamped;
    renderAllDynamic();
  }

  function setWindUnit(unit) {
    if (state.windUnit === unit) return;
    state.windUnit = unit;
    el.unitKt.classList.toggle('active', unit === 'kt');
    el.unitKmh.classList.toggle('active', unit === 'kmh');
    renderKeys();
    renderAllDynamic();
  }

  // Event Bindings
  el.btnToggleMap.addEventListener('click', () => {
    state.mapEnabled = !state.mapEnabled;
    applyBasemapState();
  });

  el.btnLayers.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = el.layersMenu.classList.toggle('hidden');
    el.btnLayers.setAttribute('aria-expanded', String(!isHidden));
    el.btnLayers.classList.toggle('active', !isHidden);
  });

  el.mapStyleGroup.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const style = btn.getAttribute('data-style');
      if (!style) return;
      state.mapStyle = style;
      el.mapStyleGroup.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      applyBasemapState();
    });
  });

  el.toggleTemp.addEventListener('change', (e) => {
    state.tempVisible = e.target.checked;
    syncKeyVisibility();
    tempHeatmapLayer.redraw();
  });

  el.toggleClouds.addEventListener('change', (e) => {
    state.cloudsVisible = e.target.checked;
    cloudCoverLayer.redraw();
  });

  el.toggleRain.addEventListener('change', (e) => {
    state.rainVisible = e.target.checked;
    syncKeyVisibility();
    rainFieldLayer.redraw();
  });

  el.toggleParticles.addEventListener('change', (e) => {
    state.particlesVisible = e.target.checked;
    syncKeyVisibility();
    windParticlesLayer.setEnabled(state.particlesVisible);
  });

  el.togglePressure.addEventListener('change', (e) => {
    state.pressureVisible = e.target.checked;
    pressureIsobarLayer.redraw();
  });

  el.toggleMarkers.addEventListener('change', (e) => {
    state.markersVisible = e.target.checked;
    renderStations();
  });

  el.unitKt.addEventListener('click', () => setWindUnit('kt'));
  el.unitKmh.addEventListener('click', () => setWindUnit('kmh'));

  el.forecastSlider.addEventListener('input', (e) => {
    if (state.isPlaying) setPlayState(false);
    setForecastIndex(Number(e.target.value));
  });

  el.btnPlayForecast.addEventListener('click', () => {
    setPlayState(!state.isPlaying);
  });

  el.forecastLabel.addEventListener('click', () => {
    if (state.isPlaying) setPlayState(false);
    if (state.forecastIndex !== 0) setForecastIndex(0);
  });

  el.btnLocate.addEventListener('click', () => handleLocateMe(true));
  el.btnManualPin.addEventListener('click', toggleManualPin);

  el.detailClose.addEventListener('click', () => {
    selectItem(null);
  });

  el.locationSearchInput.addEventListener('input', (e) => {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => searchLocationQuery(e.target.value), 260);
  });

  el.locationSearchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      ++activeSearchSeq;
      clearTimeout(searchDebounceTimer);
      el.locationSearchResults.classList.add('hidden');
      el.locationSearchInput.blur();
    }
  });

  document.addEventListener('click', (e) => {
    if (!el.locationSearchResults.contains(e.target) && e.target !== el.locationSearchInput) {
      el.locationSearchResults.classList.add('hidden');
    }
    if (!el.layersMenu.contains(e.target) && e.target !== el.btnLayers) {
      el.layersMenu.classList.add('hidden');
      el.btnLayers.setAttribute('aria-expanded', 'false');
      el.btnLayers.classList.remove('active');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el.layersMenu.classList.contains('hidden')) {
      el.layersMenu.classList.add('hidden');
      el.btnLayers.setAttribute('aria-expanded', 'false');
      el.btnLayers.classList.remove('active');
    }
  });

  el.btnResetView.addEventListener('click', () => {
    el.layersMenu.classList.add('hidden');
    el.btnLayers.setAttribute('aria-expanded', 'false');
    el.btnLayers.classList.remove('active');
    fitGreeceView(true);
  });

  el.btnRefresh.addEventListener('click', refreshWeatherData);

  el.btnTheme.addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_STORAGE_KEY, state.theme);
    } catch (_) {}
    applyTheme();
  });

  el.alertClose.addEventListener('click', hideAlert);

  map.on('click', (e) => {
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

    if (state.selectedItem) {
      selectItem(null);
    }
  });

  window.addEventListener('resize', () => {
    map.invalidateSize();
    lockMinZoomToGreece();
    tempHeatmapLayer.redraw();
    windParticlesLayer.rebuildField();
  });

  function initUserLocation() {
    try {
      const savedRaw = localStorage.getItem(USER_LOCATION_STORAGE_KEY);
      if (savedRaw) {
        const saved = JSON.parse(savedRaw);
        if (saved && typeof saved.lat === 'number' && typeof saved.lon === 'number') {
          if (
            saved.source === 'search' &&
            Math.abs(saved.lat - 37.8245) < 0.0002 &&
            Math.abs(saved.lon - 23.8555) < 0.0002
          ) {
            saved.lat = 37.8292;
            saved.lon = 23.8819;
            saveUserLocationToStorage(saved);
          }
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
          if (perm.state === 'granted') {
            handleLocateMe(false);
          }
        })
        .catch(() => {});
    }
  }

  // Boot Application
  fitGreeceView(false);
  lockMinZoomToGreece();
  syncKeyVisibility();
  applyTheme();
  renderTimelineHeader();
  initUserLocation();
  refreshWeatherData();

  setInterval(refreshWeatherData, 300000);
})();
