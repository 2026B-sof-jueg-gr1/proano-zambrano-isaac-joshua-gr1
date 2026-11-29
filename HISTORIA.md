# UMBRAL — Documento de historia

> Un niño se encierra en su habitación y se hunde en sus pensamientos.
> El bosque es su mente. La rama de su abuelo es el camino de vuelta.

Inspiración temática: *Redecorate*, *Guns for Hands* y *City Walls* (Twenty One Pilots). El juego toma el **tema** (los pensamientos oscuros como un lugar del que hay que salir, y la decisión de volver), pero **no usa letras** de las canciones.

---

## 0. El tono

UMBRAL cuenta la historia de un niño y de las caminatas por el bosque con su abuelo, que siempre recogía una rama del camino para apoyarse. **Esa rama es lo único que brilla en el juego.**

La historia **nunca se dice de forma explícita**. No hay nombres, fechas ni lugares concretos, y el objeto que brilla nunca se nombra: solo imágenes y silencios (unos domingos en el bosque, una risa después de una caída, un árbol de moras, unos días que se llenan, un lugar vacío en el camino, lo que volvió sin él). Los recuerdos no son relatos sino **percepciones borrosas** de lo que alguna vez fue («no recuerdo bien cómo», «o eso me gusta creer»). Quien juega va armando lo que pasó y puede poner ahí a su propia persona.

El hilo de *Redecorate* atraviesa todo: el niño empieza preguntándose si debería redecorar su habitación y sospechando que lo que necesita un cambio es él; a mitad del camino, envuelto por la araña, se da cuenta de que se quedó tan quieto como todo en su habitación; y al final, al abrirlas, descubre que no hacía falta mover nada: un poco de luz también cambia una habitación.

---

## 1. Símbolos

| En el juego | Qué significa |
|---|---|
| **La habitación** | La realidad, de noche. Lo único con algo de calidez en un mundo gris. Aquí suena la música. |
| **La rama brillante** | La rama del abuelo. No es un bastón comprado: es una rama del camino. Lo devuelve a la realidad. |
| **El bosque** | La mente del niño, y también el bosque de los domingos. |
| **Las zarzas con moras** | Los recuerdos de esas caminatas. La más grande es el árbol de moras de aquella tarde. |
| **Trampas para osos** | Pensamientos que aparecen de golpe y te atrapan cuando no miras. |
| **Fosos con estacas** | Caer más hondo. |
| **Péndulos / mazas** | Pensamientos que van y vuelven, siempre con el mismo ritmo. |
| **La roca** | La huida de aquella tarde, y la ansiedad que te persigue. Cuando la esquivas, se vuelve puente. |
| **La araña y los capullos** | Aislarse. Los que se quedaron envueltos en lo que piensan. |
| **La niebla** | Los recuerdos más difíciles: la ausencia y la despedida que no hubo. Solo se ve lo que alumbra la rama. |
| **Las raíces** | Lo que te agarra por debajo cuando avanzas sin mirar. |
| **El ciclo y la muralla** | La culpa: darle vueltas a lo mismo («si hubiera vuelto antes…»). La muralla la levanta uno mismo. |
| **La sombra** | Esa culpa. No desaparece: cuando la dejas alcanzarte, se vuelve tu sombra. Te acompaña, pero no eres tú. |
| **La luz del final** | Despertar. Volver a la habitación, y a la gente que todavía está. |

---

## 2. Cómo se cuenta

