# T.05 · El Alma, el Escaparate y la Fábrica Automática

**Juego:** UMBRAL · **Autor:** Isaac Joshua Proaño Zambrano · ISWD823

| Entregable | Dónde está |
|---|---|
| Landing page (GitHub Pages) | https://2026b-sof-jueg-gr1.github.io/proano-zambrano-isaac-joshua-gr1/ ([`index.html`](index.html)) |
| El juego | https://2026b-sof-jueg-gr1.github.io/proano-zambrano-isaac-joshua-gr1/mi-primer-juego/ |
| Plataforma indie | itch.io: `https://<usuario>.itch.io/umbral` (ver la Misión 4) |
| CI/CD | [`.github/workflows/publicar-itch.yml`](.github/workflows/publicar-itch.yml) |

---

## 🌟 Misión 1 · El alma del juego

### El gancho (logline)

> Un niño que no puede dormir se hunde en el bosque de su propia mente. Con la rama que su abuelo recogía del camino como única luz, tendrá que cruzar trampas, una araña y una niebla donde casi no se ve, para descubrir que a la sombra que lo persigue no se la vence huyendo: hay que dejar que lo alcance.

Versión corta: *«Un niño se hunde en el bosque de su propia mente y solo tiene una rama para volver: la que su abuelo recogía del camino.»*

### La resonancia ludonarrativa

**Qué se aprende.** UMBRAL no enseña una materia escolar: enseña **alfabetización emocional**. Ponerle forma a lo que a veces no tiene nombre (la rumiación, la ansiedad, el aislamiento, el duelo) y practicar una forma sana de atravesarlo. No hay lecciones en pantalla ni preguntas: cada peligro es un patrón de pensamiento, y la forma de superarlo es una estrategia real. Así aprender no es un castigo: es lo que pasa mientras juegas.

**Por qué la mecánica principal lo justifica.** Durante todo el juego el jugador aprende la regla de cualquier plataformero: avanzar es sobrevivir. Correr, saltar, no detenerse. En el último acto el camino se vuelve un **ciclo**: al llegar a una muralla de espinas vuelves al inicio del tramo, y una sombra con tu misma forma se acerca cada vuelta. Correr más rápido no sirve. La muralla solo cae cuando haces lo que ningún plataformero pide: **soltar los controles, quedarte quieto en la luz y dejar que la sombra te alcance.** No te hace daño; se funde contigo y queda como tu sombra en el suelo.

La mecánica no *ilustra* la lección, **obliga a practicarla con las manos**: no se puede terminar UMBRAL sin hacer el gesto de aceptar. La idea se inspira en enfoques psicológicos de aceptación: no se trata de vencer los pensamientos oscuros ni de huir de ellos, sino de aceptar que existen sin dejar que te definan.

El resto del juego refuerza la misma idea:

| Mecánica | Lo que pasa en el juego | Lo que se aprende |
|---|---|---|
| Caer no es perder | No hay vidas ni «game over»: la luz del palo te levanta en el último lugar donde lo clavaste. | Equivocarse es parte del camino. |
| La roca | Te persigue cuesta abajo; si la esquivas a tiempo, cae al foso y se vuelve el puente. | La ansiedad, atravesada, también puede ser camino. |
| La araña | Los que se quedaron quietos cuelgan en capullos; si te atrapa, sales forcejeando. | El aislamiento se rompe moviéndose, no esperando. |
| Los recuerdos | Despiertan al pasar con el palo, pero solo se cuentan enteros si te detienes a escucharlos. | Seguir adelante con lo que nos dejaron quienes ya no están. |
| La música | Nunca se apaga: suena lejana o clara según lo cerca que estás de la realidad. | Notar cuándo uno se está alejando. |
| El ciclo | Correr te devuelve al inicio; quedarte quieto en la luz rompe la muralla. | Aceptar en vez de huir. |

**Y para quien lo construye:** el proyecto fue un curso práctico de Phaser 4: física Arcade (*coyote time*, *jump buffer*, salto variable), arte procedural con Canvas 2D, audio sintetizado con Web Audio API, animación procedural, física Verlet y filtros de cámara.

---

## ⚖️ Misión 2 · Las reglas del mundo real

### Clasificación creativa

**Clasificación T: «Tierno, pero Tenso» (12+).** Apto para cualquier humano que alguna vez se quedó mirando el techo a las tres de la mañana. Contiene trampas para osos sin un solo oso, una araña con serios problemas de apego, raíces que no respetan el espacio personal y una cantidad emocionalmente peligrosa de moras. Ningún niño resulta herido: cuando cae, la luz del palo lo vuelve a levantar.

