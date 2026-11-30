/* RTVCPlay public CMS client (same endpoints the rtvcplay.co website uses). */
var Api = (function () {
  var CMS = 'https://cms.rtvcplay.co';
  var SITE = 'https://rtvcplay.co';
  var hlsTemplate = 'https://streaming.rtvc.gov.co/RTVCPlay-vod/smil:[node:field_asset_id].smil/playlist.m3u8';
  var cache = {};

  /* Served by serve.js: every RTVC host goes through the local proxy (plain HTTP, no CORS/TLS issues). */
  var PROXY = true;
  var HOSTS = [
    [/https?:(\\?\/){2}cms\.rtvcplay\.co/g, '/cms'],
    [/https?:(\\?\/){2}rtvcplay-v2\.s3-accelerate\.amazonaws\.com/g, '/img'],
    [/https?:(\\?\/){2}rtvcplay-v2\.s3\.amazonaws\.com/g, '/img2'],
    [/https?:(\\?\/){2}s3\.amazonaws\.com/g, '/s3'],
    [/https?:(\\?\/){2}streaming\.rtvc\.gov\.co/g, '/stream']
  ];
  function localize(text) {
    if (!PROXY) return text;
    for (var i = 0; i < HOSTS.length; i++) text = text.replace(HOSTS[i][0], HOSTS[i][1]);
    return text;
  }
  if (PROXY) { CMS = '/cms'; hlsTemplate = localize(hlsTemplate); }

  /* Persistent cache in localStorage, so relaunches and repeat visits skip network round-trips:
   * page addresses (translate-path) and the player config for 7 days, Inicio and the menu for 30 minutes. */
  var STORE = 'rtvc.cache.', DAY = 864e5;
  var TTL = { route: 7 * DAY, page: 30 * 6e4 };
  function persisted(url, ttl) {
    try {
      var e = JSON.parse(localStorage.getItem(STORE + url));
      if (e && Date.now() - e.at < ttl) return e.data;
    } catch (x) {}
    return null;
  }
  function persist(url, data) {
    try { localStorage.setItem(STORE + url, JSON.stringify({ at: Date.now(), data: data })); } catch (x) { /* storage full: skip */ }
  }

  function get(path, ttl) {
    var url = CMS + path + (path.indexOf('?') >= 0 ? '&' : '?') + '_format=json';
    if (cache[url]) return Promise.resolve(cache[url]);
    var kept = ttl && persisted(url, ttl);
    if (kept) { cache[url] = kept; return Promise.resolve(kept); }
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.setRequestHeader('Accept', 'application/json');
      xhr.timeout = 20000;
      xhr.onload = function () {
        var data;
        try { data = JSON.parse(localize(xhr.responseText)); } catch (e) { return reject(new Error(T('err.badData'))); }
        if (xhr.status >= 400 || (data && data.message && !data.id && !data.widgets)) {
          return reject(new Error((data && data.message) || ('HTTP ' + xhr.status)));
        }
        cache[url] = data;
        if (ttl) persist(url, data);
        resolve(data);
      };
      xhr.onerror = function () { var e = new Error(T('err.network')); e.network = true; reject(e); };
      xhr.ontimeout = function () { var e = new Error(T('err.timeout')); e.network = true; reject(e); };
      xhr.send();
    });
  }

  /* Accepts "/series/x", "https://rtvcplay.co/series/x", "https://www.rtvcplay.co/x". */
  function normalizePath(slug) {
    if (!slug) return '';
    var p = String(slug).replace(/^https?:\/\/(www\.)?rtvcplay\.co/i, '').replace(/^https?:\/\/cms\.rtvcplay\.co/i, '');
    if (/^https?:/i.test(p)) return ''; // external link
    if (p.charAt(0) !== '/') p = '/' + p;
    return p.replace(/\/+$/, '') || '/home';
  }

  function resolve(slug) {
    var path = normalizePath(slug);
    return get('/router/translate-path?path=' + encodeURIComponent(path), TTL.route).then(function (r) {
      if (!r.entity) throw new Error(T('err.unavailable'));
      var e = r.entity;
      return get('/api/v1/' + e.type + '/' + e.bundle + '/' + e.id, path === '/home' ? TTL.page : 0).then(function (data) {
        data._entity = e;
        return data;
      });
    });
  }

  function img(o) {
    if (!o) return '';
    var keys = ['poster', 'cover', 'cover_desktop', 'big_poster', 'banner', 'thumbnail', 'cover_podcast', 'cover_mobile', 'cover_player', 'logo'];
    for (var i = 0; i < keys.length; i++) if (o[keys[i]] && o[keys[i]].path) return o[keys[i]].path;
    return '';
  }

  function episodes(it) {
    var n = parseInt(it.chapter_number, 10);
    if (!n) return '';
    var audio = it.chapters_audios > 0 && !it.chapters_videos;
    return audio ? T(n === 1 ? 'card.episode' : 'card.episodes', n) : T(n === 1 ? 'card.chapter' : 'card.chapters', n);
  }

  /* Map the many widget item shapes to one card model. */
  function toCard(it, view) {
    var slug = (it.related_content && it.related_content.slug) || (it.production && it.production.slug) || it.slug || it.url || it.subtitle_slug;
    var poster = (it.image && it.image.poster && it.image.poster.path) ||
                 (it.poster_audio && it.poster_audio.poster && it.poster_audio.poster.path) || '';
    var wide = (it.image && (img({ cover: it.image.cover, cover_desktop: it.image.cover_desktop, banner: it.image.banner, thumbnail: it.image.thumbnail, big_poster: it.image.desktop }))) ||
               (it.production && it.production.image && img(it.production.image)) || '';
    return {
      title: it.title || it.long_title || it.name || it.subtitle || '',
      // movies (is_unitary) come with "2 Capítulos" = movie + trailer: don't show a count for them
      subtitle: it.category || (it.is_unitary ? T('card.movie') : episodes(it)) || it.duration || it.label || '',
      synopsis: it.micro_synopsis || it.synopsis || it.description || '',
      slug: normalizePath(slug),
      external: slug && /^https?:/i.test(slug) && !normalizePath(slug),
      poster: poster || wide,
      wide: wide || poster,
      brand: it.brand && it.brand.name,
      color: it.brand && it.brand.color_label,
      logo: (it.logo && it.logo.path) || (it.production && it.production.logo && it.production.logo.path) || '',
      view: view,
      raw: it
    };
  }

  function hlsFor(assetid) {
    if (!assetid || assetid === '0') return '';
    return hlsTemplate.replace('[node:field_asset_id]', assetid);
  }

  function loadConfig() {
    return get('/api/v1/app-mobile-config', TTL.route).then(function (c) {
      if (c && c.base_url_hls) hlsTemplate = c.base_url_hls;
      return c;
    }).catch(function () { return null; });
  }

  return {
    SITE: SITE,
    get: get,
    resolve: resolve,
    normalizePath: normalizePath,
    toCard: toCard,
    img: img,
    hlsFor: hlsFor,
    loadConfig: loadConfig,
    home: function () { return resolve('/home'); },
    menu: function () { return get('/api/v1/ott_services/cross_blocks', TTL.page); },
    search: function (q) { return get('/api/v1/search?key=' + encodeURIComponent(q) + '&page=0&page_size=40'); }
  };
})();