- **Los recuerdos tienen páginas.** La primera aparece sola al pasar cerca con la rama (disparador por lugar). Las siguientes llegan con **E** / **Enter** / un toque en la mitad de arriba de la pantalla, o **solas si el niño se queda quieto** junto al recuerdo: detenerse es recordar.
- **Nadie se pierde un texto por ir rápido.** Cuando un recuerdo despierta, se queda en pantalla el tiempo de leerlo (`READ_BASE` + `READ_PER_CHAR` por letra) y, si el jugador sigue caminando, se desliza hasta el borde de la pantalla en vez de quedarse atrás.
- **Se puede leer al propio ritmo.** Cada línea llega como humo que se condensa (`SMOKE_REVEAL`); la primera pulsación la completa al instante y la siguiente pasa de página. En la habitación funciona igual con cualquier tecla.
- **Un recuerdo a la vez, y cada uno espera su turno.** Ningún texto interrumpe a otro: si un recuerdo despierta (o nace un pensamiento) mientras se lee otro, queda en una cola y aparece cuando el anterior terminó, después de un respiro (`READ_GAP`, 1,3 s). Si el jugador ya pasó de largo, se desliza hasta el borde de la pantalla como siempre; no se pierde ninguno. Tampoco empieza ningún texto mientras atacan las patas de la araña, dentro del ciclo (que tiene sus propias palabras) ni junto a un objeto que invita a *recordar*: esperan a que el camino se calme. Al volver a uno ya leído, se ve su última página, tenue, como un eco. Las zarzas con algo por contar siguen brillando un poco.
- **Recuerdos vividos.** Algunos objetos del bosque brillan muy poco; junto a ellos aparece *E · recordar* (en el celular, el botón **«…»**). Al interactuar, el bosque se funde en blanco y se abre una escena corta del pasado (escena `Recuerdo`, datos en `VIGNETTES`): más luz que el presente, el niño más pequeño y el abuelo como una silueta alta con lo suyo en la mano, sin palabras. El jugador mueve al niño; no hay peligros y se puede salir con **Esc**. Si se pasa de largo sin vivirlo, ese recuerdo se cuenta con palabras.
- **En el celular** aparece un botón **«…»** encima del salto cuando hay algo que recordar o una página más.
- **Pensamientos que nacen de lo que hace el jugador** (`THOUGHTS`, una sola vez cada uno, y en la misma cola que los recuerdos): al volver de un recuerdo vivido, al escapar del capullo de la araña y al levantarse después de caer. Los de las caídas cambian con las veces que cae (con la rama en la mano; reintentar con **R** no cuenta):
  - 1.ª caída: *Me levanto y sigo… / él siempre iba unos pasos más adelante.*
  - 4.ª: *Otra vez en el suelo… / no pasa nada, ya sé levantarme.*
  - 8.ª: *Él nunca tenía prisa… / yo tampoco debería tenerla.*
  - 15.ª: *Caer tantas veces… / también es seguir avanzando.*
- **El recuento:** los créditos dicen cuántos recuerdos volviste a vivir completos.
- **Sonido:** cada recuerdo despierta con un acorde que se abre despacio (`SFX.memory`; en los oscuros, un acorde menor con un crujido) y cada página llega con un soplo de viento (`SFX.memoryPage`).

Todos los textos están al principio de `game.js`: `LEVEL.memories`, `MONOLOGUE`, `MONO_SINK`, `THOUGHTS`, `LOOP_TEXTS`, `LOOP_BREAK`, `LEVEL.epitaph` y `EPILOGUE`.

---

## 3. Estructura

### Acto 0 · La habitación
De noche. El niño está sentado en la cama; suena el soundtrack y un reloj marca los segundos. En la esquina, la rama brilla muy débil. Sobre la cama, una foto: el abuelo con su rama y el niño con la suya, de la mano.

Inspirado en *Redecorate*: querer cambiar la habitación cuando lo que pide un cambio es uno mismo. La pregunta se responde en el epílogo, al abrir las cortinas:
> *Otra noche más mirando el mismo techo…*
> *Todo sigue en su sitio… / todo, menos yo.*
> *¿Debería redecorar mi habitación?*
> *Mover la cama, / pintar las paredes de otro color…*
> *…aunque quizá lo que necesita un cambio / no es la habitación.*

Se tumba: *Hace tanto que no salgo a caminar…* La luz de la rama falla y se apaga. Las paredes se estiran como troncos y despierta en el bosque.

### Acto I · El bosque: los domingos
La rama lo estaba esperando, clavada en el suelo. Desde que la recoge, camina apoyado en ella y los recuerdos despiertan:

