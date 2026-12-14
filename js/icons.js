/* Icone a linea (24×24, colore del testo). Sostituiscono le emoji in tutta l'app:
   ogni volta che la pagina cambia, le emoji nei testi diventano icone. */
(function () {
  const C = (r, x = 12, y = 12) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const P = {
    book: 'M19 4v16H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M19 16H7a2 2 0 0 0-2 2 M9 8h6',
    calendar: 'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z M16 3v4 M8 3v4 M4 11h16',
    clock: C(9) + ' M12 7v5l3 3',
    school: 'M22 9 12 5 2 9l10 4 10-4v6 M6 10.6V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.4',
    menu: 'M4 6h16 M4 12h16 M4 18h16',
    search: C(7, 10, 10) + ' M21 21l-6-6',
    inbox: 'M4 13h3l2 3h6l2-3h3 M4 13v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5l-2.5-7h-11z',
    download: 'M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2 M7 11l5 5 5-5 M12 4v12',
    upload: 'M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2 M7 9l5-5 5 5 M12 4v12',
    link: 'M9 15l6-6 M11 6l.5-.5a5 5 0 0 1 7 7L18 13 M13 18l-.5.5a5 5 0 0 1-7-7L6 11',
    help: C(9) + ' M12 17v.01 M12 13.5a1.5 1.5 0 0 1 1-1.5 2.6 2.6 0 1 0-3-4',
    settings: 'M4 6h8 M16 6h4 M4 12h2 M10 12h10 M4 18h11 M19 18h1 M14 4v4 M8 10v4 M17 16v4',
    file: 'M14 3v4a1 1 0 0 0 1 1h4 M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z M9 13h6 M9 17h4',
    clip: 'M15 7l-6.5 6.5a1.5 1.5 0 0 0 3 3L18 10a3 3 0 0 0-6-6l-6.5 6.5a4.5 4.5 0 0 0 9 9L21 13',
    pencil: 'M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16v4 M13.5 6.5l4 4',
    bookOpen: 'M3 19a9 9 0 0 1 9 0 9 9 0 0 1 9 0 M3 6a9 9 0 0 1 9 0 9 9 0 0 1 9 0 M3 6v13 M12 6v13 M21 6v13',
    list: 'M3.5 5.5 5 7l2.5-2.5 M3.5 11.5 5 13l2.5-2.5 M3.5 17.5 5 19l2.5-2.5 M11 6h9 M11 12h9 M11 18h9',
    target: C(1) + ' ' + C(5) + ' ' + C(9),
    checkCircle: C(9) + ' M9 12l2 2 4-4',
    lock: 'M5 13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z M8 11V7a4 4 0 1 1 8 0v4',
    bell: 'M10 5a2 2 0 1 1 4 0 7 7 0 0 1 4 6v3a4 4 0 0 0 2 3H4a4 4 0 0 0 2-3v-3a7 7 0 0 1 4-6 M9 17v1a3 3 0 0 0 6 0v-1',
    sparkles: 'M16 18a2 2 0 0 1 2 2 2 2 0 0 1 2-2 2 2 0 0 1-2-2 2 2 0 0 1-2 2z M16 6a2 2 0 0 1 2 2 2 2 0 0 1 2-2 2 2 0 0 1-2-2 2 2 0 0 1-2 2z M9 18a6 6 0 0 1 6-6 6 6 0 0 1-6-6 6 6 0 0 1-6 6 6 6 0 0 1 6 6z',
    loader: 'M12 6V3 M16.2 7.8l2.1-2.1 M18 12h3 M16.2 16.2l2.1 2.1 M12 18v3 M7.8 16.2l-2.1 2.1 M6 12H3 M7.8 7.8 5.7 5.7',
    alert: 'M12 9v4 M10.4 3.6 2.3 17.6a1.9 1.9 0 0 0 1.6 2.9h16.2a1.9 1.9 0 0 0 1.6-2.9L13.6 3.6a1.9 1.9 0 0 0-3.2 0z M12 16h.01',
    bolt: 'M13 3v7h6l-8 11v-7H5l8-11',
    folders: 'M9 4h3l2 2h5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2 M17 17v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2',
    building: 'M3 21h18 M5 21V10 M19 21V10 M3 9l9-6 9 6 M9 21v-7 M15 21v-7',
    video: 'M15 10l4.6-2.3A1 1 0 0 1 21 8.6v6.8a1 1 0 0 1-1.4.9L15 14 M3 8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
    world: C(9) + ' M3.6 9h16.8 M3.6 15h16.8 M11.5 3a17 17 0 0 0 0 18 M12.5 3a17 17 0 0 1 0 18',
    key: C(4, 7, 15) + ' M10 12l9-9 M16 6l3 3',
    folder: 'M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2',
    refresh: 'M20 11A8.1 8.1 0 0 0 4.5 9 M4 5v4h4 M4 13a8.1 8.1 0 0 0 15.5 2 M20 19v-4h-4',
    trash: 'M4 7h16 M10 11v6 M14 11v6 M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12 M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3',
    phone: 'M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z M11 4h2 M12 17v.01',
    ruler: 'M5 4h14a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-7a1 1 0 0 0-1 1v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1 M4 8h2 M4 12h3 M4 16h2 M8 4v2 M12 4v3 M16 4v2',
    sun: C(4) + ' M3 12h1 M20 12h1 M12 3v1 M12 20v1 M5.6 5.6l.7.7 M17.7 17.7l.7.7 M5.6 18.4l.7-.7 M17.7 6.3l.7-.7',
    users: C(4, 9, 7) + ' M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2 M16 3.1a4 4 0 0 1 0 7.8 M21 21v-2a4 4 0 0 0-3-3.9',
    user: C(4, 12, 7) + ' M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2',
    share: 'M8 9H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1 M12 14V3 M9 6l3-3 3 3',
    bulb: 'M3 12h1 M12 3v1 M20 12h1 M5.6 5.6l.7.7 M18.4 5.6l-.7.7 M9 16a5 5 0 1 1 6 0 3.5 3.5 0 0 0-1 3 2 2 0 0 1-4 0 3.5 3.5 0 0 0-1-3 M9.7 17h4.6',
    mail: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M3 7l9 6 9-6',
    check: 'M5 12l5 5L20 7',
    compass: C(9) + ' M8.5 15.5l2-5.5 5-2-2 5.5z',
    map: 'M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3z M9 4v13 M15 7v13',
    seat: 'M5 11a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3H5z M6 14v6 M18 14v6 M7 9V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v4',
    door: 'M14 12v.01 M3 21h18 M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16',
    pin: C(3, 12, 11) + ' M17.7 16.7l-4.3 4.3a2 2 0 0 1-2.8 0l-4.3-4.3a8 8 0 1 1 11.4 0z',
    info: C(9) + ' M12 8v.01 M11 12h1v4h1',
  };
  const EMO = {
    '📚': 'book', '🗓': 'calendar', '📅': 'calendar', '⏰': 'clock', '🎓': 'school', '☰': 'menu', '🔎': 'search', '📥': 'inbox',
    '⬇': 'download', '⬆': 'upload', '🔗': 'link', '❓': 'help', '⚙': 'settings', '📄': 'file', '📎': 'clip', '📝': 'pencil',
    '📖': 'bookOpen', '🧩': 'list', '🎯': 'target', '✅': 'checkCircle', '🔒': 'lock', '🔔': 'bell', '🎉': 'sparkles', '⏳': 'loader',
    '⚠': 'alert', '⚡': 'bolt', '🗂': 'folders', '🏛': 'building', '🎬': 'video', '🌐': 'world', '🔑': 'key', '📁': 'folder',
    '🔄': 'refresh', '🗑': 'trash', '📲': 'phone', '📐': 'ruler', '🌴': 'sun', '👥': 'users', '🧑': 'user', '📤': 'share',
    '💡': 'bulb', '✉': 'mail', '🆕': 'dot',
    '🧭': 'compass', '🗺': 'map', '🪑': 'seat', '🚪': 'door', '📍': 'pin', 'ℹ': 'info', '🛎': 'bell', '📋': 'list',
  };
  const svg = (name) => name === 'dot'
    ? '<svg class="ic ic-dot" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="currentColor"/></svg>'
    : `<svg class="ic ic-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[name]}"/></svg>`;
  window.HUB.ic = svg;
  const RE = new RegExp('(' + Object.keys(EMO).join('|') + ')[\\uFE0E\\uFE0F]?', 'g');
  const SKIP = /^(OPTION|SELECT|TEXTAREA|INPUT|SCRIPT|STYLE|TITLE)$/;
  function decorate(root) {
    if (!root || root.nodeType !== 1 && root.nodeType !== 3) return;
    const texts = [];
    if (root.nodeType === 3) texts.push(root);
    else { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) texts.push(n); }
    for (const n of texts) {
      if (!RE.test(n.nodeValue)) continue;
      RE.lastIndex = 0;
      const p = n.parentNode; if (!p) continue;
      if (SKIP.test(p.nodeName)) { n.nodeValue = n.nodeValue.replace(RE, '').replace(/^\s+/, ''); continue; }
      const span = document.createElement('span');
      span.innerHTML = n.nodeValue.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(RE, (m, e) => svg(EMO[e]));
      p.replaceChild(document.createRange().createContextualFragment(span.innerHTML), n);
    }
  }
  const obs = new MutationObserver((list) => { for (const m of list) { m.addedNodes.forEach(decorate); if (m.type === 'characterData') decorate(m.target); } });
  const start = () => { decorate(document.body); obs.observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
