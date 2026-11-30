# RTVC App — Samsung Smart TV store submission kit

Everything needed to register the app in **Samsung Apps TV Seller Office** (https://seller.samsungapps.com/tv). Field names below follow the Seller Office form as far as known; if a field is named differently or has a different character limit, use the closest one. Anything in `[BRACKETS]` must be filled in by you.

---

## 0. Before you start (blocking)

| # | Requirement | Status |
|---|---|---|
| 1 | **Written authorization from RTVC Sistema de Medios Públicos** to distribute its content, streams, name and logos in a Samsung TV app, or RTVC itself as the seller. Samsung asks for proof of content rights during review; without it the app is rejected. | ☐ Pending |
| 2 | Seller Office account approved as a **TV partner** (company details, tax info, bank info). New sellers must request partnership first. | ☐ |
| 3 | **Privacy policy published** at a public URL (`store/privacy-policy.html` is ready; host it, e.g. on GitHub Pages, and fill in its placeholders). | ☐ |
| 4 | **Support email** that someone reads. | ☐ |
| 5 | **Tested on a real TV** (at least the UN43RU7100): browse, play a movie, a series episode, a live channel and a pódcast; Return, Exit and Home buttons. So far the app has only been tested in a PC browser. | ☐ |
| 6 | Release package signed with your **Samsung certificate** (section 6). | ☐ |
| 7 | **RTVC whitelists Samsung's QA IP addresses** (listed in item 3 of Samsung's self-checklist) on `cms.rtvcplay.co` and `streaming.rtvc.gov.co`. Some titles are geo-blocked outside Colombia; testers in Korea, India, the US, etc. must be able to play them. | ☐ |
| 8 | **Samsung App Description document**: download the template from Seller Office and fill it from sections 2, 7 and 9 of this file (checklist items 1, 18, 151). | ☐ |

---

## 1. App identity

| Field | Value |
|---|---|
| App name | **RTVC App** |
| Application ID (config.xml) | `RtvcPlayTV.rtvcplay` |
| Package ID | `RtvcPlayTV` |
| Version | `1.0.0` |
| Minimum platform | Tizen 3.0 (Samsung TVs from 2017 onward) |
| Screen | 1920×1080 |
| Price | Free |
| In-app purchases / ads | None / none |
| Account or login required | No |
| Languages | Spanish (default) and English: the interface follows the TV's menu language. Catalog titles and synopses are in Spanish. |
| Category | **Video** (if the form asks for a second one: *Entertainment*) |
| Seller name shown in store | `[NOMBRE DEL VENDEDOR]` (must match the rights holder or its authorized partner) |
| Support email | `[CORREO DE SOPORTE]` |
| Privacy policy URL | `[URL DE LA POLÍTICA DE PRIVACIDAD]` |

---

## 2. Store texts

### Español (idioma principal)

**Nombre:** RTVC App

**Descripción corta** (≤ 80 caracteres):
> Cine, series, pódcast y canales públicos de Colombia en vivo, gratis.

**Descripción:**
> Mira en tu televisor Samsung el catálogo gratuito de RTVC: cine colombiano, series de ficción y documentales, contenidos para niños, pódcast y la señal en vivo de los canales públicos.
>
> • Cine hecho en Colombia: largometrajes y cortometrajes de ficción y documental.
> • Series completas, organizadas por temporadas y capítulos.
> • En vivo: Señal Colombia, Canal Institucional y Radiónica, con el programa que está al aire.
> • Pódcast, radionovelas y radioteatros para escuchar desde el televisor.
> • Seguir viendo: continúa cada película o capítulo donde lo dejaste.
> • Búsqueda con teclado en pantalla.
>
> Todo se maneja con el control remoto y no necesitas registrarte. Algunos contenidos pueden no estar disponibles fuera de Colombia.

**Palabras clave:**
> RTVC, Señal Colombia, Canal Institucional, Radiónica, cine colombiano, series colombianas, televisión pública, pódcast, radionovelas, documentales, Colombia, en vivo

**Novedades de esta versión (1.0.0):**
> Primera versión: catálogo de cine, series, pódcast e infantil; canales en vivo; búsqueda; continuar viendo.

### English (secondary)

**Name:** RTVC App

**Short description:**
> Colombian public TV: films, series, podcasts and live channels, free.

