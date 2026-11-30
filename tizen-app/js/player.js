/* Fullscreen player: HLS (VOD + live) and MP3 (podcasts).
 * On a Samsung TV it uses the native AVPlay engine (webapis.avplay, Tizen 2.3+).
 * In a desktop browser it falls back to HTML5 <video>, with hls.js when needed. */
var Player = (function () {
  var box, ui, title, progress, cur, dur, status, spinner, posterEl;
  var engine = null, hideTimer = null, onClose = null, isLive = false;

  function fmt(s) {
    if (!isFinite(s) || s <= 0) return '';
    s = Math.floor(s);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  }

  var seekTarget = null, seekTimer = null, started = false, lastUrl = '';
  var resumeId = null, resumeMeta = null, pendingResume = 0, lastSave = 0;
  var resumeBox, resumeBtns, resumeInfo, resumeIdx = 0;
  var stopped = false, wasPlaying = false, playBtn;
  /* Keyboard focus inside the player (UX150037): 'bar' (◀▶ seek, OK play/pause) or a control button 0-2
   * (◀▶ move, OK activates). ▼ goes from the bar to the buttons, ▲ back. */
  var pfocus = 'bar', CONTROLS = ['pctl-rw', 'pctl-play', 'pctl-ff'];
  function showFocus() {
    document.getElementById('player-bar-wrap').classList.toggle('focused', pfocus === 'bar');
    CONTROLS.forEach(function (id, i) { document.getElementById(id).classList.toggle('focused', pfocus === i); });
  }
  function activate(i) {
    if (i === 0) seek(-1);
    else if (i === 2) seek(1);
    else if (stopped) playFromStop();
    else { engine.toggle(); flash(); }
  }

  /* VI150001: no screensaver while something plays (webapis.appcommon, TV only). */
  function screensaver(on) {
    try {
      var s = webapis.appcommon.AppCommonScreenSaverState;
      webapis.appcommon.setScreenSaver(on ? s.SCREEN_SAVER_ON : s.SCREEN_SAVER_OFF, function () {}, function () {});
    } catch (e) {}
  }
  function setPlayingIcon(playing) { if (playBtn) playBtn.classList.toggle('is-playing', !!playing); }
  /* Brief highlight on the on-screen control that matches the key pressed. */
  function hit(id) {
    var b = document.getElementById(id);
    if (!b) return;
    b.classList.add('hit');
    setTimeout(function () { b.classList.remove('hit'); }, 250);
  }

  /* Last position per stream, kept in localStorage (survives closing the app). */
  var Resume = (function () {
    var KEY = 'rtvc.resume', MAX = 200;
    function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
    function store(m) { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} }
    return {
      get: function (id) { var e = id && load()[id]; return e && e.t > 0 ? e : null; },
      set: function (id, t, d, meta) {
        var m = load();
        if (t < 15 || (d && d - t < 60)) delete m[id]; // barely started, or finished
        else m[id] = { t: Math.floor(t), d: Math.floor(d || 0), at: Date.now(), meta: meta || (m[id] && m[id].meta) };
        var ids = Object.keys(m);
        if (ids.length > MAX) {
          ids.sort(function (a, b) { return m[a].at - m[b].at; });
          ids.slice(0, ids.length - MAX).forEach(function (k) { delete m[k]; });
        }
        store(m);
      },
      clear: function (id) { var m = load(); delete m[id]; store(m); },
      /* Most recent first; only entries that know what to show and play. */
      list: function () {
        var m = load();
        return Object.keys(m).filter(function (k) { return m[k].meta && m[k].meta.url; })
          .sort(function (a, b) { return m[b].at - m[a].at; })
          .map(function (k) { var e = m[k]; e.key = k; return e; });
      }
    };
  })();

  function savePosition() {
    if (!resumeId || !started) return;
    var pos = engine.position();
    if (pos.d) Resume.set(resumeId, pos.t, pos.d, resumeMeta);
  }

  function paint(t, d) {
    cur.textContent = isLive ? T('player.live') : (fmt(t) || '0:00');
    dur.textContent = isLive || !d ? '' : T('player.remaining', fmt(Math.max(0, d - t)) || '0:00') + '  /  ' + fmt(d);
    progress.style.width = isLive ? '100%' : ((t / (d || 1)) * 100) + '%';
  }

  /* Callbacks shared by both engines. */
  var events = {
    time: function (t, d) {
      if (seekTarget !== null) return;
      paint(t, d);
      if (resumeId && started && d > 0 && Date.now() - lastSave > 5000) {
        lastSave = Date.now();
        Resume.set(resumeId, t, d, resumeMeta);
      }
    },
    waiting: function () { spinner.hidden = false; },
    ready: function () { spinner.hidden = true; },
    playing: function () {
      // AVPlay also reports "buffering complete" while paused (e.g. after a seek): that's not playback
      if (engine && engine.isAvplay && engine.isPaused() && started) { spinner.hidden = true; return; }
      started = true; stopped = false; spinner.hidden = true; status.textContent = ''; flash();
      setPlayingIcon(true);
      screensaver(false);
      if (pendingResume) {
        var t = pendingResume;
        pendingResume = 0;
        engine.seekTo(t);
        paint(t, engine.position().d);
      }
    },
    paused: function () {
      if (!stopped) status.textContent = T('player.paused');
      setPlayingIcon(false);
      screensaver(true);
      showUi();
    },
    ended: function () { if (resumeId) Resume.clear(resumeId); resumeId = null; close(); },
    error: function () {
      if (engine && engine.isAvplay && !started && lastUrl) {
        try { engine.stop(); } catch (e) {}
        engine = videoEngine();
        return engine.load(lastUrl);
      }
      spinner.hidden = true;
      status.textContent = T('err.play');
      setPlayingIcon(false);
      screensaver(true);
      showUi();
      if (!Views.online()) Views.networkDown(); // stream stopped because the network dropped (checklist #35)
    }
  };

  /* ---------- Samsung AVPlay engine ---------- */
  function avplayEngine() {
    var av = window.webapis.avplay, obj = document.getElementById('avplay');
    var paused = false, timer = null;
    function tick() {
      try { events.time(av.getCurrentTime() / 1000, av.getDuration() / 1000); } catch (e) {}
    }
    return {
      isAvplay: true,
      load: function (url) {
        obj.hidden = false;
        document.documentElement.classList.add('avplaying');
        paused = false;
        try { av.stop(); av.close(); } catch (e) {}
        av.open(url);
        av.setDisplayRect(0, 0, 1920, 1080);
        try { av.setDisplayMethod('PLAYER_DISPLAY_MODE_LETTER_BOX'); } catch (e) {}
        av.setListener({
          onbufferingstart: events.waiting,
          onbufferingcomplete: events.playing,
          onstreamcompleted: events.ended,
          onerror: events.error
        });
        av.prepareAsync(function () { av.play(); events.playing(); }, events.error);
        timer = setInterval(tick, 1000);
      },
      toggle: function () {
        if (paused) { av.play(); paused = false; events.playing(); } else { av.pause(); paused = true; events.paused(); }
      },
      play: function () { if (paused) this.toggle(); },
      pause: function () { if (!paused) this.toggle(); },
      isPaused: function () { return paused; },
      position: function () {
        try { return { t: av.getCurrentTime() / 1000, d: av.getDuration() / 1000 }; } catch (e) { return { t: 0, d: 0 }; }
      },
      seekTo: function (sec) {
        events.waiting();
        // after a seek while paused/stopped, only drop the spinner: don't report "playing"
        var done = function () { tick(); if (paused) events.ready(); else events.playing(); };
        try { av.seekTo(Math.floor(sec * 1000), done, done); } catch (e) {}
      },
      // Home button / app switch: AVPlay must release the decoder and get it back on return
      suspend: function () { try { av.suspend(); } catch (e) {} },
      restore: function () { try { av.restore(); } catch (e) {} },
      stop: function () {
        clearInterval(timer);
        try { av.stop(); av.close(); } catch (e) {}
        obj.hidden = true;
        document.documentElement.classList.remove('avplaying');
      }
    };
  }

  /* ---------- HTML5 <video> engine (desktop preview / fallback) ---------- */
  function videoEngine() {
    var video = document.getElementById('video'), hls = null;
    if (!video._wired) {
      video._wired = true;
      video.addEventListener('timeupdate', function () { events.time(video.currentTime, video.duration); });
      video.addEventListener('waiting', events.waiting);
      video.addEventListener('playing', events.playing);
      video.addEventListener('pause', events.paused);
      video.addEventListener('ended', events.ended);
      video.addEventListener('error', events.error);
    }
    function needsHlsJs(url) {
      return /\.m3u8/.test(url) && !video.canPlayType('application/vnd.apple.mpegurl') && window.MediaSource;
    }
    function start(url) {
      if (hls) { hls.destroy(); hls = null; }
      if (needsHlsJs(url) && window.Hls && window.Hls.isSupported()) {
        hls = new window.Hls();
        hls.loadSource(url);
        hls.attachMedia(video);
      } else {
        video.src = url;
      }
      var p = video.play();
      if (p && p['catch']) p['catch'](function () {});
    }
    return {
      load: function (url) {
        if (!needsHlsJs(url) || window.Hls) return start(url);
        var s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js';
        s.onload = s.onerror = function () { start(url); };
        document.head.appendChild(s);
      },
      toggle: function () { if (video.paused) video.play(); else video.pause(); },
      play: function () { video.play(); },
      pause: function () { video.pause(); },
      isPaused: function () { return video.paused; },
      position: function () { return { t: video.currentTime, d: isFinite(video.duration) ? video.duration : 0 }; },
      seekTo: function (sec) { video.currentTime = sec; },
      suspend: function () { video.pause(); },
      restore: function () {},
      stop: function () {
        try { video.pause(); } catch (e) {}
        if (hls) { hls.destroy(); hls = null; }
        video.removeAttribute('src');
        try { video.load(); } catch (e) {}
      }
    };
  }

  function init() {
    box = document.getElementById('player');
    ui = document.getElementById('player-ui');
    title = document.getElementById('player-title');
    progress = document.getElementById('player-progress');
    cur = document.getElementById('player-cur');
    dur = document.getElementById('player-dur');
    status = document.getElementById('player-status');
    spinner = document.getElementById('player-spinner');
    posterEl = document.getElementById('player-poster');
    resumeBox = document.getElementById('player-resume');
    resumeInfo = document.getElementById('player-resume-info');
    resumeBtns = resumeBox.querySelectorAll('.rbtn');
    resumeBtns[0].onclick = function () { chooseResume(0); };
    resumeBtns[1].onclick = function () { chooseResume(1); };
    engine = (window.webapis && window.webapis.avplay) ? avplayEngine() : videoEngine();
    document.getElementById('player-hint').textContent = T('player.hint');
    document.getElementById('player-resume-q').textContent = T('resume.question');
    document.getElementById('player-resume-start').textContent = T('resume.fromStart');
    // on-screen controls (UX150036): same actions as the remote keys, clickable with the pointer
    playBtn = document.getElementById('pctl-play');
    playBtn.onclick = function () { handleKey(Keys.PLAYPAUSE); };
    document.getElementById('pctl-rw').onclick = function () { handleKey(Keys.RW); };
    document.getElementById('pctl-ff').onclick = function () { handleKey(Keys.FF); };
    playBtn.title = T('player.playPause');
    document.getElementById('pctl-rw').title = T('player.rewind');
    document.getElementById('pctl-ff').title = T('player.forward');
    box.addEventListener('mousemove', flash);
  }

  /* VI150007: STOP stops (and rewinds); PLAY then starts again from the beginning. */
  function stop() {
    if (isLive) { engine.pause(); return; }
    stopped = true;
    engine.pause();
    cancelSeek();
    engine.seekTo(0);
    spinner.hidden = true;
    paint(0, engine.position().d);
    status.textContent = T('player.stopped');
    showUi();
  }
  function playFromStop() {
    stopped = false;
    status.textContent = '';
    engine.play();
    flash();
  }

  function open(opts) {
    onClose = opts.onClose || null;
    isLive = !!opts.live;
    title.textContent = opts.title || '';
    status.textContent = '';
    progress.style.width = '0';
    cur.textContent = ''; dur.textContent = '';
    posterEl.style.backgroundImage = opts.poster ? 'url("' + opts.poster + '")' : '';
    posterEl.hidden = !opts.audio;
    box.hidden = false;
    spinner.hidden = false;
    showUi();
    cancelSeek();
    started = false;
    stopped = false;
    setPlayingIcon(false);
    pfocus = 'bar';
    showFocus();
    lastUrl = opts.url;
    engine = (window.webapis && window.webapis.avplay) ? avplayEngine() : videoEngine();
    resumeId = (isLive || opts.noResume) ? null : (opts.id || opts.url); // content slug when known, so cards can look it up
    // what the "Seguir viendo" row needs to show and replay this entry
    resumeMeta = { title: opts.title || '', image: opts.image || opts.poster || '', url: opts.url, audio: !!opts.audio };
    var saved = Resume.get(resumeId);
    if (saved && opts.resume === undefined) return askResume(saved);
    begin(saved && opts.resume ? saved.t : 0);
  }

  function begin(from) {
    resumeBox.hidden = true;
    pendingResume = from || 0;
    spinner.hidden = false;
    try { engine.load(lastUrl); } catch (e) { events.error(); }
  }

  /* "Continuar desde 12:34" / "Desde el inicio" before loading the stream. */
  function askResume(saved) {
    spinner.hidden = true;
    resumeBtns[0].textContent = T('resume.continue', fmt(saved.t));
    resumeInfo.textContent = saved.d ? T('card.watched', fmt(saved.t), fmt(saved.d)) : '';
    resumeBox.hidden = false;
    focusResume(0);
  }
  function focusResume(i) {
    resumeIdx = i;
    resumeBtns[0].classList.toggle('focused', i === 0);
    resumeBtns[1].classList.toggle('focused', i === 1);
  }
  function chooseResume(i) {
    var saved = Resume.get(resumeId);
    begin(i === 0 && saved ? saved.t : 0);
  }

  function close() {
    cancelSeek();
    savePosition();
    resumeBox.hidden = true;
    engine.stop();
    screensaver(true);
    box.hidden = true;
    clearTimeout(hideTimer);
    var cb = onClose; onClose = null;
    if (cb) cb();
  }

  function showUi() { ui.classList.add('show'); clearTimeout(hideTimer); }
  function flash() {
    showUi();
    hideTimer = setTimeout(function () { if (!status.textContent) ui.classList.remove('show'); }, 3500);
  }

  /* Seek preview: each press moves the bar and clock immediately; presses
   * accumulate and the real seek runs once, 700 ms after the last press.
   * Holding the key speeds up the step (10 s, then 30 s, then 60 s). */
  var seekPresses = 0;
  function seek(dir) {
    if (isLive) return;
    var pos = engine.position();
    if (!pos.d) return;
    seekPresses = seekTarget === null ? 1 : seekPresses + 1;
    var step = seekPresses > 12 ? 60 : seekPresses > 5 ? 30 : 10;
    var from = seekTarget === null ? pos.t : seekTarget;
    seekTarget = Math.max(0, Math.min(pos.d - 1, from + dir * step));
    paint(seekTarget, pos.d);
    status.textContent = (dir > 0 ? '»  ' : '«  ') + (fmt(seekTarget) || '0:00');
    showUi();
    clearTimeout(seekTimer);
    seekTimer = setTimeout(commitSeek, 700);
  }
  function commitSeek() {
    clearTimeout(seekTimer);
    seekTimer = null; // no seek pending any more
    if (seekTarget === null) return;
    var t = seekTarget;
    engine.seekTo(t);
    status.textContent = '';
    // keep showing the target until the engine reports the new position
    setTimeout(function () { seekTarget = null; }, 1200);
    flash();
  }
  function cancelSeek() { clearTimeout(seekTimer); seekTimer = null; seekTarget = null; seekPresses = 0; }

  /* Returns true if the key was consumed. */
  function handleKey(k) {
    if (box.hidden) return false;
    if (!resumeBox.hidden) {
      if (k === Keys.LEFT || k === Keys.RIGHT || k === Keys.UP || k === Keys.DOWN) focusResume(resumeIdx ? 0 : 1);
      else if (k === Keys.ENTER || k === Keys.PLAY || k === Keys.PLAYPAUSE) chooseResume(resumeIdx);
      else if (k === Keys.BACK || k === Keys.ESC || k === Keys.BACKSPACE || k === Keys.STOP) close();
      return true;
    }
    switch (k) {
      case Keys.ENTER:
        if (pfocus !== 'bar' && !seekTimer) { hit(CONTROLS[pfocus]); activate(pfocus); break; }
        /* falls through: OK on the bar = play/pause */
      case Keys.PLAYPAUSE:
        hit('pctl-play');
        if (seekTimer) { commitSeek(); break; } // OK during a seek preview: jump now
        if (stopped) { playFromStop(); break; }
        engine.toggle(); flash(); break;
      case Keys.PLAY: hit('pctl-play'); if (stopped) playFromStop(); else { engine.play(); flash(); } break;
      case Keys.PAUSE: hit('pctl-play'); engine.pause(); break;
      case Keys.STOP: stop(); break;
      case Keys.RW: hit('pctl-rw'); seek(-1); break;
      case Keys.FF: hit('pctl-ff'); seek(1); break;
      case Keys.LEFT: case Keys.RIGHT:
        var dir = k === Keys.LEFT ? -1 : 1;
        if (pfocus === 'bar') { hit(dir < 0 ? 'pctl-rw' : 'pctl-ff'); seek(dir); }
        else { pfocus = Math.max(0, Math.min(2, pfocus + dir)); showFocus(); flash(); }
        break;
      case Keys.DOWN: if (pfocus === 'bar' && !isLive) { pfocus = 1; showFocus(); } flash(); break;
      case Keys.UP: if (pfocus !== 'bar') { pfocus = 'bar'; showFocus(); } flash(); break;
      case Keys.BACK: case Keys.ESC: case Keys.BACKSPACE: close(); break;
      default: return true;
    }
    return true;
  }

  return {
    init: init, open: open, close: close, handleKey: handleKey, fmt: fmt,
    isOpen: function () { return !box.hidden; },
    /* App hidden (Home button, another app): pause and remember the position; on return stay paused with the bar shown. */
    /* App hidden (Home button, another app): pause and remember the position.
     * Back in the app: continue playing if it was playing, stay paused if it was paused (MU150002). */
    suspend: function () {
      if (box.hidden || !engine) return;
      savePosition();
      wasPlaying = !engine.isPaused() && !stopped;
      try { engine.pause(); engine.suspend(); } catch (e) {}
    },
    restore: function () {
      if (box.hidden || !engine) return;
      try { engine.restore(); } catch (e) {}
      if (wasPlaying) { engine.play(); flash(); }
      else { if (!stopped) status.textContent = T('player.paused'); showUi(); }
    },
    saved: function (url) { return Resume.get(url); },
    history: function () { return Resume.list(); },
    forget: function (key) { Resume.clear(key); }
  };
})();
