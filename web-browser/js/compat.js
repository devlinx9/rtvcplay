/* Polyfills for the 2015 Tizen 2.3 (old WebKit) web engine. Harmless on newer TVs. */
(function () {
  var EP = Element.prototype;

  if (!EP.matches) {
    EP.matches = EP.webkitMatchesSelector || EP.msMatchesSelector || function (sel) {
      var list = (this.document || this.ownerDocument).querySelectorAll(sel), i = list.length;
      while (--i >= 0 && list[i] !== this) {}
      return i > -1;
    };
  }

  if (!EP.closest) {
    EP.closest = function (sel) {
      var el = this;
      while (el && el.nodeType === 1) {
        if (el.matches(sel)) return el;
        el = el.parentNode;
      }
      return null;
    };
  }

  if (!EP.remove) {
    EP.remove = function () { if (this.parentNode) this.parentNode.removeChild(this); };
  }

  // Old WebKit ignores the second argument of classList.toggle
  var probe = document.createElement('div');
  probe.classList.toggle('x', false);
  if (probe.classList.contains('x')) {
    var toggle = DOMTokenList.prototype.toggle;
    DOMTokenList.prototype.toggle = function (name, force) {
      if (arguments.length > 1) {
        if (force) this.add(name); else this.remove(name);
        return !!force;
      }
      return toggle.call(this, name);
    };
  }

  // Minimal Promise (then/catch/resolve/reject/all) — enough for this app
  if (typeof window.Promise !== 'function') {
    var P = function (executor) {
      var self = this;
      self._state = 0; self._value = undefined; self._handlers = [];
      function settle(state, value) {
        if (self._state) return;
        if (state === 1 && value && typeof value.then === 'function') {
          return value.then(function (v) { settle(1, v); }, function (e) { settle(2, e); });
        }
        self._state = state; self._value = value;
        setTimeout(function () { self._handlers.forEach(run); self._handlers = null; }, 0);
      }
      function run(h) {
        var cb = self._state === 1 ? h.ok : h.fail;
        if (typeof cb !== 'function') return (self._state === 1 ? h.resolve : h.reject)(self._value);
        try { h.resolve(cb(self._value)); } catch (e) { h.reject(e); }
      }
      self._run = run;
      try { executor(function (v) { settle(1, v); }, function (e) { settle(2, e); }); } catch (e) { settle(2, e); }
    };
    P.prototype.then = function (ok, fail) {
      var self = this;
      return new P(function (resolve, reject) {
        var h = { ok: ok, fail: fail, resolve: resolve, reject: reject };
        if (self._handlers) self._handlers.push(h);
        else setTimeout(function () { self._run(h); }, 0);
      });
    };
    P.prototype['catch'] = function (fail) { return this.then(null, fail); };
    P.resolve = function (v) { return new P(function (r) { r(v); }); };
    P.reject = function (e) { return new P(function (_, r) { r(e); }); };
    P.all = function (list) {
      return new P(function (resolve, reject) {
        var out = [], left = list.length;
        if (!left) return resolve(out);
        list.forEach(function (p, i) {
          P.resolve(p).then(function (v) { out[i] = v; if (--left === 0) resolve(out); }, reject);
        });
      });
    };
    window.Promise = P;
  }
})();