| Lugar | Páginas |
|---|---|
| Al recogerlo (x 650) | Lo reconocería en cualquier parte… |
| **El tronco (recuerdo vivido)**, x 1320 | Invitación: *Siempre empezábamos por aquí…* Él camina delante con las manos vacías: *Nunca salía con nada en las manos.* Se agacha al otro lado de un tronco caído y recoge una rama; la prueba en el suelo. *El bosque siempre le prestaba uno.* Se vuelve y espera: el jugador busca el suyo entre las ramitas (*E · buscar el tuyo*). *Yo buscaba el mío, más pequeño…* Echan a andar juntos; los pasos y los golpecitos suenan a la vez: *…para que nuestros pasos sonaran igual.* Al volver: *Desde entonces, nunca volví a caminar con las manos vacías.* |
| Si se pasa de largo el tronco | Él nunca quiso un bastón de verdad. / El bosque siempre le prestaba uno. → Y yo buscaba el mío, más pequeño… / para que nuestros pasos sonaran igual. |
| Zarza, zona de la caja | Los domingos tenían otro olor. → Había días de muchas voces, / de risas que se adelantaban por el sendero… → …y días de solo dos pares de pasos, / y un silencio que no hacía falta llenar. |
| Zarza, antes del estanque | Él nunca tenía prisa. → Yo aprendí a ir a su ritmo… / o eso me gusta creer. |
| **La cerca (recuerdo vivido)**, justo antes de la roca | Caminan por el bosque; él delante, el niño detrás con el suyo. Cruzan una cerca rota. Una voz a lo lejos… y corren. Al volver, el niño sigue corriendo y la roca cae detrás de él: *Sin mirar atrás…* |
| Si se pasa de largo la cerca | Recuerdo una cerca… o algo parecido. → Una voz a lo lejos… / y de pronto los dos corriendo, sin mirar atrás. *(y la roca empieza a perseguirlo: el jugador huye de verdad)* |
| **Las moras (recuerdo vivido)**, en la zarza grande después de la roca | Invitación: *Este olor… lo conozco.* Siguen corriendo; *No sé quién tropezó primero.* Caen los dos. Silencio: *Esperé el regaño…* Los cuerpos tiemblan de risa en el suelo y la música se abre: *…y llegó su risa. Y después la mía.* Se levantan: *Y ahí estaba.* El jugador recoge moras (E / «…»), cada una con una nota. *Ninguno de los dos tuvo prisa por volver.* Todo se vuelve luz, despacio. Al volver: *Hay tardes que todavía saben a algo.* |
| Si se pasa de largo la zarza grande (la música se abre) | Caímos los dos. No recuerdo bien cómo. → Sí recuerdo su risa… / y que después me reí yo. → Y un árbol enorme, lleno de moras. / Ninguno de los dos tuvo prisa por volver. |

### Acto II · La araña: alejarse
| Lugar | Páginas |
|---|---|
| Entrada al bosque de la araña (oscuro), x 6760, antes de que ataque | Aquí el bosque se cierra. → Hay quien se queda quieto tanto tiempo… / que termina envuelto en lo que piensa. |
| Al escapar del capullo *(pensamiento)* | Casi me quedo ahí, envuelto… / quieto, como todo en mi habitación. |
| **Luego (recuerdo vivido)**, x 8440, después de la araña | En el suelo, una luz pequeña vibra y zumba: *Esa luz… todos los domingos.* El recuerdo es en su cuarto, de noche: el niño, ya más grande, inclinado sobre el escritorio bajo la ventana. *Después, los días empezaron a llenarse.* Algo vibra sobre el escritorio y la única respuesta posible es *luego* (si no se contesta, se pierde sola). Pasan los días por la ventana. *Siempre había algo urgente, / algo que no podía esperar.* → *El próximo domingo, seguro.* → *Él sí podía esperar. / Eso pensé.* Después del último «luego» ya no vuelve a sonar: *Y un día dejó de sonar.* Al volver: *Hay «luegos» que ya no llegan.* |
| Si se pasa de largo la luz que vibra (x 8520) | Después, los días empezaron a llenarse. → Siempre había algo urgente, / algo que no podía esperar. → Él sí podía esperar. / Eso pensé. → Él me guardaba un lugar a su lado… / y yo seguía diciendo: «pronto». |

### Acto III · La niebla: lo que no se dijo (x 8 700 – 10 950)
Todo queda a oscuras; solo se ve el círculo de luz de la rama. Trampas, fosos y raíces con espinas. Los recuerdos llegan borrosos y se enfocan al acercarse:

| Lugar | Páginas |
|---|---|
| Niebla | Un día salió, como siempre… → …y ya nunca lo volví a ver. |
| **Las huellas (recuerdo vivido)**, x 10330, justo antes del ciclo | Unas huellas claras brillan en la niebla: *Estas huellas… las conozco.* En el recuerdo él camina delante, cada vez más despacio: *Ese día caminaba más despacio.* Si el niño acelera, él también: la distancia nunca se acorta. La niebla blanca lo va borrando: *Yo creía que siempre iba a estar ahí, / unos pasos más adelante.* → *Espérame…* Ya no está. En el suelo, brillando, lo que llevaba en la mano; el niño se arrodilla y lo recoge (*E · recogerlo*). *Nunca supe cuál había sido / nuestra última caminata.* Al volver: *Todavía lo llevo conmigo.* |
| Si se pasa de largo las huellas (oscuro) | Lo que llevaba en la mano volvió sin él. → Nunca supe cuál había sido / nuestra última caminata. |

