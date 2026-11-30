# RTVCPlay — app Tizen (UN43RU7100 y otros TV Tizen 3.0+)

App instalada en el televisor Samsung. El video se reproduce con el reproductor nativo **AVPlay** de Samsung (`webapis.avplay`) y pasa automáticamente a `<video>` si AVPlay no puede abrir un stream.

![Reproductor](../store/images/07-reproductor.jpg)

## Funciones
- **Inicio / secciones**: las filas del sitio, con un panel de vista previa arriba que sigue al foco.
- **Series / Especiales**: una fila por categoría y una tarjeta "Ver todo".
- **Detalle**: Ver ahora / Ver capítulo 1, Tráiler, temporadas, episodios de pódcast y títulos relacionados.
- **En vivo**: Señal Colombia, Canal Institucional y Radiónica, con el programa que está al aire.
- **Buscar**: teclado en pantalla.
- **Reproductor**: OK = pausa. ◀/▶ o ⏪/⏩ = retroceder/adelantar: la barra se mueve de inmediato, las pulsaciones se suman y mantener la tecla acelera el salto (10 s → 30 s → 60 s). Volver/Stop = salir.
- Control remoto: flechas, OK, Volver (dos veces en el menú cierra la app), teclas multimedia y puntero del Smart Remote.

## Archivos
```
config.xml               manifiesto Tizen (tv-samsung, required_version 3.0, app id RtvcPlayTV.rtvcplay)
tizen_web_project.yaml   proyecto de Tizen Studio: archivos que van en el paquete
index.html  css/  js/    la app (api, nav, player, views, main)
build.sh                 empaqueta (e instala) el .wgt desde la línea de comandos
```

## Instalar con Visual Studio Code (recomendado)
Guía paso a paso con la extensión **Tizen TV** de Samsung: [INSTALAR-VSCODE.md](INSTALAR-VSCODE.md).

## Instalar con Tizen Studio
1. En el TV: **APPS** → escribe `12345` → activa **Developer mode** con la IP de tu PC → reinicia el TV.
2. En Tizen Studio, importa **esta carpeta** (`tizen-app/`) como proyecto: *File → Import → Tizen → Tizen Project*.
3. **Certificate Manager**: un perfil Samsung → TV que incluya el ID del dispositivo del TV.
4. **Device Manager**: conéctate a la IP del TV.
5. Clic derecho en el proyecto → *Run As → Tizen Web Application*.

Para ver los errores del TV: *Debug As → Tizen Web Application* → pestaña **Console**.

## Línea de comandos (alternativa)
```bash
TIZEN_PROFILE=rtvcplay ./build.sh install <IP_DEL_TV>
```
`TIZEN_PROFILE` es el nombre de tu perfil de certificados en Tizen Studio. El paquete queda en `../dist/`.

## Vista previa en un PC
```bash
python3 -m http.server 8000   # http://localhost:8000 a 1920x1080; flechas, Enter, Esc
```
