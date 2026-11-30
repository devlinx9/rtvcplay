# RTVCPlay — versión para el navegador web (UN48J5200 y otros TV que no instalan apps)

Un PC ejecuta `serve.js` y el TV abre la app en su **Web Browser**. El servidor también pasa todo el contenido de RTVC (API, imágenes, video) por el PC en HTTP simple, lo que evita los problemas de certificados y CORS de los navegadores viejos de TV.

![Detalle de serie](../store/images/03-serie.jpg)

## Ejecutar
```bash
cd web-browser
node serve.js            # o: node serve.js 8080 — muestra la URL, p. ej. http://192.168.1.20:8000
```
En el TV: **Web Browser** → escribe la URL → agrégala a **Favoritos**.

- El PC debe estar encendido y ejecutando `node serve.js` mientras ves contenido.
- El PC y el TV deben estar en la misma red. Si el PC es una máquina virtual, configura su red en modo *bridged* (puente).
- Si el TV no llega a la página, abre el puerto: `sudo ufw allow 8000/tcp`.

## Comportamiento
La misma app y las mismas correcciones que `tizen-app/` (lista de verificación de Samsung), adaptadas al navegador del TV:
- La página se escala sola al tamaño del navegador.
- El botón Atrás del navegador (Return del control) funciona como Volver en la app instalada: cierra ventanas, sale del reproductor, vuelve una pantalla, abre el menú lateral en la pantalla principal de una sección y en el menú pregunta "¿Salir de RTVC App?" (Salir abandona la página).
- Ventanas para sin conexión (con Reintentar / Salir), confirmación de salida y "Leer más" (se desplaza con ▲▼, barra de desplazamiento).
- Reproductor: ◀▶ sobre la barra de progreso retroceden/adelantan, ▼ baja a los botones en pantalla (retroceder, reproducir/pausa, adelantar); STOP detiene y rebobina, PLAY vuelve a reproducir; tiempo transcurrido, restante y total.
- Interfaz en español, o en inglés si el idioma del navegador es inglés.
- Flechas + OK para navegar; el puntero también funciona, con botones Volver (arriba a la izquierda) y Salir (arriba a la derecha).
- "Seguir viendo", reanudar y barras de progreso como en la app del TV (guardados en el navegador de ese TV).

## Archivos
```
serve.js     servidor estático + proxy: /cms/ /img/ /img2/ /s3/ /stream/ → servidores de RTVC
index.html   estructura de la página
js/compat.js polyfills para navegadores WebKit viejos (closest, Promise, …)
js/i18n.js   textos en español / inglés (compartidos con tizen-app)
js/api.js    cliente del CMS; reescribe cada URL de RTVC hacia el proxy local
js/player.js reproductor compartido con tizen-app (aquí usa <video> HTML5: HLS nativo en el TV, hls.js en un PC)
js/*.js      navegación, pantallas, arranque (modo navegador: zoom para ajustar, Atrás vía history)
css/app.css  diseño 1920x1080 con prefijos -webkit-, sin variables CSS
```
