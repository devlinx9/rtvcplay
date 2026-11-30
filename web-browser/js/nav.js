/* Remote-control spatial navigation for TV.
 * Focusable elements carry class "focusable". Cards inside a horizontal
 * row share a parent with [data-row]; the row remembers its last focus. */
var Keys = {
  LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ENTER: 13,
  BACK: 10009, ESC: 27, BACKSPACE: 8,
  PLAY: 415, PAUSE: 19, PLAYPAUSE: 10252, STOP: 413, FF: 417, RW: 412
};

var Nav = (function () {
  var current = null;
  var scope = null; // element that restricts navigation (e.g. modal), null = whole app

  function visible(el) {
    if (!el || el.offsetParent === null) return false;
    return !el.closest('[hidden]');
  }

  function all() {
    var root = scope || document;
    var list = root.querySelectorAll('.focusable');
    var out = [];
    for (var i = 0; i < list.length; i++) if (visible(list[i])) out.push(list[i]);
    return out;
  }

  function rowOf(el) { return el && el.closest('[data-row]'); }

  function focus(el) {
    if (!el) return;
    if (current) current.classList.remove('focused');
    current = el;
    el.classList.add('focused');
    var row = rowOf(el);
    if (row) row._last = el;
    ensureVisible(el);
    document.body.classList.toggle('menu-open', !!el.closest('#menu'));
    if (typeof el.onfocusin === 'function') el.onfocusin();
    if (typeof api.onFocus === 'function') api.onFocus(el);
    if (el.tagName === 'INPUT') el.focus(); else if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
  }

  function ensureVisible(el) {
    // horizontal: scroll the row track
    var track = el.closest('.row-track');
    if (track) {
      var left = el.offsetLeft - 40;
      track.scrollLeft = Math.max(0, left);
    }
    // vertical: scroll the scrollable container
    var sc = el.closest('.scroll');
    if (sc) {
      // offsets (not client rects) so layout math ignores scroll state
      var target = el.closest('.row') || el, top = 0, n = target;
      while (n && n !== sc) { top += n.offsetTop; n = n.offsetParent; }
      if (n !== sc) return;
      if (el.closest('.detail-hero')) {
        sc.scrollTop = 0; // the title block (logo, synopsis, buttons) is always shown whole
      } else if (target.classList.contains('row')) {
        sc.scrollTop = Math.max(0, top - (sc.classList.contains('rows') ? 0 : 30));
      } else if (top < sc.scrollTop + 40) {
        sc.scrollTop = Math.max(0, top - 40);
      } else if (top + el.offsetHeight > sc.scrollTop + sc.clientHeight - 40) {
        sc.scrollTop = top + el.offsetHeight - sc.clientHeight + 40;
      }
      // detail pages fade the title block out while the rows below are focused
      if (sc.parentNode && sc.parentNode.classList) sc.parentNode.classList.toggle('scrolled', sc.scrollTop > 0);
    }
  }

  function center(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

  function best(from, dir, cands) {
    var fr = from.getBoundingClientRect(), fc = center(fr);
    var bestEl = null, bestScore = Infinity, vertical = dir === 'up' || dir === 'down';
    // up/down: only consider the nearest line of items (never skip a row), then pick the closest one on it
    if (vertical) {
      var gap = Infinity, line = [];
      cands.forEach(function (el) {
        if (el === from) return;
        var r = el.getBoundingClientRect();
        var g = dir === 'down' ? r.top - fr.bottom : fr.top - r.bottom;
        if (g > -fr.height / 2 && g < gap) gap = g;
      });
      cands.forEach(function (el) {
        if (el === from) return;
        var r = el.getBoundingClientRect();
        var g = dir === 'down' ? r.top - fr.bottom : fr.top - r.bottom;
        if (g > -fr.height / 2 && g <= gap + 12) line.push(el);
      });
      cands = line;
    }
    for (var i = 0; i < cands.length; i++) {
      var el = cands[i];
      if (el === from) continue;
      var r = el.getBoundingClientRect(), c = center(r);
      var dx = c.x - fc.x, dy = c.y - fc.y, main, cross;
      if (dir === 'left') { if (r.right > fr.left + 1 && c.x >= fc.x) continue; main = -dx; cross = Math.abs(dy); }
      else if (dir === 'right') { if (r.left < fr.right - 1 && c.x <= fc.x) continue; main = dx; cross = Math.abs(dy); }
      else if (dir === 'up') { if (r.bottom > fr.top + 1 && c.y >= fc.y) continue; main = -dy; cross = Math.abs(dx); }
      else { if (r.top < fr.bottom - 1 && c.y <= fc.y) continue; main = dy; cross = Math.abs(dx); }
      if (main <= 0) continue;
      var score = main + cross * (dir === 'up' || dir === 'down' ? 0.35 : 2);
      if (score < bestScore) { bestScore = score; bestEl = el; }
    }
    return bestEl;
  }

  var OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
  // Breadcrumbs of vertical moves: the opposite arrow retraces them (▼▼▼ then ▲▲▲ comes back the same way).
  // Any sideways move starts a new trail.
  var trail = [];

  function move(dir) {
    var cands = all();
    var vertical = dir === 'up' || dir === 'down';
    var top = trail[trail.length - 1];
    if (vertical && top && top.to === current && OPPOSITE[dir] === top.dir && visible(top.from) && cands.indexOf(top.from) >= 0) {
      trail.pop();
      return focus(top.from);
    }
    if (!vertical) trail = [];
    var origin = current;
    if (!current || !visible(current) || cands.indexOf(current) < 0) { focus(cands[0]); return; }
    var row = rowOf(current);
    var target = null;
    if (row && (dir === 'left' || dir === 'right')) {
      var items = Array.prototype.filter.call(row.querySelectorAll('.focusable'), visible);
      var idx = items.indexOf(current);
      target = items[idx + (dir === 'left' ? -1 : 1)];
      if (!target && dir === 'right') return; // end of row
    }
    if (!target) {
      var pool = cands;
      if (row && (dir === 'up' || dir === 'down')) pool = cands.filter(function (c) { return rowOf(c) !== row; });
      if (dir === 'up' || dir === 'down') {
        var inMenu = !!current.closest('#menu');
        pool = pool.filter(function (c) { return !!c.closest('#menu') === inMenu; });
      }
      target = best(current, dir, pool);
    }
    if (!target) return;
    var menu = target.closest('#menu');
    if (menu && !current.closest('#menu')) target = menu.querySelector('.menu-item.active') || target;
    var tRow = rowOf(target);
    // Scrolling poster rows reopen on the card you last used (TV convention);
    // grids and the on-screen keyboard always go to the item straight below/above.
    var scrolls = tRow && tRow.classList.contains('row-track') && !tRow.closest('.grid-row') &&
      tRow.scrollWidth > tRow.clientWidth + 4;
    if (scrolls && tRow !== row && tRow._last && visible(tRow._last) && (dir === 'up' || dir === 'down')) target = tRow._last;
    focus(target);
    if (vertical) {
      if (top && top.to !== origin) trail = [];
      trail.push({ from: origin, to: target, dir: dir });
      if (trail.length > 20) trail.shift();
    }
  }

  function setScope(el) { scope = el; }

  var api = {
    focus: focus,
    move: move,
    current: function () { return current; },
    setScope: setScope,
    first: function (root) {
      var el = (root || document).querySelector('.focusable');
      if (el) focus(el);
    },
    reset: function () { if (current) current.classList.remove('focused'); current = null; }
  };
  return api;
})();