- **Descriptores:** peligro de fantasía leve · sin sangre · temas de duelo y salud mental · parpadeo suave de proyector · sin compras ni anuncios · sin datos personales.
- **Equivalencia orientativa:** PEGI 12 · ESRB T (Teen). Es una **autoclasificación** del autor; el juego no ha sido evaluado por PEGI ni por la ESRB, y la web lo dice así.

### Implicaciones legales y sociales

- **Salud mental.** El juego trata pensamientos oscuros y la pérdida de un ser querido. Nunca muestra autolesiones ni métodos, no premia el camino oscuro y termina celebrando la decisión de volver. La web lleva un aviso de contenido, y tanto la web como los créditos del juego incluyen ayuda real en Ecuador: **171, opción 6** (salud mental del Ministerio de Salud Pública) y **911** para emergencias.
- **Privacidad.** Sin cuentas, analíticas ni anuncios. El juego solo guarda en el navegador (`localStorage`) el volumen elegido. Carga Phaser desde jsDelivr y las fuentes desde Google Fonts, que pueden registrar la IP como cualquier servidor web.
- **Música con derechos.** El soundtrack («Redecorate», Twenty One Pilots, versión de Nic Stonewood) **no es Creative Commons**. Se usa sin fines de lucro, con crédito, en un proyecto académico, y se retirará si los titulares lo piden. El juego funciona sin ella (el final usa un acorde sintetizado). ⚠️ itch.io exige tener los derechos de todo lo que se sube: ver la nota de la Misión 4.
- **Inspiración vs. copia.** La estética se inspira en *LIMBO* (Playdead) y los temas en canciones de Twenty One Pilots, pero el personaje, el nivel, el arte y el sonido son originales; no se usa ningún recurso, personaje ni letra de esas obras.

### El muro de honor

| Qué | Quién | Licencia |
|---|---|---|
| Motor: **Phaser 4.2.1** | Phaser Studio Inc. y comunidad | MIT |
| Tipografía: **Cormorant Garamond** | Christian Thalmann (Catharsis Fonts) | SIL Open Font License 1.1 |
| CDN: **jsDelivr** | jsDelivr | servicio libre y gratuito |
| Soundtrack: **«Redecorate»** (*Stems Shutter*) | Twenty One Pilots · versión de Nic Stonewood | © sus autores, uso académico sin fines de lucro |
| Arte y efectos de sonido | Isaac Proaño (100 % generado por código) | original |
| Inspiración estética y temática | *LIMBO* (Playdead) · Twenty One Pilots | solo referencia |

---

## 🎨 Misión 3 · El escaparate digital

[`index.html`](index.html), en la raíz del repositorio, es el «menú de inicio» antes del juego, con la misma vibra que UMBRAL:

- **El fondo es el juego.** La página carga el mismo `mi-primer-juego/art.js` y dibuja en vivo el cielo, las cuatro capas de bosque, la niebla, los rayos de luz, el polvo, el grano de película, la viñeta y el palo del abuelo clavado en el suelo, con el mismo parallax. Cero archivos de imagen, igual que el juego.
- **La página recorre el arco del juego.** Arriba, el bosque claro; al bajar todo se oscurece como la niebla y solo se ve lo que alumbra la luz (el cursor, o el palo si no mueves el ratón); al final llega la pantalla blanca del despertar, con el epitafio, *Stay Alive* y `|-/`.
- **Textos de humo**: cada bloque se condensa al entrar en pantalla, como los recuerdos del juego.
- **Contenido:** logline, resonancia ludonarrativa, características (dioramas dibujados con el arte del juego), controles, clasificación, aviso con línea de ayuda, privacidad, derechos, muro de honor, hogar indie y la tubería de CI/CD.
- **El botón JUGAR** respira y parpadea como la luz del palo; al pasar el ratón «entras en la luz», y al pulsarlo la pantalla se funde a negro antes de cargar `mi-primer-juego/`.
- Accesible y adaptable: HTML semántico, enlace para saltar al contenido, funciona en móvil sin desbordes, respeta `prefers-reduced-motion` y se lee sin JavaScript.

**Despliegue:** GitHub Pages ya está activo desde la rama `main` (carpeta raíz), así que basta con hacer push para que la landing quede publicada en ~1 minuto.

---

## 🚀 Misión 4 · Su hogar indie: itch.io

| | itch.io | Game Jolt | Newgrounds |
|---|---|---|---|
| Fuerte en | juegos indie y HTML5, *game jams* | comunidades y *fandoms* | el portal clásico de juegos web y animación |
| Juego en el navegador | sí | sí | sí |
| Publicación automática | **Butler** (CLI oficial) + acciones de GitHub listas | CLI comunitaria | manual |
| Monetización | pagar lo que quieras, donaciones | sí | limitada |