**Description:**
> Watch RTVC's free catalog on your Samsung TV: Colombian films, drama and documentary series, kids' content, podcasts and the live feed of Colombia's public channels.
>
> • Colombian cinema: fiction and documentary features and shorts.
> • Complete series, organized by season and episode.
> • Live: Señal Colombia, Canal Institucional and Radiónica, with what's on air now.
> • Podcasts, radio soaps and radio plays you can listen to on your TV.
> • Continue watching: pick up every film or episode where you left off.
> • Search with an on-screen keyboard.
>
> Everything works with the remote and no sign-up is needed. Some content may not be available outside Colombia.

**Keywords:**
> RTVC, Señal Colombia, Canal Institucional, Radiónica, Colombian films, Colombian series, public television, podcasts, documentaries, Colombia, live TV

**Release notes (1.0.0):**
> First release: films, series, podcasts and kids' catalog; live channels; search; continue watching.

---

## 3. Age rating

The catalog includes titles that RTVC rates **+14, +16 and Adulto**, and the app has no parental control. Answer the age-rating questionnaire for the **most restrictive content the app can show**, which will most likely result in **18+** (or the store's highest rating).

If a lower rating is required for visibility, the app would first need a parental-control option that hides "Adulto" and "+16" titles; that is not implemented.

---

## 4. Countries and distribution

| Field | Value |
|---|---|
| Countries | **Colombia** (required). Add others (e.g. United States, Spain, Latin America) **only if RTVC's authorization covers them**; RTVC geoblocks some titles outside Colombia. |
| Supported TV models | Tizen 3.0 and later (2017+). Tested target: UN43RU7100 (2019). |
| Not supported | Samsung TVs with Orsay firmware (2014 platform, e.g. UN48J5200). They can't install store apps; the `web-browser/` version covers them. |

---

## 5. Images

All in `store/images/`.

| Asset | File | Size | Notes |
|---|---|---|---|
| App icon | `icon-512x423.png` | 512×423 PNG | Same as `tizen-app/icon.png`; artwork inside the central 423×423 |
| Large icon (2016 models) | `icon-1920x1080.png` | 1920×1080 PNG | Upload if Seller Office asks for it |
| Screenshot 1 — Inicio | `01-inicio.jpg` | 1920×1080 | Home with featured row |
| Screenshot 2 — Película | `02-pelicula.jpg` | 1920×1080 | Movie detail with Ver ahora / Tráiler |
| Screenshot 3 — Serie | `03-serie.jpg` | 1920×1080 | Series with episode list |
| Screenshot 4 — En vivo | `04-en-vivo.jpg` | 1920×1080 | Live channels |
| Screenshot 5 — Buscar | `05-buscar.jpg` | 1920×1080 | Search keyboard and results |
| Screenshot 6 — Pódcast | `06-podcast.jpg` | 1920×1080 | Radionovela detail |
| Screenshot 7 — Reproductor | `07-reproductor.jpg` | 1920×1080 | Player with on-screen controls, elapsed / remaining / total time |

**Artwork rights:** the screenshots contain RTVC posters, stills and channel logos, so they are covered by the same authorization as the content (section 0, item 1). The icon uses the "RTVC" name; if RTVC provides an official logo, replace the icon with it.

If the form asks for more sizes (for example a larger icon or a background image), generate them from the same icon and screenshots.

---

## 6. Build the package to upload

1. In Tizen Studio, **Certificate Manager**: create or choose a **Samsung** certificate profile. For store distribution, pick the distributor certificate with **Public** privilege (Samsung re-signs the app when publishing; follow what the Certificate Manager offers for "distribution to Samsung Apps").
2. Import `tizen-app/` as the project, set the build configuration to **Release**, then **Project → Build Signed Package**.
3. The `.wgt` file appears in the project's `Release/` folder. That file is what you upload in Seller Office.
4. Before uploading, install that same `.wgt` on the RU7100 and repeat the test in section 0, item 5.

Declared privileges (the form may ask why):

| Privilege | Why |
|---|---|
| `http://tizen.org/privilege/internet` | Load the catalog and stream video/audio from RTVC servers |
| `http://tizen.org/privilege/tv.inputdevice` | Use the remote's media keys (play, pause, stop, rewind, fast-forward) |
| `http://developer.samsung.com/privilege/network.public` | Network access for streaming on Samsung TVs |

---

## 7. Notes for Samsung QA (paste into the "test information" field)

> No account or login is needed. All content is free.
>
> How to test:
> 1. The home screen loads the catalog. Use the arrows to move and OK to open a title.
> 2. Open a film (e.g. "Soy Cris de Tierra Bomba") and choose "Ver ahora". During playback: OK = pause/play, ◀/▶ = rewind/forward (hold to go faster), Return = exit the player.
> 3. Exit a film midway and open it again: the app offers "Continuar desde…" or "Desde el inicio". The home screen shows it in "Seguir viendo".
> 4. Left arrow opens the menu: Inicio, Buscar, Películas, Series, Pódcast, Especiales, En vivo, Infantil.
> 5. "En vivo" plays the live channels (Señal Colombia, Canal Institucional, Radiónica).
> 6. Return goes back one screen; on the main screen of a section it opens the side menu; in the menu it asks "¿Salir de RTVC App?" and Salir returns to Smart Hub.
> 7. Player: left/right on the progress bar = rewind/forward; Down moves to the on-screen buttons (rewind, play/pause, forward); STOP stops and rewinds, PLAY starts again. Elapsed, remaining and total time are shown.
> 8. Going to the background (Smart Hub key) pauses playback and saves the position; coming back continues in the same state.
> 9. Without network, a popup explains how to reconnect; Return in that popup exits the app.
> 10. The interface is in English when the TV menu language is English, Spanish otherwise.
> 11. No captions, no login, no payments, no ads.
>
> Content is provided by RTVC Sistema de Medios Públicos (Colombia). Some titles are geo-restricted to Colombia; if a title fails to play from outside Colombia, please test with Señal Colombia live or a pódcast episode.

---

## 8. Samsung self-checklist

Samsung's own checklist (the *Self Checklist* spreadsheet, version 3.048, downloaded from Seller Office; it is Samsung's file, so it is not in this repository). Summary of the result recorded for every item:

| Result | Items | Meaning |
|---|---|---|
| Pass | 15 | Met by the package or design itself |
| Ready – verify on TV | 98 | Implemented and tested in a PC browser; confirm on a Samsung TV |
| Verify on TV | 37 | Depends on the TV (system volume, IME, hardware); nothing to change in the app |
| Action needed | 4 | Outside the code: App Description document (1, 18, 151) and IP whitelist (3) |
| Partial | 2 | Recommended sizes: click targets (UX150025) and minimum font size (UX150026) |
| N/A | 62 | Login, payments, games, captions, slideshows, ads, window mode |

## 9. Pre-submission summary (common Samsung QA rejection points)

| Check | Status |
|---|---|
| App launches to content without login | ✅ Done |
| Return key goes back one level; on a section it opens the menu; in the menu, exit confirmation then Smart Hub | ✅ Done — verify on TV |
| Playback pauses when the app goes to the background (Home button, multitasking) | ✅ Done in this version — verify on TV |
| Loading indicator while content loads | ✅ Done |
| Network popup when disconnected, works again on reconnect | ✅ Done — verify by unplugging the network on the TV |
| Screensaver off during playback | ✅ Done — verify on TV |
| On-screen playback controls reachable with arrows + OK | ✅ Done |
| STOP stops, PLAY plays again | ✅ Done |
| Long text scrolls with a scroll bar ("Leer más") | ✅ Done |
| UI language follows the TV (Spanish / English) | ✅ Done |
| Icon 512×423 with artwork inside 423×423; 1920×1080 icon | ✅ Done (`store/images/`) |
| Package file names without special characters | ✅ Done |
| Media keys (play, pause, stop, rewind, fast-forward) work in the player | ✅ Done — verify on TV |
| No debug output, test data or placeholder text in the UI | ☐ Check on TV |
| Video plays with sound and picture on the TV (AVPlay) | ☐ Not yet verified on a TV |
| Resume ("Continuar desde…") lands on the right minute on the TV | ☐ Not yet verified on a TV |
| Icon and screenshots match the submitted version | ✅ Taken from this build |
| Privacy policy URL reachable | ☐ Host it |
| Content rights document from RTVC attached | ☐ Pending |

### Known limitations in 1.0.0 (not blockers, but good to know)
- If the app is opened without network, the category menu (Películas, Series…) appears only after restarting the app once the network is back.
- *Radio Nacional* and *Informativo* live channels require a login on RTVC's site, so the app hides them.
- A few pódcast collection cards on the "Pódcast" page have no title in RTVC's catalog, so their preview area is empty.
- No parental control (see section 3).
