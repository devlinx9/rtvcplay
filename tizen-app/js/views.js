/* Screens: home/section rows, category grid, production detail, live, search. */
var Views = (function () {
  var view, stack = [];

  function h(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }
  /* The CMS writes many row titles in ALL CAPS; show them in sentence case,
   * keeping the proper nouns that appear in RTVC titles. */
  var PROPER = { colombia: 'Colombia', rtvc: 'RTVC', rtvcplay: 'RTVCPlay', 'señal': 'Señal', memoria: 'Memoria',
                 'radiónica': 'Radiónica', nacional: 'Nacional', caribe: 'Caribe', 'pódcast': 'pódcast' };
  function sentence(s) {
    s = String(s || '').trim();
    if (!s || s !== s.toUpperCase()) return s; // already mixed case: trust the CMS
    var out = s.toLowerCase().split(' ').map(function (w) { return PROPER[w] || w; }).join(' ');
    return out.charAt(0).toUpperCase() + out.slice(1);
  }

  /* Small labels: [[text, kind], …] -> <span class="chip kind"> (empty texts skipped). */
  function chips(el, list) {
    el.innerHTML = '';
    list.forEach(function (c) { if (c[0]) el.appendChild(h('span', 'chip' + (c[1] ? ' ' + c[1] : ''), c[0])); });
  }

  function stripHtml(s) { var d = document.createElement('div'); d.innerHTML = s || ''; return (d.textContent || '').trim(); }
  function bg(el, url) { if (url) el.style.backgroundImage = 'url("' + url + '")'; }

  /* Progressive images: a card keeps its image URL and only downloads it when it is on or near the
   * screen (rows below, cards to the right load as you move). It fades in once downloaded. */
  var pending = [];
  function lazyBg(el, url) { if (url) { el._bg = url; pending.push(el); } }
  function reveal(el) {
    var img = new Image();
    img.onload = img.onerror = function () { bg(el, el._bg); el.className += ' loaded'; };
    img.src = el._bg;
  }
  function loadVisible() {
    if (!pending.length) return;
    var W = Math.max(window.innerWidth, 1280), H = Math.max(window.innerHeight, 720);
    pending = pending.filter(function (el) {
      if (!document.body.contains(el)) return false;
      var r = el.getBoundingClientRect();
      if (r.width && r.top < H * 1.8 && r.bottom > -H * 0.6 && r.left < W * 1.6 && r.right > -W * 0.4) { reveal(el); return false; }
      return true;
    });
  }
  setInterval(loadVisible, 200);

  /* Grey placeholder shapes shown while content loads (instead of an empty screen). */
  function skeletonRow(shape, n) {
    var r = h('section', 'row row-' + shape + ' skeleton');
    r.appendChild(h('div', 'skel skel-title'));
    var t = h('div', 'row-track');
    for (var i = 0; i < (n || 6); i++) t.appendChild(h('div', 'card skel ' + shape));
    r.appendChild(t);
    return r;
  }

  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 3500);
  }

  function loading() {
    view.innerHTML = '';
    var p = h('div', 'preview');
    var t = h('div', 'preview-text');
    t.appendChild(h('div', 'skel skel-h1'));
    t.appendChild(h('div', 'skel skel-line'));
    t.appendChild(h('div', 'skel skel-line short'));
    p.appendChild(t);
    view.appendChild(p);
    var sc = h('div', 'scroll rows');
    sc.appendChild(skeletonRow('hero', 3));
    sc.appendChild(skeletonRow('poster', 8));
    view.appendChild(sc);
  }

  function failed(err, retry) {
    view.innerHTML = '';
    var box = h('div', 'error');
    box.appendChild(h('h2', '', T('err.loadTitle')));
    box.appendChild(h('p', '', (err && err.message ? err.message + ' ' : '') + T('err.loadHelp')));
    var b = h('button', 'btn focusable primary', T('btn.retry'));
    b.onclick = retry;
    box.appendChild(b);
    view.appendChild(box);
    Nav.focus(b);
  }

  /* ---------- routing ---------- */
  function focusIndex() {
    var list = view.querySelectorAll('.focusable');
    return Array.prototype.indexOf.call(list, Nav.current());
  }
  function go(fn, arg) {
    if (stack.length) stack[stack.length - 1].focus = focusIndex();
    var entry = { fn: fn, arg: arg };
    stack.push(entry);
    view.classList.remove('scrolled');
    Nav.reset();
    fn(arg);
    return entry;
  }
  /* Swap the screen on top of the stack (early detail -> real detail) without touching history. */
  function replace(fn, arg) {
    stack[stack.length - 1] = { fn: fn, arg: arg };
    view.classList.remove('scrolled');
    Nav.reset();
    fn(arg);
  }
  function back() {
    if (stack.length <= 1) return false;
    stack.pop();
    var top = stack[stack.length - 1];
    view.classList.remove('scrolled');
    Nav.reset();
    top.fn(top.arg, true); // draw everything at once so the previous focus can be restored
    var el = top.focus >= 0 && view.querySelectorAll('.focusable')[top.focus];
    if (el) Nav.focus(el);
    return true;
  }

  var busy = 0;
  function setBusy(on) {
    busy += on ? 1 : -1;
    document.body.classList.toggle('busy', busy > 0);
  }

  /* Open anything by site slug: decides which screen fits the resolved entity. */
  /* Cards that open a series/movie/pódcast page: the page can be drawn at once from the card. */
  function opensDetail(c) {
    var r = c && c.raw;
    if (!r) return false;
    return /^production/.test(r.content_type || r.type || '') || !!r.related_content;
  }

  /* hint = the card that was selected (optional). For titles, its page appears immediately with the
   * card's image, title and synopsis, and fills in when the full data arrives. */
  function openSlug(slug, hint) {
    if (!slug || busy) return;
    var early = opensDetail(hint) ? go(detailEarly, hint) : null;
    setBusy(true);
    Api.resolve(slug).then(function (data) {
      setBusy(false);
      if (early && stack[stack.length - 1] !== early) return; // Return was pressed meanwhile
      var e = data._entity || {};
      if (e.bundle === 'video' || e.bundle === 'audio') { if (early) back(); return playNode(data); }
      if (e.bundle === 'streaming') { if (early) back(); return playLive(data); }
      var open = early ? replace : go;
      if (e.bundle === 'production') return open(detail, data);
      if (data.contents && !data.widgets) return open(grid, data);
      open(rows, data);
    }).catch(function (err) {
      setBusy(false);
      if (early && stack[stack.length - 1] === early) back();
      var offline = err && err.network && (!online() || !window.tizen);
      if (offline) networkDown();
      if (!stack.length) failed(err, function () { openSlug(slug); }); // first screen: never leave the spinner up
      else if (!offline) toast(err.message || T('err.unavailable'));
    });
  }

  /* ---------- popups: exit confirmation, network lost, long text ---------- */
  var modal = null; // { opts, prev }
  function openModal(opts) {
    closeModal(true);
    var box = document.getElementById('modal'), body = document.getElementById('modal-body'), btns = document.getElementById('modal-btns');
    document.getElementById('modal-title').textContent = opts.title || '';
    body.innerHTML = '';
    (opts.paragraphs || [opts.body]).forEach(function (t) { if (t) body.appendChild(h('p', '', t)); });
    btns.innerHTML = '';
    var first = null;
    opts.buttons.forEach(function (b, i) {
      var el = button(b.label, function () { if (!b.keepOpen) closeModal(); if (b.action) b.action(); }, b.primary ? 'primary' : '');
      btns.appendChild(el);
      if (i === (opts.focus || 0)) first = el;
    });
    box.className = 'modal' + (opts.scroll ? ' modal-long' : '');
    modal = { opts: opts, prev: Nav.current() };
    box.hidden = false;
    body.scrollTop = 0;
    Nav.setScope(box);
    Nav.focus(first);
    setBar(document.getElementById('modal-bar'), body);
  }
  function closeModal(silent) {
    if (!modal) return;
    var prev = modal.prev;
    modal = null;
    document.getElementById('modal').hidden = true;
    Nav.setScope(null);
    if (!silent && prev && document.body.contains(prev)) Nav.focus(prev);
  }
  /* Keys while a popup is open. Arrows/OK move between its buttons (Nav is scoped to it);
   * ▲▼ scroll long text; Return closes it (or runs its onBack). Returns true when handled. */
  function modalKey(k) {
    if (!modal) return false;
    var body = document.getElementById('modal-body');
    if ((k === Keys.UP || k === Keys.DOWN) && modal.opts.scroll) {
      body.scrollTop += (k === Keys.DOWN ? 1 : -1) * 150;
      setBar(document.getElementById('modal-bar'), body);
      return true;
    }
    if (k === Keys.BACK || k === Keys.ESC || k === Keys.BACKSPACE) {
      var onBack = modal.opts.onBack;
      closeModal();
      if (onBack) onBack();
      return true;
    }
    return false;
  }

  /* Scroll indicator: thumb size = visible share, position = scroll position; hidden when nothing to scroll. */
  function setBar(bar, sc) {
    if (!bar) return;
    if (!sc || sc.scrollHeight <= sc.clientHeight + 4) { bar.hidden = true; return; }
    bar.hidden = false;
    var thumb = bar.firstChild, ratio = sc.clientHeight / sc.scrollHeight;
    thumb.style.height = Math.max(8, ratio * 100) + '%';
    thumb.style.top = (sc.scrollTop / sc.scrollHeight * 100) + '%';
  }
  function updateViewBar() {
    var sc = view && view.querySelector('.scroll');
    setBar(document.getElementById('view-bar'), sc);
  }
  setInterval(updateViewBar, 300);

  /* Installed app: back to Smart Hub. Browser version (web-browser/): leave the page. */
  function exitApp() {
    if (window.tizen) { try { tizen.application.getCurrentApplication().exit(); return; } catch (e) {} }
    try { window.close(); } catch (e) {}
    var steps = history.length - 1;
    if (steps > 0) history.go(-steps);
    setTimeout(function () { location.href = 'about:blank'; }, 800);
  }
  function online() {
    try { if (window.webapis && webapis.network && webapis.network.getActiveConnectionType() === 0) return false; } catch (e) {}
    return navigator.onLine !== false;
  }
  function confirmExit() {
    openModal({ kind: 'exit', title: T('exit.title'), body: T(window.tizen ? 'exit.body' : 'exit.bodyWeb'),
      buttons: [{ label: T('btn.exit'), primary: true, action: exitApp }, { label: T('btn.cancel') }] });
  }
  /* Checklist #24-26: popup on disconnection; Return/Exit still leave the app; everything works again on reconnect. */
  function networkDown() {
    if (modal && modal.opts.kind === 'net') return;
    openModal({ kind: 'net', title: T('net.title'), body: T('net.body'),
      buttons: [{ label: T('btn.retry'), primary: true, keepOpen: true, action: function () { if (online() || !window.tizen) { closeModal(); reload(); } } },
                { label: T('btn.exit'), action: exitApp }],
      onBack: exitApp });
  }
  function networkUp() {
    if (modal && modal.opts.kind === 'net') { closeModal(); reload(); }
  }
  /* Draw the current screen again (after reconnecting). */
  function reload() {
    if (Player.isOpen()) return;
    var top = stack[stack.length - 1];
    if (!top) return openSlug('/home');
    var idx = focusIndex();
    Nav.reset();
    top.fn(top.arg, true);
    var el = idx >= 0 && view.querySelectorAll('.focusable')[idx];
    if (el) Nav.focus(el);
  }
  function isHome() {
    var top = stack[stack.length - 1];
    return !!top && top.fn === rows && Api.normalizePath(top.arg && top.arg.slug) === '/home';
  }

  /* Plain text lines from CMS html (paragraphs, list items and line breaks become separate lines). */
  function htmlLines(html) {
    var d = document.createElement('div');
    d.innerHTML = String(html || '').replace(/<\/(p|li|h\d)>|<br\s*\/?>/gi, '\n').replace(/<li[^>]*>/gi, '• ');
    return (d.textContent || '').split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  }

  /* ---------- cards ---------- */
  function card(c, shape) {
    var el = h('div', 'card focusable ' + shape);
    var im = h('div', 'card-img');
    lazyBg(im, shape === 'poster' ? c.poster : c.wide);
    el.appendChild(im);
    if (!(shape === 'poster' ? c.poster : c.wide)) el.appendChild(h('div', 'card-fallback', c.title));
    if (c.logo && shape === 'hero') { var lg = h('img', 'card-logo'); lg.src = c.logo; el.appendChild(lg); }
    var saved = c.resumeKey && Player.saved(c.resumeKey);
    if (saved && saved.d) {
      var bar = h('div', 'card-progress'), fill = h('div');
      fill.style.width = Math.min(100, Math.max(3, saved.t / saved.d * 100)) + '%';
      bar.appendChild(fill);
      el.appendChild(bar);
    }
    var cap = h('div', 'card-cap');
    cap.appendChild(h('div', 'card-title', c.title));
    if (c.subtitle) cap.appendChild(h('div', 'card-sub', c.subtitle));
    el.appendChild(cap);
    el._card = c;
    el.onclick = function () {
      if (c.onSelect) return c.onSelect();
      if (c.slug) openSlug(c.slug, c);
      else toast(T('err.external'));
    };
    el.onfocusin = function () { preview(c); };
    return el;
  }

  function row(title, cards, shape) {
    var r = h('section', 'row row-' + shape);
    if (title) r.appendChild(h('h3', 'row-title', sentence(title)));
    var track = h('div', 'row-track');
    track.setAttribute('data-row', '1');
    cards.forEach(function (c) { track.appendChild(card(c, shape)); });
    // Room after the last card. A real element, not padding: older TV browser engines ignore a
    // scrolling row's right padding, which left the last (zoomed) card clipped against the edge.
    track.appendChild(h('div', 'row-end'));
    r.appendChild(track);
    // Posters: the focused poster's title and type are shown in this line under the row, outside the
    // scrolling strip (which clips everything at its edges), so long titles can never be cut.
    if (shape === 'poster') r.appendChild(h('div', 'row-caption'));
    return r;
  }

  /* One line of a poster grid: ▲▼ go straight up/down, no "last card" memory. */
  function gridRow(title, cards) {
    var r = row(title, cards, 'poster');
    r.className += ' grid-row';
    return r;
  }

  function shapeFor(w) {
    if (w.type === 'slider' || w.type === 'cinema') return 'hero';
    if (w.type === 'banner') return 'banner';
    if (w.view === 'poster' || w.view === 'grid') return 'poster';
    if (w.view === 'cover' || w.type === 'podcastWidget') return 'wide';
    var first = w.contents && w.contents[0];
    return first && first.image && first.image.poster ? 'poster' : 'wide';
  }

  /* ---------- preview panel (top of rows screens) ---------- */
  var pv = null;
  function preview(c) {
    if (!pv) return;
    bg(pv.bg, c.wide || c.poster);
    pv.title.textContent = c.title || '';
    chips(pv.meta, [[c.brand, 'brand'], [c.subtitle]]);
    pv.syn.textContent = stripHtml(c.synopsis);
  }
  function previewPanel() {
    var p = h('div', 'preview');
    pv = { bg: h('div', 'preview-bg'), title: h('h1', 'preview-title'), meta: h('div', 'preview-meta'), syn: h('p', 'preview-syn') };
    p.appendChild(pv.bg);
    p.appendChild(h('div', 'preview-shade'));
    var t = h('div', 'preview-text');
    t.appendChild(pv.title); t.appendChild(pv.meta); t.appendChild(pv.syn);
    p.appendChild(t);
    return p;
  }

  /* ---------- section (home, cine, niños…) ---------- */
  /* full = draw every row now (when coming back, to restore the focus); otherwise the first rows
   * appear at once and the rest follow in small batches, so the screen is usable sooner. */
  function rows(data, full) {
    view.innerHTML = '';
    view.appendChild(previewPanel());
    var sc = h('div', 'scroll rows');
    if (Api.normalizePath(data.slug) === '/home') continueRow(sc);
    var widgets = (data.widgets || []).filter(function (w) { return w.contents && w.contents.length; });
    var i = 0;
    function add(n) {
      for (var k = 0; k < n && i < widgets.length; i++) {
        var w = widgets[i], shape = shapeFor(w);
        var cards = w.contents.map(function (it) { return Api.toCard(it, shape); }).filter(function (c) { return c.slug || c.external; });
        if (cards.length) { sc.appendChild(row(w.title || (shape === 'hero' ? T('row.featured') : ''), cards, shape)); k++; }
      }
    }
    function more() {
      if (!document.body.contains(sc)) return; // the user already left this screen
      add(3);
      if (i < widgets.length) setTimeout(more, 40);
      else if (!sc.querySelector('.row')) sc.appendChild(h('p', 'empty', T('empty.section')));
    }
    add(full ? widgets.length : 3);
    if (!sc.children.length && i >= widgets.length) sc.appendChild(h('p', 'empty', T('empty.section')));
    view.appendChild(sc);
    Nav.first(sc);
    loadVisible();
    if (i < widgets.length) setTimeout(more, 40);
  }

  /* "Seguir viendo": started movies/episodes/pódcast, newest first.
   * The last card toggles an edit mode where OK removes a title. */
  var continueHolder = null, editingContinue = false;
  function continueRow(sc) {
    editingContinue = false;
    continueHolder = h('div');
    sc.appendChild(continueHolder);
    fillContinue(-1);
  }

  function fillContinue(focusIdx) {
    var holder = continueHolder, list = Player.history().slice(0, 20);
    holder.innerHTML = '';
    if (!list.length) {
      editingContinue = false;
      if (focusIdx >= 0) Nav.first(holder.parentNode);
      return;
    }
    var items = list.map(function (e, i) {
      var left = Math.max(1, Math.round((e.d - e.t) / 60));
      return {
        title: e.meta.title, subtitle: e.d ? T('card.minutesLeft', left) : '', wide: e.meta.image, poster: e.meta.image,
        synopsis: e.d ? T('card.watched', Player.fmt(e.t), Player.fmt(e.d)) : '',
        resumeKey: e.key,
        onSelect: function () {
          if (editingContinue) {
            Player.forget(e.key);
            toast(T('edit.removed'));
            return fillContinue(i);
          }
          play({ url: e.meta.url, id: e.key, title: e.meta.title, image: e.meta.image, audio: e.meta.audio,
                 poster: e.meta.audio ? e.meta.image : '', resume: true });
        }
      };
    });
    var toggleIdx = items.length;
    items.push({
      title: editingContinue ? T('edit.done') : T('edit.start'),
      subtitle: editingContinue ? T('edit.doneSub') : T('edit.startSub'),
      synopsis: editingContinue ? T('edit.doneSyn') : T('edit.startSyn'),
      onSelect: function () { editingContinue = !editingContinue; fillContinue(editingContinue ? 0 : toggleIdx); }
    });
    var r = row(editingContinue ? T('row.continueEdit') : T('row.continue'), items, 'wide');
    if (editingContinue) r.className += ' editing';
    holder.appendChild(r);
    var cards = r.querySelectorAll('.card');
    cards[toggleIdx].className += ' edit-card';
    if (focusIdx >= 0) Nav.focus(cards[Math.min(focusIdx, cards.length - 1)]);
  }

  /* Volver while editing leaves edit mode instead of navigating. */
  function escape() {
    if (!editingContinue || !continueHolder || !document.body.contains(continueHolder)) return false;
    editingContinue = false;
    fillContinue(continueHolder.querySelectorAll('.card').length - 1);
    return true;
  }

  /* ---------- category grid ---------- */
  function grid(data) {
    view.innerHTML = '';
    var sc = h('div', 'scroll page');
    sc.appendChild(h('h1', 'page-title', data.title || ''));
    var items = (data.contents || []).map(function (it) { return Api.toCard(it, 'poster'); });
    var perRow = 7;
    for (var i = 0; i < items.length; i += perRow) sc.appendChild(gridRow('', items.slice(i, i + perRow)));
    if (!items.length) sc.appendChild(h('p', 'empty', T('empty.section')));
    view.appendChild(sc);
    Nav.first(sc);
  }

  /* ---------- hub: menu entry that groups several categories ---------- */
  function hub(entry) {
    view.innerHTML = '';
    view.appendChild(previewPanel());
    var sc = h('div', 'scroll rows');
    view.appendChild(sc);
    var focused = false;
    var jobs = entry.children.map(function (child) {
      var holder = h('div');
      holder.appendChild(skeletonRow('poster', 8));
      sc.appendChild(holder);
      return Api.resolve(child.url).then(function (d) {
        holder.innerHTML = '';
        var list = d.contents || [];
        if (!list.length && d.widgets) d.widgets.forEach(function (w) { list = list.concat(w.contents || []); });
        var cards = list.slice(0, 30).map(function (it) { return Api.toCard(it, 'poster'); }).filter(function (c) { return c.slug; });
        if (!cards.length) return;
        var r = row(child.title, cards, 'poster');
        var more = card({ title: T('card.seeAll'), subtitle: child.title, slug: Api.normalizePath(child.url) }, 'poster');
        more.classList.add('more');
        var tr = r.querySelector('.row-track');
        tr.insertBefore(more, tr.querySelector('.row-end'));
        holder.appendChild(r);
        if (!focused && stack[stack.length - 1].arg === entry) { focused = true; Nav.first(sc); }
      }).catch(function () { holder.innerHTML = ''; });
    });
    Promise.all(jobs).then(function () { if (!sc.querySelector('.card')) sc.appendChild(h('p', 'empty', T('empty.section'))); });
  }

  /* ---------- production detail (series, película, pódcast) ---------- */
  /* Detail backdrop: fixed behind the whole page, so it never scrolls away or gets cut.
   * A new image fades in over the previous one (early detail -> full detail, title -> related title). */
  function backdrop(url) {
    var bd = view.querySelector('.detail-backdrop');
    if (!bd) {
      bd = h('div', 'detail-backdrop');
      bd.appendChild(h('div', 'bd-shade'));
      bd.appendChild(h('div', 'bd-dim'));
      view.insertBefore(bd, view.firstChild);
    }
    if (!url || bd._url === url) return bd;
    bd._url = url;
    var layer = h('div', 'bd-layer'), img = new Image();
    img.onload = img.onerror = function () {
      if (bd._url !== url) return;
      bg(layer, url);
      bd.insertBefore(layer, bd.querySelector('.bd-shade'));
      setTimeout(function () { layer.className += ' loaded'; }, 30);
      setTimeout(function () { // drop the layers underneath once the new one is fully visible
        var ls = bd.querySelectorAll('.bd-layer');
        for (var i = 0; i < ls.length - 1; i++) ls[i].parentNode.removeChild(ls[i]);
      }, 700);
    };
    img.src = url;
    return bd;
  }
  function keepBackdrop() {
    var bd = view.querySelector('.detail-backdrop');
    view.innerHTML = '';
    if (bd) view.appendChild(bd);
  }

  /* Detail page drawn at once from the selected card, while the full data loads. */
  function detailEarly(c) {
    keepBackdrop();
    backdrop(c.view === 'poster' ? '' : (c.wide || c.poster));
    var sc = h('div', 'scroll detail');
    var hero = h('div', 'detail-hero');
    var info = h('div', 'detail-info');
    if (c.logo) { var li = h('img', 'detail-logo'); li.src = c.logo; li.alt = c.title; info.appendChild(li); }
    else info.appendChild(h('h1', 'preview-title', c.title));
    var meta = h('div', 'preview-meta');
    chips(meta, [[c.brand, 'brand'], [c.subtitle]]);
    info.appendChild(meta);
    if (c.synopsis) info.appendChild(h('p', 'detail-syn', stripHtml(c.synopsis)));
    var btns = h('div', 'btns');
    btns.appendChild(h('div', 'skel skel-btn'));
    btns.appendChild(h('div', 'skel skel-btn short'));
    info.appendChild(btns);
    hero.appendChild(info);
    sc.appendChild(hero);
    sc.appendChild(skeletonRow('wide', 5));
    view.appendChild(sc);
  }

  function detail(p) {
    keepBackdrop();
    backdrop(p.resource && p.resource.image && Api.img(p.resource.image));
    var sc = h('div', 'scroll detail');
    var hero = h('div', 'detail-hero');
    var info = h('div', 'detail-info');
    var logo = p.resource && p.resource.logo && p.resource.logo.path;
    if (logo) { var li = h('img', 'detail-logo'); li.src = logo; li.alt = p.title; info.appendChild(li); }
    else info.appendChild(h('h1', 'preview-title', p.title));
    var meta = h('div', 'preview-meta');
    chips(meta, (p.taxonomy || []).map(function (t) { return [t.value, t.vid === 'brands' ? 'brand' : '']; })
      .concat([[p.rating && p.rating.value, 'rating']]));
    info.appendChild(meta);
    var synopsis = stripHtml(p.longDescription || p.description);
    info.appendChild(h('p', 'detail-syn', synopsis));
    var extra = [];
    (p.infoAdditional || []).forEach(function (x) { extra = extra.concat(htmlLines(x && x.value)); });

    var btns = h('div', 'btns');
    btns.setAttribute('data-row', '1');
    mainVideo(p).forEach(function (m, i) { btns.appendChild(button(m.label, m.run, i ? '' : 'primary')); });
    if (synopsis.length > 360 || extra.length) btns.appendChild(button(T('btn.readMore'), function () {
      openModal({ kind: 'more', title: p.title, paragraphs: htmlLines(p.longDescription || p.description).concat(extra), scroll: true,
                  buttons: [{ label: T('btn.close'), primary: true }] });
    }));
    if (p.trailer && p.trailer.assetid) btns.appendChild(button(T('btn.trailer'), function () {
      play({ url: Api.hlsFor(p.trailer.assetid), title: p.trailer.title || T('trailer.title', p.title), noResume: true });
    }));
    info.appendChild(btns);
    hero.appendChild(info);
    sc.appendChild(hero);

    // Video seasons
    (p.widgets || []).forEach(function (w) {
      if (w.type === 'seasonList') {
        (w.contents || []).forEach(function (season) {
          var eps = (season.contents || []).map(function (e) {
            var c = Api.toCard(e, 'wide');
            c.title = e.title; c.subtitle = e.duration || '';
            c.resumeKey = c.slug;
            return c;
          });
          if (eps.length) sc.appendChild(row(season.title && season.title !== 'Sin temporada' ? season.title : T('row.episodes'), eps, 'wide'));
        });
      }
    });
    // Audio seasons (pódcast, radionovelas)
    if (p.audiosBySeason) {
      Object.keys(p.audiosBySeason).forEach(function (sid) {
        var sname = p.seasonsPresent && p.seasonsPresent[sid] ? p.seasonsPresent[sid].value : T('row.audioEpisodes');
        var cover = p.resource && p.resource.image && Api.img(p.resource.image);
        var eps = p.audiosBySeason[sid].map(function (a) {
          var url = a.file || Api.hlsFor(a.assetid);
          return {
            title: a.title, subtitle: a.duration || '', synopsis: a.description, wide: cover, poster: cover,
            resumeKey: url,
            onSelect: function () {
              if (!url) return toast(T('err.noEpisode'));
              play({ url: url, title: a.title, audio: true, poster: cover });
            }
          };
        });
        sc.appendChild(row(sname, eps, 'wide'));
      });
    }
    // Related widgets
    (p.widgets || []).forEach(function (w) {
      if ((w.type === 'horizontalList' || w.type === 'verticalList') && w.contents && w.contents.length) {
        var shape = shapeFor(w);
        sc.appendChild(row(w.title, w.contents.map(function (it) { return Api.toCard(it, shape); }), shape));
      }
    });

    view.appendChild(sc);
    Nav.first(sc);
  }

  function button(label, fn, extra) {
    var b = h('button', 'btn focusable ' + (extra || ''), label);
    b.onclick = fn;
    return b;
  }

  function mainVideo(p) {
    if (p.video && p.video.assetid) {
      var url = Api.hlsFor(p.video.assetid), key = Api.normalizePath(p.video.slug) || url, saved = Player.saved(key);
      var image = p.resource && p.resource.image && Api.img(p.resource.image);
      var watch = function (resume) { return function () { play({ url: url, id: key, title: p.title, image: image, resume: resume }); }; };
      if (saved) return [
        { label: T('btn.resume', Player.fmt(saved.t)), run: watch(true) },
        { label: T('btn.fromStart'), run: watch(false) }
      ];
      return [{ label: T('btn.watch'), run: watch(false) }];
    }
    if (p.firstEpisode) {
      return [{ label: T('btn.firstEpisode'), run: function () { openSlug(p.firstEpisode); } }];
    }
    if (p.audios && p.audios.length) {
      var a = p.audios[0];
      var cover = p.resource && p.resource.image && Api.img(p.resource.image);
      return [{ label: T('btn.listen'), run: function () { play({ url: a.file || Api.hlsFor(a.assetid), title: a.title, audio: true, poster: cover }); } }];
    }
    return [];
  }

  /* ---------- playback ---------- */
  function play(opts) {
    var ret = Nav.current();
    opts.onClose = function () {
      // a detail page shows "Continuar (mm:ss)": redraw it with the new position
      var top = stack[stack.length - 1];
      if (top && (top.fn === detail || top.fn === rows)) {
        var idx = focusIndex();
        top.fn(top.arg, true);
        var el = view.querySelectorAll('.focusable')[idx];
        if (el) Nav.focus(el);
      } else if (ret && document.body.contains(ret)) Nav.focus(ret);
    };
    Player.open(opts);
  }

  /* An episode's own image: its entry (active: true) in the season list. */
  function nodeImage(v) {
    var found = '';
    (v.widgets || []).forEach(function (w) {
      (w.type === 'seasonList' ? w.contents || [] : []).forEach(function (s) {
        (s.contents || []).forEach(function (e) { if (e.active && !found) found = Api.img(e.image); });
      });
    });
    return found;
  }

  function playNode(v) {
    var asset = v.video && v.video.assetid;
    if (asset) return play({ url: Api.hlsFor(asset), title: v.title, id: Api.normalizePath(v.slug), image: nodeImage(v) });
    if (v.file) return play({ url: v.file, title: v.title, audio: true });
    toast(T('err.noVideo'));
  }

  function playLive(ch) {
    var c = ch.channel || {};
    if (!c.hls) return toast(T('err.noSignal'));
    var radio = /radio/i.test(ch.type || '');
    play({ url: c.hls, title: T('live.suffix', c.title || ch.title), live: true, audio: radio, poster: c.image && Api.img({ cover_player: c.image.cover_player }) });
  }

  /* ---------- live channels ---------- */
  function onAir(grill) {
    if (!grill) return '';
    var now = new Date(), mins = now.getHours() * 60 + now.getMinutes();
    for (var i = 0; i < grill.length; i++) {
      var g = grill[i];
      var s = (g.rango_de_tiempo_inicio || '').split(':'), e = (g.rango_de_tiempo_final || '').split(':');
      var a = +s[0] * 60 + (+s[1] || 0), b = +e[0] * 60 + (+e[1] || 0);
      if (b <= a) b += 24 * 60;
      if (mins >= a && mins < b) return T('live.now', stripHtml(g.programa), g.rango_de_tiempo_inicio, g.rango_de_tiempo_final);
    }
    return '';
  }

  function live(entry) {
    view.innerHTML = '';
    var sc = h('div', 'scroll page');
    sc.appendChild(h('h1', 'page-title', T('page.live')));
    var track = h('div', 'live-grid');
    track.setAttribute('data-row', '1');
    sc.appendChild(track);
    view.appendChild(sc);
    var first = true;
    entry.children.forEach(function (child) {
      var slot = h('div', 'live-slot');
      track.appendChild(slot);
      Api.resolve(child.url).then(function (ch) {
        var c = ch.channel || {};
        if (!c.hls) return slot.remove();
        var el = h('div', 'live-card focusable');
        el.style.borderTopColor = (c.brand && c.brand.color_label) || '#444';
        var cov = h('div', 'live-cover');
        bg(cov, c.image && c.image.cover_player && c.image.cover_player.path);
        el.appendChild(cov);
        if (c.image && c.image.logo_negative) { var lg = h('img', 'live-logo'); lg.src = c.image.logo_negative.path; el.appendChild(lg); }
        el.appendChild(h('div', 'live-badge', T('live.badge')));
        el.appendChild(h('div', 'card-title', c.title || child.title));
        el.appendChild(h('div', 'card-sub', onAir(c.grill) || c.subtitle || ''));
        el.onclick = function () { playLive(ch); };
        slot.appendChild(el);
        if (first && stack[stack.length - 1].arg === entry) { first = false; Nav.focus(el); }
      }).catch(function () { slot.remove(); });
    });
  }

  /* ---------- search ---------- */
  var lastQuery = '';
  function search() {
    view.innerHTML = '';
    var sc = h('div', 'scroll page search');
    sc.appendChild(h('h1', 'page-title', T('page.search')));
    var top = h('div', 'search-top');
    var input = h('input', 'search-input focusable');
    input.type = 'text';
    input.placeholder = T('search.placeholder');
    input.maxLength = 60; // IM150001
    input.value = lastQuery;
    top.appendChild(input);
    sc.appendChild(top);

    var kb = h('div', 'keyboard');
    var layout = ['abcdefghij', 'klmnñopqrs', 'tuvwxyz', '1234567890'];
    var actions = [[T('key.space'), ' ', 'wide3'], [T('key.delete'), 'del', 'wide2'], [T('key.clear'), 'clear', 'wide2']];
    function addKey(kr, label, value, extra) {
      var b = h('button', 'key focusable' + (extra ? ' ' + extra : ''), label);
      b.onclick = function () {
        if (value === 'del') input.value = input.value.slice(0, -1);
        else if (value === 'clear') input.value = '';
        else input.value += value;
        schedule();
      };
      kr.appendChild(b);
    }
    layout.forEach(function (line) {
      var kr = h('div', 'kb-row');
      kr.setAttribute('data-row', '1');
      line.split('').forEach(function (k) { addKey(kr, k, k); });
      kb.appendChild(kr);
    });
    var ar = h('div', 'kb-row');
    ar.setAttribute('data-row', '1');
    actions.forEach(function (a) { addKey(ar, a[0], a[1], 'action ' + a[2]); });
    kb.appendChild(ar);
    sc.appendChild(kb);
    var results = h('div', 'results');
    sc.appendChild(results);
    view.appendChild(sc);

    var timer;
    function schedule() { clearTimeout(timer); timer = setTimeout(run, 600); }
    function run() {
      var q = input.value.trim();
      lastQuery = q;
      results.innerHTML = '';
      if (q.length < 2) return;
      results.appendChild(h('div', 'spinner'));
      Api.search(q).then(function (r) {
        if (input.value.trim() !== q) return;
        results.innerHTML = '';
        var items = [];
        (r.widgets || []).forEach(function (w) { items = items.concat(w.contents || []); });
        var cards = items.map(function (it) { return Api.toCard(it, 'poster'); }).filter(function (c) { return c.slug; });
        if (!cards.length) return results.appendChild(h('p', 'empty', T('search.none', q)));
        for (var i = 0; i < cards.length; i += 7) results.appendChild(gridRow(i ? '' : T('row.results'), cards.slice(i, i + 7)));
      }).catch(function (e) { results.innerHTML = ''; results.appendChild(h('p', 'empty', e.message)); });
    }
    input.addEventListener('input', schedule);
    input.addEventListener('keydown', function (e) {
      if (e.keyCode === Keys.ENTER || e.keyCode === 65376) { input.blur(); run(); }
    });
    if (lastQuery) run();
    Nav.focus(kb.querySelector('.key'));
  }

  /* Focus hook: load images coming into view; a focused poster's wide caption is aligned to the
   * right when there isn't room for it on the right side of the row. */
  var shownCaption = null;
  function onFocus(el) {
    loadVisible();
    var line = el.classList.contains('poster') && !el.classList.contains('more') && el.closest('.row') && el.closest('.row').querySelector('.row-caption');
    if (shownCaption && shownCaption !== line) shownCaption.innerHTML = '';
    shownCaption = line || null;
    if (!line) return;
    var t = el.querySelector('.card-title'), s = el.querySelector('.card-sub');
    line.innerHTML = '';
    var box = h('div', 'rc-box');
    box.appendChild(h('div', 'card-title', t ? t.textContent : ''));
    if (s) box.appendChild(h('div', 'card-sub', s.textContent));
    line.appendChild(box);
    // under the poster; near the right edge, aligned to the poster's right side instead
    var track = el.closest('.row-track');
    var x = el.offsetLeft - track.scrollLeft + track.offsetLeft - line.offsetLeft;
    var flip = x + box.offsetWidth > line.clientWidth;
    if (flip) x = Math.max(0, x + el.offsetWidth - box.offsetWidth);
    box.style.marginLeft = x + 'px';
    box.className = 'rc-box' + (flip ? ' flip' : '');
  }

  function init(el) { view = el; Nav.onFocus = onFocus; }

  return {
    init: init, go: go, back: back, escape: escape, openSlug: openSlug,
    modalKey: modalKey, modalOpen: function () { return !!modal; }, confirmExit: confirmExit,
    networkDown: networkDown, networkUp: networkUp, online: online, isHome: isHome, rows: rows, hub: hub, live: live, search: search,
    toast: toast, loading: loading, failed: failed, depth: function () { return stack.length; },
    reset: function () { stack = []; }
  };
})();
