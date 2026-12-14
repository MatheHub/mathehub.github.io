/* Piccola mappa a tasselli (senza librerie) per la pagina «Orientamento».
   Tasselli: carta nazionale swisstopo (wmts.geo.admin.ch, Web Mercator), © swisstopo.
   Uso: const m = HUB.map(el, { lat, lon, zoom, markers, onTap(id) }); m.setMarkers([...]); m.setView(lat, lon, zoom); */
(function () {
  const TILE = 256, MINZ = 7, MAXZ = 19;
  const URL = (z, x, y) => `https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/${z}/${x}/${y}.jpeg`;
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

  window.HUB.map = function (el, o) {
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
            img.src = URL(z, ((tx % n) + n) % n, ty); tilesEl.appendChild(img); tiles.set(k, img);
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
        c = [c[0] - dx, c[1] - dy]; ptr.set(e.pointerId, [e.clientX, e.clientY]); draw();
      } else if (ptr.size === 2) {
        ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 99;
        const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = el.getBoundingClientRect();
        if (pinch0 && (d / pinch0 > 1.5 || d / pinch0 < 0.66)) { zoomAt(d > pinch0 ? 1 : -1, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); pinch0 = d; }
      }
    });
    const up = (e) => {
      if (!ptr.has(e.pointerId)) return; ptr.delete(e.pointerId); pinch0 = 0;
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
  };
})();