**Elegimos itch.io** porque UMBRAL es un juego HTML5 corto y personal, y itch.io lo muestra directamente en el navegador; su CLI oficial (Butler) permite la Misión Legendaria sin trucos.

### Pasos (los hace el autor: crear la cuenta es personal)

1. **Crear la cuenta** en https://itch.io/register con el nombre del estudio (ese nombre será `<usuario>.itch.io`).
2. **Crear el proyecto:** *Dashboard → Create new project*.
   - Title: `UMBRAL` · Project URL: `umbral`
   - Short description: *Un niño se hunde en el bosque de su propia mente. Su única luz: la rama que su abuelo recogía del camino.*
   - Classification: *Games* · Kind of project: **HTML**
   - Pricing: *No payments* (o *$0 or donate*)
   - Uploads: se puede dejar vacío; lo sube Butler.
   - Genre: *Platformer* · Tags: `atmospheric`, `black-and-white`, `story-rich`, `emotional`, `short`, `singleplayer`, `2d`, `phaser`
   - Responder con honestidad la pregunta de itch.io sobre contenido generado con IA.
   - Guardar como **Draft**.
3. **API key:** *Settings → API keys → Generate new API key*.
4. **GitHub** (*Settings → Secrets and variables → Actions*). Si no aparece *Settings*, pedir permisos de administrador al docente, porque el repositorio está en la organización del curso.
   - *Secrets* → `BUTLER_API_KEY` = la API key.
   - *Variables* → `ITCH_USER` = el usuario de itch.io; `ITCH_GAME` = `umbral`.
5. **Primer despliegue:** *Actions → Publicar en itch.io → Run workflow* (o cualquier push a `main`).
6. **Volver a la página del proyecto en itch.io → Edit game**:
   - En la subida `html5`, marcar **This file will be played in the browser**.
   - Embed options: *viewport* **1280 × 720**, activar *Fullscreen button* y *Mobile friendly* (orientación horizontal).
   - Cuando todo esté bien: *Visibility → Public*.
7. Pegar la URL en `ITCH_URL`, al inicio del script de [`index.html`](index.html), para activar el botón de itch.io en la landing.

> ⚠️ **Sobre la música:** a diferencia de un repositorio de clase, itch.io es una tienda pública y sus términos piden tener los derechos de todo lo que se publica. Para la entrega del curso puede quedarse como está, con crédito y sin fines de lucro, pero lo más seguro es publicar en itch.io sin el MP3: basta con descomentar la línea `rm build/umbral/musica/umbral.mp3` del workflow. El juego funciona igual y suena el acorde sintetizado del final.

---

## 🤖 Misión Legendaria · La fábrica automática (CI/CD)

Archivo: [`.github/workflows/publicar-itch.yml`](.github/workflows/publicar-itch.yml).

```
git push → main
   │
   ├─ GitHub Actions · verificar  → node --check a cada .js + revisa que existan los archivos que carga el juego
   │        └─ si pasa → publicar → Butler sube mi-primer-juego/ a itch.io (canal html5, versión 1.0.<n>)
   │
   └─ GitHub Pages → publica la landing (index.html) y el juego
```

- Usa la acción del marketplace **`yeslayla/butler-publish-itchio-action@v1.2.0`**, la misma `josephbmanley/butler-publish-itchio-action` que sugiere el taller (el repositorio cambió de dueño y GitHub redirige el nombre antiguo).
- La API key nunca aparece en el código: vive en *Secrets* (`BUTLER_API_KEY`).
- En los *pull requests* solo se verifica, no se publica.
- Si todavía faltan el secret o las variables, el paso de publicar se salta con un aviso en lugar de fallar.
- Cada publicación lleva un número de versión (`1.0.<número de ejecución>`) que itch.io muestra en la página.
- Botón manual *Run workflow* (`workflow_dispatch`) para republicar sin hacer cambios.

---

## 📣 El gran final: mensaje para el canal de Teams

> **UMBRAL** 🌲 · Isaac Proaño
> *Un niño se hunde en el bosque de su propia mente y solo tiene una rama para volver: la que su abuelo recogía del camino.*
>
> 🖤 Landing page: https://2026b-sof-jueg-gr1.github.io/proano-zambrano-isaac-joshua-gr1/
> 🎮 itch.io: https://&lt;usuario&gt;.itch.io/umbral
> 🤖 CI/CD: cada push a `main` se verifica y se publica solo en itch.io con Butler + GitHub Actions. El YAML, para quien quiera copiarlo: https://github.com/2026B-sof-jueg-gr1/proano-zambrano-isaac-joshua-gr1/blob/main/.github/workflows/publicar-itch.yml