### Acto IV · El ciclo: la culpa (x 11 000 – 11 900)
El camino termina en una muralla de espinas; al llegar, vuelve al principio del mismo tramo. Cada vuelta todo está más oscuro, la música más lejos y una **sombra con su forma** más cerca (`LOOP_TEXTS`):
*Otra vez aquí…* → *Si hubiera vuelto antes… / si hubiera dicho que sí una sola vez más…* → *Le doy vueltas y vueltas a lo mismo, / como si así pudiera cambiar algo.* → *Algo me sigue… / y creo que siempre ha estado ahí.* → *Ya no quiero seguir huyendo de esto… / quizá solo tengo que ir hacia la luz / y dejar que me alcance.*

La única salida: **quedarse quieto en la luz** y dejar que la sombra lo alcance (`LEVEL.loop.needed`). Se vuelve su sombra en el suelo: *Esto no se va a ir del todo… / pero ahora va detrás de mí. Es mi sombra, no soy yo.* La muralla cae.

### Acto V · La luz
*Hay cosas que nunca alcancé a decirle…* → *…pero todavía puedo caminar por los dos.* Luego la luz, la pantalla blanca y el epitafio: *A veces, lo que queda de alguien / cabe en una sola mano.*

### Epílogo · La mañana
La habitación de día, con las cortinas cerradas. *Ya es de día…* Su mamá llama: *—¡Chiqui, a comer!* (si tarda: *—¿Chiqui? Te estamos esperando.*). Con ↑ junto a cada cosa:
- **La ventana** (la respuesta a la pregunta del principio): *No hacía falta mover nada… / un poco de luz también cambia una habitación.*
- **Lo que brilla en la esquina:** *Todavía guarda la forma de su mano.*
- **La puerta:** sin lo que brilla en la esquina, *Me falta algo…*; con ello, se abre y en la luz del pasillo está ella, tendiéndole la mano. *—¡Ya voy!* · *Todavía hay gente que me está esperando… / y esta vez no voy a dejar pasar tanto tiempo.*

### Créditos (cuatro pantallas)
1. UMBRAL · un juego de Isaac Proaño · Phaser 4 · la música · *recuerdos que volviste a vivir: N de 11*.
2. **para mi abuelo**, sola y grande.
3. *si alguna vez te sientes así, habla con alguien* · en Ecuador: línea 171, opción 6 (Ministerio de Salud Pública) · emergencias: 911.
4. **Stay Alive** · `|-/`.

---

## 4. Música (`musica/umbral.mp3`)
La pista **suena todo el tiempo y en bucle**, pero cambia de «lugar» según dónde está el niño: un filtro la hace sonar lejana, como desde otra habitación, o la abre. Así el bosque nunca queda vacío, y la música funciona como el hilo con la realidad. Los valores están en `MUSIC` (`game.js`).

| Momento | Cómo suena |
|---|---|
| Habitación y monólogo | Completa y clara |
| Primeros pasos en el bosque | Se va alejando a medida que el niño se adentra |
| Al recoger la rama | Se acerca un momento y vuelve a alejarse |
| Bosque, con la rama | Baja y lejana |
| Junto a un recuerdo | Se abre un poco; en el árbol de moras, casi clara |
| Zona de la araña y capullos | Casi desaparece: los pensamientos oscuros la tapan |
| Niebla | Lejana y apagada |
| El ciclo | Cada vuelta más lejos; quieto en la luz, vuelve y se aclara |
| Al morir | Amortiguada |
| Final (la luz) y créditos | Vuelve completa desde el principio, en bucle |

El sonido va por **tres canales** (música, ambiente y efectos) con un panel de volumen (tecla **V** o el icono ♪). Los niveles se guardan en el navegador.

`audio.js` expone `SFX.playMusic({ volume, fade, muffled, restart })`, `SFX.setMusic(volume, cutoff)` (para llamarlo cada fotograma), `SFX.stopMusic(fade)`, `SFX.memory(dark)` y `SFX.memoryPage()`.

## 5. Cuidado con el tema
- Nunca mostrar un método ni el acto; lo oscuro se representa con el entorno.
- No premiar el camino oscuro; la decisión que el juego celebra es volver.
- Sugerir en vez de nombrar: nada de nombres, fechas, lugares ni hechos explícitos. No inventar palabras del abuelo: los recuerdos son lo que el niño vio y sintió.
- Terminar con esperanza y con un mensaje de ayuda real.
