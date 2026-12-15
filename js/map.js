/* Mappa della pagina «Orientamento».
   Di base: mappa vettoriale (MapLibre GL, caricata solo quando serve) con la carta di base chiara di swisstopo:
   nitida su ogni schermo, fluida (WebGL), con zoom continuo e nomi che non si sovrappongono.
   Se WebGL o la libreria non ci sono (es. primo uso offline): vecchia mappa a tasselli, senza librerie.
   Uso: const m = HUB.map(el, { lat, lon, zoom, markers, onTap(id), onMove(), onLocErr() });
        m.setMarkers([...]); m.setView(lat, lon, zoom); m.fit(pts, maxZoom); m.view(); m.destroy();
   Gli zoom in entrata/uscita sono quelli dei tasselli da 256 px (come prima): MapLibre usa uno in meno. */
(function () {
  const ML = 'vendor/maplibre/maplibre-gl', MLV = '5.24.2';
  const STYLE = 'https://vectortiles.geo.admin.ch/styles/ch.swisstopo.lightbasemap.vt/style.json';
  const FONT = ['Frutiger Neue Condensed Bold'];
  let mlP = null;
  function loadML() {
    if (window.maplibregl) return Promise.resolve(window.maplibregl);
    return mlP || (mlP = new Promise((res, rej) => {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `${ML}.css?v=${MLV}`; document.head.appendChild(l);
      const s = document.createElement('script'); s.src = `${ML}.js?v=${MLV}`; s.async = true;
      s.onload = () => (window.maplibregl ? res(window.maplibregl) : rej(new Error('maplibre')));
      s.onerror = () => { mlP = null; s.remove(); rej(new Error('maplibre')); };
      document.head.appendChild(s);
    }));
  }
  const hasGL = (() => { let r; return () => { if (r == null) { try { const c = document.createElement('canvas'); r = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { r = false; } } return r; }; })();
  const unesc = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const COLORS = { b: '#687080', lib: '#215caf', study: '#1f8a5b', sel: '#d6372b', me: '#1a73e8' };
  const RADIUS = { b: 5, lib: 8, study: 7, sel: 10, me: 7 };
  const kind = (cls) => { const c = String(cls || 'b').split(/\s+/); return c.includes('sel') ? 'sel' : c.includes('me') ? 'me' : c.find((x) => COLORS[x]) || 'b'; };

  function vectorMap(el, o) {
    el.classList.add('tmap', 'vmap');
    el.innerHTML = `<div class="vm-gl"></div>
      <div class="tm-ctl"><button type="button" data-z="1" aria-label="+">+</button><button type="button" data-z="-1" aria-label="−">−</button>${navigator.geolocation ? '<button type="button" data-loc="1" aria-label="📍">📍</button>' : ''}</div>
      <a class="tm-attr" href="https://www.swisstopo.admin.ch" target="_blank" rel="noopener">© swisstopo · MapLibre</a>`;
    const glEl = el.querySelector('.vm-gl');
    let st = { lat: o.lat, lon: o.lon, zoom: o.zoom || 15 }, markers = o.markers || [], me = null, map = null, fb = null, dead = false, ready = false, pendingFit = null;

    const geo = () => ({ type: 'FeatureCollection', features: markers.concat(me ? [me] : []).map((m, i) => {
      const k = kind(m.cls);
      return { type: 'Feature', id: i, geometry: { type: 'Point', coordinates: [m.lon, m.lat] },
        properties: { id: m.id || '', k, label: unesc(m.label), big: !!m.big || k === 'sel', mz: (m.minLabel || 17) - 1, sk: k === 'sel' ? 0 : k === 'lib' ? 1 : k === 'study' ? 2 : 3 } };
    }) });
    const upd = () => { if (ready) map.getSource('pts').setData(geo()); };

    function boundsOf(pts) {
      const lo = pts.map((p) => p.lon), la = pts.map((p) => p.lat);
      return [[Math.min(...lo), Math.min(...la)], [Math.max(...lo), Math.max(...la)]];
    }
    function fallback() {
      if (dead || fb) return;
      if (map) { try { map.remove(); } catch (e) { /* già rimossa */ } map = null; }
      el.classList.remove('vmap'); el.innerHTML = '';
      fb = tileMap(el, Object.assign({}, o, { lat: st.lat, lon: st.lon, zoom: Math.round(st.zoom), markers }));
      if (pendingFit) fb.fit(...pendingFit);
    }

    loadML().then((gl) => {
      if (dead || !el.isConnected) return;
      map = new gl.Map({
        container: glEl, style: STYLE, center: [st.lon, st.lat], zoom: st.zoom - 1, minZoom: 5, maxZoom: 19,
        attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0,
        fadeDuration: 150, cooperativeGestures: false,
      });
      map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
      map.on('error', (e) => { if (e && e.error) console.warn('map:', e.error.message || e.error); if (!ready && e && e.error && /style|Failed to fetch|NetworkError|Load failed/i.test(String(e.error.message || e.error))) fallback(); });
      map.on('load', () => {
        if (dead) return;
        map.addSource('pts', { type: 'geojson', data: geo() });
        map.addLayer({ id: 'pts-halo', type: 'circle', source: 'pts', filter: ['==', ['get', 'k'], 'me'],
          paint: { 'circle-radius': 16, 'circle-color': 'rgba(26,115,232,0.22)' } });
        map.addLayer({ id: 'pts-c', type: 'circle', source: 'pts',
          layout: { 'circle-sort-key': ['-', 3, ['get', 'sk']] },
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, ['*', 0.7, ['match', ['get', 'k'], 'lib', RADIUS.lib, 'study', RADIUS.study, 'sel', RADIUS.sel, 'me', RADIUS.me, RADIUS.b]],
              16, ['match', ['get', 'k'], 'lib', RADIUS.lib, 'study', RADIUS.study, 'sel', RADIUS.sel, 'me', RADIUS.me, RADIUS.b]],
            'circle-color': ['match', ['get', 'k'], 'lib', COLORS.lib, 'study', COLORS.study, 'sel', COLORS.sel, 'me', COLORS.me, COLORS.b],
            'circle-stroke-color': '#fff', 'circle-stroke-width': 2,
          } });
        // Nomi: sempre per i punti «grandi», da un certo zoom per gli altri (lo zoom non si può usare nei filtri).
        const lbl = (id, filter, minzoom, over) => map.addLayer({ id, type: 'symbol', source: 'pts', minzoom, filter: ['all', ['!=', ['get', 'label'], ''], filter],
          layout: { 'text-field': ['get', 'label'], 'text-font': FONT, 'text-size': ['match', ['get', 'k'], 'sel', 15, 13],
            'text-anchor': 'left', 'text-offset': [0.85, 0], 'text-padding': 2, 'symbol-sort-key': ['get', 'sk'],
            'text-allow-overlap': !!over },
          paint: { 'text-color': ['match', ['get', 'k'], 'lib', COLORS.lib, 'study', '#17704a', 'sel', COLORS.sel, '#16181d'],
            'text-halo-color': 'rgba(255,255,255,0.95)', 'text-halo-width': 1.6 } });
        lbl('pts-l2', ['all', ['!', ['get', 'big']], ['>', ['get', 'mz'], 14]], 16);
        lbl('pts-l1', ['all', ['!', ['get', 'big']], ['<=', ['get', 'mz'], 14]], 14);
        lbl('pts-l', ['get', 'big'], 0, true);
        // Area di tocco più grande dei puntini (comodo col dito).
        map.addLayer({ id: 'pts-hit', type: 'circle', source: 'pts', filter: ['!=', ['get', 'id'], ''],
          paint: { 'circle-radius': 18, 'circle-color': '#000', 'circle-opacity': 0 } });
        ready = true;
        if (pendingFit) { api.fit(...pendingFit); pendingFit = null; }
      });
      const tap = (e) => {
        if (!o.onTap) return;
        const r = 20, p = e.point, f = map.queryRenderedFeatures([[p.x - r, p.y - r], [p.x + r, p.y + r]], { layers: ['pts-hit', 'pts-l', 'pts-l1', 'pts-l2'] })
          .filter((x) => x.properties.id)
          .sort((a, b) => { const d = (x) => { const q = map.project(x.geometry.coordinates); return Math.hypot(q.x - p.x, q.y - p.y); }; return d(a) - d(b); })[0];
        if (f) o.onTap(f.properties.id);
      };
      map.on('click', tap);
      map.on('mousemove', (e) => { if (!ready) return; const f = map.queryRenderedFeatures(e.point, { layers: ['pts-hit'] }); map.getCanvas().style.cursor = f.length ? 'pointer' : ''; });
      map.on('moveend', () => { if (o.onMove) o.onMove(); });
    }).catch(fallback);

    el.querySelector('.tm-ctl').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || fb) return;
      if (b.dataset.z && map) map.easeTo({ zoom: Math.round(map.getZoom()) + +b.dataset.z, duration: 250 });
      if (b.dataset.loc) {
        b.disabled = true;
        navigator.geolocation.getCurrentPosition((p) => {
          b.disabled = false; me = { lat: p.coords.latitude, lon: p.coords.longitude, cls: 'me', title: '📍' }; upd();
          if (map) map.easeTo({ center: [me.lon, me.lat], zoom: Math.max(map.getZoom(), 15), duration: 600 });
        }, () => { b.disabled = false; if (o.onLocErr) o.onLocErr(); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
      }
    });

    const api = {
      setMarkers(m) { markers = m || []; if (fb) return fb.setMarkers(markers); upd(); },
      setView(lat, lon, z) {
        if (fb) return fb.setView(lat, lon, z);
        st = { lat, lon, zoom: z || st.zoom };
        if (map) map.jumpTo(Object.assign({ center: [lon, lat] }, z ? { zoom: z - 1 } : {}));
      },
      fit(pts, maxZ) {
        if (fb) return fb.fit(pts, maxZ);
        if (!pts.length) return;
        if (!map || !ready) { pendingFit = [pts, maxZ]; const b = boundsOf(pts); st = Object.assign({}, st, { lat: (b[0][1] + b[1][1]) / 2, lon: (b[0][0] + b[1][0]) / 2 }); return; }
        map.fitBounds(boundsOf(pts), { padding: 36, maxZoom: (maxZ || 17) - 1, duration: 0 });
      },
      view() {
        if (fb) return fb.view();
        if (!map) return Object.assign({}, st);
        const c = map.getCenter(); return { lat: c.lat, lon: c.lng, zoom: map.getZoom() + 1 };
      },
      destroy() { dead = true; if (fb) fb.destroy(); if (map) map.remove(); },
    };
    return api;
  }

  // Le mappe di pagine già lasciate vengono chiuse (iOS ha pochi contesti WebGL).
  const live = [];
  window.HUB.map = function (el, o) {
    for (let i = live.length - 1; i >= 0; i--) if (!live[i].el.isConnected) { live[i].api.destroy(); live.splice(i, 1); }
    const api = hasGL() ? vectorMap(el, o) : tileMap(el, o);
    live.push({ el, api }); return api;
  };

  /* ---------- Vecchia mappa a tasselli (riserva, senza librerie) ---------- */
  const TILE = 256, MINZ = 7, MAXZ = 19;
  const TURL = (z, x, y) => `https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/${z}/${x}/${y}.jpeg`;
  const world = (z) => TILE * Math.pow(2, z);
  // lat/lon → pixel nel mondo intero al livello z, e ritorno.
  function project(lat, lon, z) {
    const s = Math.sin(lat * Math.PI / 180), W = world(z);
    return [(lon + 180) / 360 * W, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * W];
  }
  function unproject(x, y, z) {
    const W = world(z), n = Math.PI - 2 * Math.PI * y / W;
    return [180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))), x / W * 360 - 180];
  }

  function tileMap(el, o) {
    el.classList.add('tmap');
    el.innerHTML = `<div class="tm-tiles"></div><div class="tm-marks"></div>
      <div class="tm-ctl"><button type="button" data-z="1" aria-label="+">+</button><button type="button" data-z="-1" aria-label="−">−</button>${navigator.geolocation ? '<button type="button" data-loc="1" aria-label="📍">📍</button>' : ''}</div>
      <a class="tm-attr" href="https://www.swisstopo.admin.ch" target="_blank" rel="noopener">© swisstopo</a>`;
    const tilesEl = el.querySelector('.tm-tiles'), marksEl = el.querySelector('.tm-marks');
    let z = o.zoom || 15, c = project(o.lat, o.lon, z), markers = o.markers || [], me = null, tiles = new Map();
    const size = () => [el.clientWidth || 320, el.clientHeight || 300];

    function draw() {
      const [w, h] = size(), ox = c[0] - w / 2, oy = c[1] - h / 2, n = Math.pow(2, z);
      const keep = new Set();
      for (let tx = Math.floor(ox / TILE); tx <= Math.floor((ox + w) / TILE); tx++) {
        for (let ty = Math.floor(oy / TILE); ty <= Math.floor((oy + h) / TILE); ty++) {
          if (ty < 0 || ty >= n) continue;
          const k = `${z}/${tx}/${ty}`; keep.add(k);
          let img = tiles.get(k);
          if (!img) {
            img = new Image(); img.alt = ''; img.draggable = false; img.decoding = 'async';
            img.onerror = () => { img.style.visibility = 'hidden'; };
            img.src = TURL(z, ((tx % n) + n) % n, ty); tilesEl.appendChild(img); tiles.set(k, img);
          }
          img.style.transform = `translate(${Math.round(tx * TILE - ox)}px,${Math.round(ty * TILE - oy)}px)`;
        }
      }
      for (const [k, img] of tiles) if (!keep.has(k)) { img.remove(); tiles.delete(k); }
      marksEl.innerHTML = markers.concat(me ? [me] : []).map((m) => {
        const p = project(m.lat, m.lon, z), x = Math.round(p[0] - ox), y = Math.round(p[1] - oy);
        if (x < -40 || y < -40 || x > w + 40 || y > h + 40) return '';
        const lbl = m.label && (z >= (m.minLabel || 17) || m.big) ? `<span>${m.label}</span>` : '';
        return `<button type="button" class="tm-pin ${m.cls || ''}" data-id="${m.id || ''}" style="transform:translate(${x}px,${y}px)" aria-label="${m.title || m.label || ''}"><i></i>${lbl}</button>`;
      }).join('');
    }
    let raf = 0; const sched = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
    function zoomAt(dz, px, py) {
      const nz = Math.max(MINZ, Math.min(MAXZ, z + dz)); if (nz === z) return;
      const [w, h] = size(); px = px == null ? w / 2 : px; py = py == null ? h / 2 : py;
      const f = Math.pow(2, nz - z), wx = c[0] - w / 2 + px, wy = c[1] - h / 2 + py;
      c = [wx * f - px + w / 2, wy * f - py + h / 2]; z = nz; draw();
    }

    // Trascinare, pizzicare, rotella, doppio tocco.
    const ptr = new Map(); let moved = 0, pinch0 = 0, lastTap = 0;
    const rel = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.tm-ctl,.tm-attr')) return;
      ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0;
      if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    });
    el.addEventListener('pointermove', (e) => {
      const p = ptr.get(e.pointerId); if (!p) return;
      if (ptr.size === 1) {
        const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy);
        if (moved > 4 && !el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
        c = [c[0] - dx, c[1] - dy]; ptr.set(e.pointerId, [e.clientX, e.clientY]); sched();
      } else if (ptr.size === 2) {
        ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 99;
        const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = el.getBoundingClientRect();
        if (pinch0 && (d / pinch0 > 1.5 || d / pinch0 < 0.66)) { zoomAt(d > pinch0 ? 1 : -1, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); pinch0 = d; }
      }
    });
    const up = (e) => {
      if (!ptr.has(e.pointerId)) return; ptr.delete(e.pointerId); pinch0 = 0; if (o.onMove) o.onMove();
      if (moved < 6 && e.type === 'pointerup') {
        const pin = e.target.closest('.tm-pin');
        if (pin && pin.dataset.id && o.onTap) { o.onTap(pin.dataset.id); return; }
        const now = Date.now(); if (now - lastTap < 320) { const [x, y] = rel(e); zoomAt(1, x, y); lastTap = 0; } else lastTap = now;
      }
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    let wheel = 0;
    el.addEventListener('wheel', (e) => {
      e.preventDefault(); wheel += e.deltaY;
      if (Math.abs(wheel) > 60) { const [x, y] = rel(e); zoomAt(wheel < 0 ? 1 : -1, x, y); wheel = 0; }
    }, { passive: false });
    el.querySelector('.tm-ctl').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.z) zoomAt(+b.dataset.z);
      if (b.dataset.loc) {
        b.disabled = true;
        navigator.geolocation.getCurrentPosition((p) => {
          b.disabled = false; me = { lat: p.coords.latitude, lon: p.coords.longitude, cls: 'me', title: '📍' };
          api.setView(me.lat, me.lon, Math.max(z, 16));
        }, () => { b.disabled = false; if (o.onLocErr) o.onLocErr(); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
      }
    });
    const ro = window.ResizeObserver ? new ResizeObserver(() => draw()) : null; if (ro) ro.observe(el);

    const api = {
      setMarkers(m) { markers = m || []; draw(); },
      setView(lat, lon, nz) { if (nz) z = Math.max(MINZ, Math.min(MAXZ, nz)); c = project(lat, lon, z); draw(); },
      // Inquadra tutti i punti dati.
      fit(pts, maxZ) {
        if (!pts.length) return;
        const [w, h] = size();
        let best = MINZ;
        for (let zz = maxZ || 17; zz >= MINZ; zz--) {
          const ps = pts.map((p) => project(p.lat, p.lon, zz)), xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]);
          if (Math.max(...xs) - Math.min(...xs) < w - 60 && Math.max(...ys) - Math.min(...ys) < h - 60) { best = zz; break; }
        }
        z = best; const ps = pts.map((p) => project(p.lat, p.lon, z));
        c = [(Math.min(...ps.map((p) => p[0])) + Math.max(...ps.map((p) => p[0]))) / 2, (Math.min(...ps.map((p) => p[1])) + Math.max(...ps.map((p) => p[1]))) / 2];
        draw();
      },
      view() { const ll = unproject(c[0], c[1], z); return { lat: ll[0], lon: ll[1], zoom: z }; },
      destroy() { if (ro) ro.disconnect(); },
    };
    draw();
    return api;
  }
})();
