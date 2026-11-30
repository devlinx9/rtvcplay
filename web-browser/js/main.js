/// <reference path="../../index.d.ts" />

/* App bootstrap: menu, remote keys, startup. */
(function () {
  var menuEl = document.getElementById('menu');
  var viewEl = document.getElementById('view');

  function registerKeys() {
    try {
      var keys = ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'MediaFastForward', 'MediaRewind'];
      keys.forEach(function (k) { tizen.tvinputdevice.registerKey(k); });
    } catch (e) { /* not on a TV */ }
  }

  function leaves(tree) {
    var out = [];
    (tree || []).forEach(function (n) {
      if (n.link.url) out.push({ title: n.link.title, url: n.link.url });
      else out = out.concat(leaves(n.subtree));
    });
    return out;
  }

  function cap(s) { s = (s || '').toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); }

  /* Line icons (24x24, stroke = currentColor): look the same on every TV font. */
  var ICONS = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h5v-5.5h3v5.5h5V10"/>',
    search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.5 5.5"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>',
    series: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m9 3 3 3 3-3"/><path d="M10 10v4l3.5-2z" fill="currentColor"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
    star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    live: '<circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
    kids: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14a4 4 0 0 0 7 0"/><circle cx="9" cy="10" r=".9" fill="currentColor"/><circle cx="15" cy="10" r=".9" fill="currentColor"/>',
    dot: '<circle cx="12" cy="12" r="3" fill="currentColor"/>'
  };
  function svg(name) {
    return '<svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || ICONS.dot) + '</svg>';
  }

  function menuItem(label, icon, action) {
    var b = document.createElement('div');
    b.className = 'menu-item focusable';
    b.innerHTML = '<span class="menu-icon">' + svg(icon) + '</span><span class="menu-label"></span>';
    b.querySelector('.menu-label').textContent = label;
    b.onclick = function () {
      Array.prototype.forEach.call(menuEl.querySelectorAll('.menu-item'), function (m) { m.classList.remove('active'); });
      b.classList.add('active');
      Views.reset();
      action();
    };
    menuEl.appendChild(b);
    return b;
  }

  /* Logo + placeholder icons until the menu arrives. */
  function menuSkeleton() {
    var html = '<div class="menu-logo"><span class="logo-rtvc">RTVC</span><span class="logo-app">App</span><i class="flag-stripe"></i></div>';
    for (var i = 0; i < 8; i++) html += '<div class="menu-item skel-item"><span class="skel skel-icon"></span></div>';
    menuEl.innerHTML = html;
  }

  function buildMenu(data) {
    menuEl.innerHTML = '<div class="menu-logo"><span class="logo-rtvc">RTVC</span><span class="logo-app">App</span>' +
      '<i class="flag-stripe"></i></div>';
    var home = menuItem(T('menu.home'), 'home', function () { Views.openSlug('/home'); });
    menuItem(T('menu.search'), 'search', function () { Views.go(Views.search); });
    var icons = { 'películas': 'film', series: 'series', 'pódcast': 'mic', especiales: 'star', 'en vivo': 'live', infantil: 'kids' };
    var main = (data && data.header && data.header.menu_main) || [];
    main.forEach(function (n) {
      var title = cap(n.link.title);
      var icon = icons[title.toLowerCase()] || 'dot';
      var label = I18n.menuLabel(title);
      if (/en vivo/i.test(title)) {
        var entry = { title: title, children: leaves(n.subtree) };
        menuItem(label, icon, function () { Views.go(Views.live, entry); });
      } else if (n.link.url) {
        menuItem(label, icon, function () { Views.openSlug(n.link.url); });
      } else {
        var hubEntry = { title: title, children: leaves(n.subtree) };
        menuItem(label, icon, function () { Views.go(Views.hub, hubEntry); });
      }
    });
    home.classList.add('active');
  }

  function inMenu(el) { return el && el.closest('#menu'); }

  /* Return key (checklist #13-14, RC150007): sub page -> previous page; main screen of a section ->
   * the side menu opens on that section; in the menu -> "¿Salir de RTVC App?" (Salir = Smart Hub). */
  function returnKey() {
    if (Views.escape()) return;
    if (inMenu(Nav.current())) { Views.confirmExit(); return; }
    if (Views.back()) return;
    var item = menuEl.querySelector('.menu-item.active.focusable') || menuEl.querySelector('.menu-item.focusable');
    if (item) Nav.focus(item); else Views.confirmExit(); // menu not loaded yet
  }

  function onKey(e) {
    var k = e.keyCode;
    if (Views.modalOpen()) {
      if (Views.modalKey(k)) { e.preventDefault(); return; }
      if (k === Keys.LEFT || k === Keys.RIGHT || k === Keys.UP || k === Keys.DOWN) { Nav.move(k === Keys.LEFT ? 'left' : k === Keys.RIGHT ? 'right' : k === Keys.UP ? 'up' : 'down'); e.preventDefault(); }
      else if (k === Keys.ENTER) { var c = Nav.current(); if (c && c.onclick) c.onclick(); e.preventDefault(); }
      return; // any other key: no effect while a popup is open
    }
    if (Player.isOpen()) { if (Player.handleKey(k)) e.preventDefault(); return; }
    var cur = Nav.current();
    var typing = document.activeElement && document.activeElement.tagName === 'INPUT';
    if (typing && k !== Keys.UP && k !== Keys.DOWN && k !== Keys.BACK && k !== Keys.ESC) return;

    switch (k) {
      case Keys.LEFT: Nav.move('left'); break;
      case Keys.RIGHT: Nav.move('right'); break;
      case Keys.UP: Nav.move('up'); break;
      case Keys.DOWN: Nav.move('down'); break;
      case Keys.ENTER: if (cur && cur.onclick) cur.onclick(); else if (cur) cur.click(); break;
      case Keys.BACK: case Keys.ESC: case Keys.BACKSPACE:
        if (typing) { document.activeElement.blur(); break; }
        returnKey();
        break;
      default: return;
    }
    e.preventDefault();
  }

  /* ---------- browser mode (TV web browser via serve.js) ---------- */
  function browserMode() {
    var html = document.documentElement;
    html.className += ' browser';
    function fit() {
      var z = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
      document.body.style.zoom = z;
    }
    fit();
    window.addEventListener('resize', fit);

    // The TV browser uses the remote's Return as its own Back button: keep one history entry per
    // app level (#v1, #v2, ...) and treat each browser Back as one Return press.
    function depth() { return Views.depth() + (Player.isOpen() ? 1 : 0) + (Views.modalOpen() ? 1 : 0); }
    var hashDepth = 0;
    function hashValue() { var m = /#v(\d+)/.exec(location.hash); return m ? +m[1] : 0; }
    setInterval(function () {
      var d = Math.max(depth(), 1);
      if (d > hashDepth) { hashDepth = d; location.hash = '#v' + d; }
      else if (d < hashDepth && hashValue() === hashDepth) { history.go(d - hashDepth); hashDepth = d; }
    }, 250);
    window.addEventListener('hashchange', function () {
      var n = hashValue();
      if (n >= hashDepth) { hashDepth = n; return; } // our own history sync
      hashDepth = n;
      if (Views.modalOpen()) Views.modalKey(Keys.BACK);
      else if (Player.isOpen()) Player.handleKey(Keys.BACK);
      else returnKey();
    });
  }

  function start() {
    browserMode();
    registerKeys();
    Player.init();
    Views.init(viewEl);
    document.addEventListener('keydown', onKey);
    // Samsung multitasking: pause playback when the app goes to the background
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) Player.suspend(); else Player.restore();
    });
    // Mouse / Smart Remote pointer support
    document.addEventListener('mouseover', function (e) {
      var f = e.target.closest && e.target.closest('.focusable');
      if (f && f !== Nav.current()) Nav.focus(f);
    });
    // Pointer mode (UX150034/35): Return button top-left, Exit button top-right, shown while the pointer moves
    var ptrBack = document.getElementById('ptr-back'), ptrExit = document.getElementById('ptr-exit'), ptrTimer = null;
    ptrBack.onclick = function () { if (Views.modalOpen()) Views.modalKey(Keys.BACK); else if (Player.isOpen()) Player.handleKey(Keys.BACK); else returnKey(); };
    ptrExit.onclick = function () { if (!Views.modalOpen()) Views.confirmExit(); };
    document.addEventListener('mousemove', function () {
      ptrBack.hidden = ptrExit.hidden = false;
      clearTimeout(ptrTimer);
      ptrTimer = setTimeout(function () { ptrBack.hidden = ptrExit.hidden = true; }, 4000);
    });
    document.addEventListener('keydown', function () { ptrBack.hidden = ptrExit.hidden = true; }, true);

    // Network lost / back (checklist #24-26, NE150001/2)
    window.addEventListener('offline', Views.networkDown);
    window.addEventListener('online', Views.networkUp);
    try {
      webapis.network.addNetworkStateChangeListener(function (state) {
        if (state === webapis.network.NetworkState.GATEWAY_DISCONNECTED || state === webapis.network.NetworkState.LAN_CABLE_DETACHED) Views.networkDown();
        else if (state === webapis.network.NetworkState.GATEWAY_CONNECTED || state === webapis.network.NetworkState.LAN_CABLE_ATTACHED) Views.networkUp();
      });
    } catch (e) { /* not on a TV */ }
    // Progressive start: placeholders right away, then Inicio, the menu and the player config load
    // in parallel; each part appears as soon as it arrives (Inicio no longer waits for the menu).
    menuSkeleton();
    Views.loading();
    if (!Views.online()) Views.networkDown();
    Api.loadConfig();
    Views.openSlug('/home');
    Api.menu().catch(function () { return null; }).then(buildMenu);
  }

  start();
})();
