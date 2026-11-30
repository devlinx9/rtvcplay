/* UI language follows the TV menu language (navigator.language on Tizen):
 * Spanish by default, English when the TV is set to English.
 * Catalog texts (titles, synopses) come from RTVC in Spanish and are not translated.
 * T('key', a, b) replaces {0}, {1} with the extra arguments. */
var I18n = (function () {
  var STRINGS = {
    es: {
      'menu.home': 'Inicio', 'menu.search': 'Buscar',
      'menu.películas': 'Películas', 'menu.series': 'Series', 'menu.pódcast': 'Pódcast', 'menu.especiales': 'Especiales',
      'menu.en vivo': 'En vivo', 'menu.infantil': 'Infantil',

      'row.featured': 'Destacados', 'row.continue': 'Seguir viendo', 'row.continueEdit': 'Seguir viendo  ·  OK para quitar',
      'row.episodes': 'Capítulos', 'row.audioEpisodes': 'Episodios', 'row.results': 'Resultados',
      'card.seeAll': 'Ver todo', 'card.minutesLeft': 'Quedan {0} min', 'card.watched': 'Viste {0} de {1}',
      'card.movie': 'Película', 'card.chapter': '{0} capítulo', 'card.chapters': '{0} capítulos',
      'card.episode': '{0} episodio', 'card.episodes': '{0} episodios',
      'edit.start': 'Quitar títulos', 'edit.startSub': 'Editar esta fila', 'edit.startSyn': 'Quita títulos que ya no quieras seguir viendo.',
      'edit.done': 'Listo', 'edit.doneSub': 'Terminar', 'edit.doneSyn': 'Presiona OK sobre un título para quitarlo de Seguir viendo.',
      'edit.removed': 'Quitado de Seguir viendo',

      'btn.watch': 'Ver ahora', 'btn.resume': 'Continuar ({0})', 'btn.fromStart': 'Desde el inicio',
      'btn.firstEpisode': 'Ver capítulo 1', 'btn.listen': 'Escuchar', 'btn.trailer': 'Tráiler', 'btn.readMore': 'Leer más',
      'btn.retry': 'Reintentar', 'btn.exit': 'Salir', 'btn.cancel': 'Cancelar', 'btn.ok': 'Aceptar', 'btn.back': 'Volver', 'btn.close': 'Cerrar',
      'trailer.title': 'Tráiler: {0}',

      'page.live': 'En vivo', 'page.search': 'Buscar', 'live.badge': 'En vivo', 'live.suffix': '{0} · En vivo', 'live.now': 'Ahora: {0} ({1}–{2})',
      'search.placeholder': 'Series, películas, pódcast…', 'search.none': 'No hay resultados para "{0}". Prueba con otra palabra.',
      'key.space': 'Espacio', 'key.delete': 'Borrar', 'key.clear': 'Limpiar',

      'empty.section': 'Todavía no hay contenidos en esta sección.',
      'err.loadTitle': 'No pudimos cargar este contenido',
      'err.loadHelp': 'Revisa la conexión del televisor e inténtalo de nuevo. Si el problema sigue, el servicio de RTVC puede no estar disponible en este momento.',
      'err.unavailable': 'Este contenido no está disponible en este momento.',
      'err.external': 'Este contenido solo está disponible en el sitio web de RTVC.',
      'err.noVideo': 'Este título no tiene video disponible.', 'err.noEpisode': 'Este episodio no está disponible.',
      'err.noSignal': 'La señal en vivo no está disponible en este momento.',
      'err.network': 'Sin conexión a internet.', 'err.timeout': 'El servidor tardó demasiado en responder.', 'err.badData': 'El servidor envió una respuesta que no se pudo leer.',
      'err.play': 'No se pudo reproducir este contenido. Puede que no esté disponible en tu país o que el servidor no responda. Prueba con otro título.',

      'net.title': 'Sin conexión a internet',
      'net.body': 'El televisor perdió la conexión. Revisa el cable de red o el Wi-Fi en Configuración › General › Red, y vuelve a intentarlo.',
      'exit.title': '¿Salir de RTVC App?', 'exit.body': 'Volverás a Smart Hub.', 'exit.bodyWeb': 'Saldrás de la página de RTVC App.',
      'more.title': 'Sinopsis',

      'player.paused': 'Pausa', 'player.stopped': 'Detenido · presiona reproducir para ver desde el inicio', 'player.live': 'EN VIVO',
      'player.hint': 'OK: pausa  ·  izquierda / derecha: retroceder o adelantar (mantén para ir más rápido)  ·  abajo: controles  ·  Volver: salir',
      'player.rewind': 'Retroceder 10 segundos', 'player.forward': 'Adelantar 10 segundos', 'player.playPause': 'Reproducir o pausar',
      'player.remaining': '-{0}',
      'resume.question': '¿Continuar donde lo dejaste?', 'resume.continue': 'Continuar desde {0}', 'resume.fromStart': 'Desde el inicio'
    },
    en: {
      'menu.home': 'Home', 'menu.search': 'Search',
      'menu.películas': 'Movies', 'menu.series': 'Series', 'menu.pódcast': 'Podcasts', 'menu.especiales': 'Specials',
      'menu.en vivo': 'Live', 'menu.infantil': 'Kids',

      'row.featured': 'Featured', 'row.continue': 'Continue watching', 'row.continueEdit': 'Continue watching  ·  OK to remove',
      'row.episodes': 'Episodes', 'row.audioEpisodes': 'Episodes', 'row.results': 'Results',
      'card.seeAll': 'See all', 'card.minutesLeft': '{0} min left', 'card.watched': 'Watched {0} of {1}',
      'card.movie': 'Movie', 'card.chapter': '{0} episode', 'card.chapters': '{0} episodes',
      'card.episode': '{0} episode', 'card.episodes': '{0} episodes',
      'edit.start': 'Remove titles', 'edit.startSub': 'Edit this row', 'edit.startSyn': 'Remove titles you no longer want to continue.',
      'edit.done': 'Done', 'edit.doneSub': 'Finish', 'edit.doneSyn': 'Press OK on a title to remove it from Continue watching.',
      'edit.removed': 'Removed from Continue watching',

      'btn.watch': 'Watch now', 'btn.resume': 'Resume ({0})', 'btn.fromStart': 'From the beginning',
      'btn.firstEpisode': 'Watch episode 1', 'btn.listen': 'Listen', 'btn.trailer': 'Trailer', 'btn.readMore': 'Read more',
      'btn.retry': 'Try again', 'btn.exit': 'Exit', 'btn.cancel': 'Cancel', 'btn.ok': 'OK', 'btn.back': 'Back', 'btn.close': 'Close',
      'trailer.title': 'Trailer: {0}',

      'page.live': 'Live', 'page.search': 'Search', 'live.badge': 'Live', 'live.suffix': '{0} · Live', 'live.now': 'Now: {0} ({1}–{2})',
      'search.placeholder': 'Series, movies, podcasts…', 'search.none': 'No results for "{0}". Try another word.',
      'key.space': 'Space', 'key.delete': 'Delete', 'key.clear': 'Clear',

      'empty.section': 'There is no content in this section yet.',
      'err.loadTitle': 'We couldn’t load this content',
      'err.loadHelp': 'Check the TV’s connection and try again. If the problem continues, the RTVC service may be unavailable right now.',
      'err.unavailable': 'This content isn’t available right now.',
      'err.external': 'This content is only available on the RTVC website.',
      'err.noVideo': 'This title has no video available.', 'err.noEpisode': 'This episode isn’t available.',
      'err.noSignal': 'The live feed isn’t available right now.',
      'err.network': 'No internet connection.', 'err.timeout': 'The server took too long to respond.', 'err.badData': 'The server sent a response that couldn’t be read.',
      'err.play': 'This content couldn’t be played. It may not be available in your country, or the server isn’t responding. Try another title.',

      'net.title': 'No internet connection',
      'net.body': 'The TV lost its connection. Check the network cable or Wi-Fi in Settings › General › Network, then try again.',
      'exit.title': 'Exit RTVC App?', 'exit.body': 'You’ll go back to Smart Hub.', 'exit.bodyWeb': 'You’ll leave the RTVC App page.',
      'more.title': 'Synopsis',

      'player.paused': 'Paused', 'player.stopped': 'Stopped · press play to watch from the beginning', 'player.live': 'LIVE',
      'player.hint': 'OK: pause  ·  left / right: rewind or forward (hold to go faster)  ·  down: controls  ·  Back: exit',
      'player.rewind': 'Rewind 10 seconds', 'player.forward': 'Forward 10 seconds', 'player.playPause': 'Play or pause',
      'player.remaining': '-{0}',
      'resume.question': 'Continue where you left off?', 'resume.continue': 'Resume from {0}', 'resume.fromStart': 'From the beginning'
    }
  };

  function detect() {
    var m = /[?&]lang=([a-z]{2})/.exec(location.search); // testing override
    var lang = (m && m[1]) || navigator.language || navigator.userLanguage || 'es';
    return /^en/i.test(lang) ? 'en' : 'es';
  }
  var lang = detect();
  document.documentElement.lang = lang;

  function T(key) {
    var s = (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.es[key] || key;
    for (var i = 1; i < arguments.length; i++) s = s.split('{' + (i - 1) + '}').join(arguments[i]);
    return s;
  }

  /* Menu titles come from RTVC's CMS in Spanish: translate the known ones. */
  function menuLabel(title) { var k = 'menu.' + String(title).toLowerCase(); return (STRINGS[lang][k]) || title; }

  return { T: T, lang: lang, menuLabel: menuLabel };
})();
var T = I18n.T;
