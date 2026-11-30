# RTVCPlay para Samsung Smart TV

Aplicación de TV para el catálogo gratuito de [rtvcplay.co](https://rtvcplay.co): filas de inicio, películas, series, pódcast, especiales, infantil, canales en vivo y búsqueda, todo manejado con el control remoto del televisor. El contenido se carga en vivo desde el CMS público del sitio (`cms.rtvcplay.co`).

> Proyecto independiente, no oficial. Los contenidos, nombres y logos pertenecen a RTVC Sistema de Medios Públicos.

![Inicio](store/images/01-inicio.jpg)

## Capturas

| | |
|---|---|
| ![Película](store/images/02-pelicula.jpg) **Detalle de película** | ![Serie](store/images/03-serie.jpg) **Serie con temporadas** |
| ![En vivo](store/images/04-en-vivo.jpg) **Canales en vivo** | ![Buscar](store/images/05-buscar.jpg) **Búsqueda con teclado en pantalla** |
| ![Pódcast](store/images/06-podcast.jpg) **Pódcast** | ![Reproductor](store/images/07-reproductor.jpg) **Reproductor** |

## Dos versiones, una por tipo de televisor

| Carpeta | Para | Cómo funciona |
|---|---|---|
| [`tizen-app/`](tizen-app/README.md) | Televisores Tizen con modo desarrollador (p. ej. **UN43RU7100**, 2019) | App instalada (`.wgt`) con Tizen Studio; el video usa el reproductor AVPlay de Samsung |
| [`web-browser/`](web-browser/README.md) | Televisores que no pueden instalar apps (p. ej. **UN48J5200**, firmware Orsay de 2014) | El navegador web del TV abre una página servida por `node serve.js` en un PC, que además hace de proxy del contenido de RTVC |

**¿Cómo lo instalo en mi TV?** Guía paso a paso con Visual Studio Code: [`tizen-app/INSTALAR-VSCODE.md`](tizen-app/INSTALAR-VSCODE.md).

Kit para publicar en la tienda de Samsung (textos de la ficha, notas de QA, política de privacidad, ícono y capturas): [`store/`](store/LISTING.md).

Las dos carpetas son copias independientes: un cambio en una no afecta a la otra.

## Diseño
- Colores de la bandera de Colombia sobre fondo azul noche: amarillo `#fcd116` (foco, acciones principales), azul `#003893`/`#1d4fb8` (superficies, etiquetas), rojo `#ce1126` (en vivo, eliminar).
- La franja 2:1:1 de la bandera marca la tarjeta con foco, el logo y los títulos de página.
- Tipografía: Barlow (500/700/800), incluida en `css/fonts/` para que funcione sin conexión y en navegadores viejos de TV. Licencia: SIL Open Font License, ver `css/fonts/OFL.txt`.

## Notas
- Algunos contenidos tienen restricción geográfica (geobloqueo) definida por RTVC.
- Los canales en vivo *Radio Nacional* e *Informativo* piden iniciar sesión en el sitio, por eso están ocultos.
- El inicio de sesión y "Mi lista" no están implementados.
- `icon.png` es provisional (512x423).

## Licencia

El código está bajo la licencia [MIT](LICENSE). La tipografía Barlow (`css/fonts/`) usa la SIL Open Font License (`OFL.txt`). Los contenidos, nombres, logos e imágenes de RTVC (incluidas las capturas en `store/images/`) pertenecen a RTVC Sistema de Medios Públicos y no están cubiertos por esta licencia.
