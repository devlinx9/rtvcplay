# Instalar RTVCPlay en un Samsung TV con Visual Studio Code

Guía paso a paso para instalar la app de [`tizen-app/`](README.md) en un televisor Samsung con Tizen (p. ej. **UN43RU7100**) usando la extensión oficial **Tizen TV** de Samsung para VS Code, sin abrir Tizen Studio.

> Los nombres de botones y menús están tal como aparecen en la [documentación de Samsung](https://developer.samsung.com/smarttv/develop/tools/additional-tools/vscode-extension-new.html) (en inglés). La extensión cambia seguido: si algo no coincide, revisa esa página.

## Qué necesitas

- Un PC con **Visual Studio Code** (Windows, macOS o Linux).
- El televisor y el PC conectados a la **misma red**.
- El televisor con el **firmware al día** (*Configuración → Soporte → Actualización de software*).
- Una cuenta en el [**Samsung Developers Portal**](https://developer.samsung.com) (gratis). Se usa para firmar la app.
- Este repositorio clonado o descargado.

## 1. Instalar las extensiones en VS Code

1. Abre VS Code y ve a **Extensiones** (`Ctrl+Shift+X`).
2. Busca **Tizen TV** e instala la del publicador **samsungtvsdk** (id `samsungtvsdk.tv-vscode-tizen`). Revisa el publicador: hay extensiones viejas con nombre parecido.
3. Si no la tienes, VS Code instala también la extensión base **Tizen** (`tizen.vscode-tizen-csharp`), que es obligatoria.
4. Al terminar aparece el ícono de Tizen en la barra de actividades (izquierda).

Desde la terminal, si prefieres:
```bash
code --install-extension samsungtvsdk.tv-vscode-tizen
```

## 2. Instalar los paquetes de TV

1. Abre la barra de actividades de Tizen (el ícono de Tizen) y haz clic en **Packages**.
2. Haz clic en **Advanced** e instala la **última extensión de TV** (en la documentación de Samsung aparece como *TV extension 9.0*).
3. Espera a que termine la instalación. Puede tardar varios minutos.

## 3. Activar el modo desarrollador en el televisor

1. En el TV abre **Smart Hub** y entra al panel **Apps**.
2. Baja hasta **App Settings** (*Configuración de apps*).
3. Con el control (o el teclado en pantalla) escribe **`12345`**. Aparece la ventana de modo desarrollador.
4. Pon **Developer mode** en **On**.
5. Escribe la **IP de tu PC** y pulsa **OK**.
   - Linux/macOS: `ip addr` o `ifconfig`; Windows: `ipconfig`.
6. **Reinicia el TV** (apágalo y desconéctalo unos segundos si hace falta).
7. Al volver a **Apps** debe verse **Develop Mode** en la parte de arriba.

Anota también la **IP del televisor**: *Configuración → General → Red → Estado de la red → Configuración IP*.

## 4. Conectar VS Code con el televisor

1. En la barra de Tizen, en el árbol **ACTIONS**, elige **Connect Device**. Se abre la ventana **Remote Devices**.
2. Haz clic en **+ Create Custom Connection**.
3. Escribe un nombre (p. ej. `Sala`), la **IP del TV** y el puerto **26101** (el que usa el modo desarrollador), y pulsa **Add**.
4. Selecciona el televisor en la lista y pulsa **Connect**.

La conexión debe hacerse **antes** de crear el certificado: así VS Code conoce el **DUID** (ID del dispositivo) del TV, que el certificado necesita.

## 5. Crear el certificado de Samsung

Un televisor Samsung solo instala apps firmadas con un certificado que incluya su DUID.

1. En la barra de Tizen, en **ACTIONS**, elige **Create Certificate**.
2. En **Profile Name** escribe `rtvcplay` (o el nombre que quieras).
3. Haz clic en **Create Samsung Certificate**. Si VS Code pide instalar la extensión de certificados de Samsung, acéptalo (o instálala desde **Packages**).
4. En **Author Details** completa tus datos (nombre y contraseña del certificado de autor). Guarda esa contraseña.
5. En **Distributor Details** elige:
   - **Privilege Level**: **Public** (la app solo usa privilegios públicos: internet y control remoto).
   - **Version**: la más reciente que ofrezca.
6. Marca la casilla con el **DUID de tu televisor**. Si no aparece, vuelve al paso 4 y conecta el TV.
7. Haz clic en **Create** e inicia sesión con tu cuenta del **Samsung Developers Portal** cuando lo pida.
8. Debe aparecer un mensaje de inicio de sesión correcto y el certificado en **Certificate Profile List**. Ese perfil queda **activo** y es el que se usa para firmar la app.

## 6. Abrir el proyecto

1. En VS Code: **File → Open Folder…** y abre la carpeta **`tizen-app/`** de este repositorio (no la raíz del repo).
   La extensión reconoce el proyecto por `config.xml` y `tizen_web_project.yaml`.
2. No cambies el **app id** de `config.xml` (`RtvcPlayTV.rtvcplay`) salvo que sepas lo que haces: si lo cambias, el TV lo trata como otra app.

## 7. Instalar y abrir la app en el televisor

1. Comprueba que el TV sigue conectado (paso 4) y que el certificado activo es el del paso 5.
2. En la barra de Tizen, en **ACTIONS**, elige **Run Project**. La extensión empaqueta la app, la firma con el certificado activo, la instala en el TV y la abre.
3. La app queda instalada en **Apps** del televisor como **RTVC App**; puedes abrirla después sin el PC.

Para ver errores mientras la usas, elige **Debug Project** en lugar de **Run Project**: abre las herramientas de depuración conectadas a la app en el TV.

La extensión crea la carpeta `.tizen-rds/` dentro de `tizen-app/` con su estado de compilación. Está en `.gitignore`: no la subas al repositorio.

## Problemas frecuentes

| Mensaje / síntoma | Qué hacer |
|---|---|
| El TV no aparece o **Connect** falla | PC y TV en la misma red; la IP del PC en el modo desarrollador debe ser la actual (si cambió, repite el paso 3). Algunas redes de invitados o con aislamiento de clientes bloquean la conexión. |
| **1010 : App install fail** | Casi siempre es el certificado: crea el certificado con el DUID de **este** TV (paso 5) y verifica que es el perfil activo. |
| **1009 : App uninstall fail** | Desinstala la app desde el panel **Apps** del TV y vuelve a intentarlo. |
| **1013 : App run fail** | Inténtalo de nuevo o reinicia el televisor. |
| **You are not an authorized user!** o *Null Pointer* | Actualiza el firmware del TV y la extensión / paquetes de TV a la última versión. |
| El modo desarrollador se desactivó | Pasa a veces tras actualizar el firmware: repite el paso 3. |
| Algunos títulos no reproducen | Es el geobloqueo de RTVC (contenido solo para Colombia), no un error de instalación. |

No es posible instalar por USB: la instalación siempre se hace por red desde el PC.

## Alternativas

- **Tizen Studio** (IDE de Samsung): ver [README.md](README.md#instalar-con-tizen-studio).
- **Línea de comandos** con `build.sh`: ver [README.md](README.md#línea-de-comandos-alternativa).
- **Televisores sin Tizen o sin modo desarrollador** (p. ej. modelos 2014): usa la versión [`web-browser/`](../web-browser/README.md).

Fuentes: documentación de Samsung — [extensión Tizen TV para VS Code](https://developer.samsung.com/smarttv/develop/tools/additional-tools/vscode-extension-new.html), [crear certificados](https://developer.samsung.com/smarttv/develop/tools/additional-tools/vscode/creating-certificates.html), [conectar al TV](https://developer.samsung.com/smarttv/develop/tools/additional-tools/vscode/connecting-to-tv-device.html), [modo desarrollador](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html).
