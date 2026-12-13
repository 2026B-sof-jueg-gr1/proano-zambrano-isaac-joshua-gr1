/* =========================================================================
 *  UMBRAL — game.js
 *  Plataformero atmosférico en blanco y negro hecho con Phaser 4.
 *  Autor: Isaac Proaño · Aplicaciones / Desarrollo de Juegos · 2026
 *
 *  Estructura:
 *    1. Configuración y datos del nivel
 *    2. Escena principal (preload / create / update)
 *    3. Personaje: física, animación procedural y bufanda
 *    4. Peligros: trampas, estacas, péndulos, agua y la roca
 *    5. Muerte, puntos de control y final
 *  Parámetros de prueba en la URL:  ?debug  ·  ?x=4000 (empezar en esa x)  ·  ?epilogo
 * ========================================================================= */
(function () {
    'use strict';

    /* =====================================================================
     * 1. CONFIGURACIÓN Y NIVEL
     * ===================================================================== */
    const VIEW_W = 1280, VIEW_H = 720, CAM_OY = 150;
    const params = new URLSearchParams(location.search);
    const DEBUG = params.has('debug');
    const START_X = params.has('x') ? Number(params.get('x')) : null;

    const P = {               // física del personaje
        speed: 270, accelGround: 2400, accelAir: 1500,
        jump: 640, gravity: 1500, coyote: 0.1, buffer: 0.13,
        pushSpeed: 135
    };

    const LEVEL = {
        width: 12900, height: 820,
        solids: [
            { x: -100, y: -400, w: 100, h: 1300, invisible: true },          // muro izquierdo
            { x: 0,    y: 560, w: 1480, h: 300 },                            // A: claro inicial
            { x: 1480, y: 520, w: 720,  h: 340 },                            // B: escalón
            { x: 2200, y: 800, w: 170,  h: 60, invisible: true },            //   fondo del foso 1
            { x: 2370, y: 540, w: 1030, h: 320 },                            // C: zona de la caja
            { x: 3400, y: 360, w: 1000, h: 500 },                            // D: muro alto + péndulos
            { x: 4400, y: 560, w: 320,  h: 300 },                            // E: antes del agua
            { x: 4720, y: 740, w: 400,  h: 120 },                            //   fondo del estanque
            { x: 4880, y: 545, w: 90,   h: 320 },                            //   roca en el agua
            { x: 5120, y: 560, w: 900,  h: 300 },                            // F: carrera
            { x: 6020, y: 800, w: 140,  h: 60, invisible: true },            //   fondo del foso 2
            { x: 6160, y: 560, w: 2990, h: 300 },                            // G: bosque de la araña
            { x: 9150, y: 800, w: 160,  h: 60, invisible: true },            //   fondo del foso 3 (niebla)
            { x: 9310, y: 560, w: 740,  h: 300 },                            // H: niebla
            { x: 10050, y: 800, w: 150, h: 60, invisible: true },            //   fondo del foso 4 (niebla)
            { x: 10200, y: 560, w: 2700, h: 300 },                           // I: final de la niebla, el ciclo y la luz
            { x: 12900, y: -400, w: 100, h: 1300, invisible: true }          // muro derecho
        ],
        spikes:  [{ x: 2200, y: 760, w: 170 }, { x: 6020, y: 760, w: 140 }, { x: 9150, y: 760, w: 160 }, { x: 10050, y: 760, w: 150 }],
        pits:    [{ x: 2200, y: 735, w: 170, h: 120 }, { x: 6020, y: 735, w: 140, h: 120, boulderPit: true },
                  { x: 9150, y: 735, w: 160, h: 120 }, { x: 10050, y: 735, w: 150, h: 120 }],
        traps:   [{ x: 1150, y: 560 }, { x: 1830, y: 520 }, { x: 5720, y: 560 }, { x: 7290, y: 560, spider: true },
                  { x: 8980, y: 560 }, { x: 9760, y: 560 }, { x: 10520, y: 560 }],
        // Raíces con espinas que brotan al acercarse (niebla). Se oyen y asoman antes de salir.
        roots:   [{ x: 9470, y: 560, w: 70 }, { x: 10740, y: 560, w: 80 }],
        // La niebla: solo se ve lo que alumbra el palo
        fog:     { from: 8700, to: 10950 },
        // El ciclo: al llegar a b vuelves a a. Solo se rompe quedándose quieto en la luz (spot) `needed` segundos
        loop:    { a: 11000, b: 11900, spot: 11450, wallX: 11960, needed: 2.6 },
        pendulums: [
            { x: 3760, py: 40, len: 260, amp: 1.2, speed: 1.9, phase: 0 },
            { x: 4150, py: 40, len: 260, amp: 1.2, speed: 1.9, phase: 1.3 }
        ],
        beams: [{ x1: 3480, y1: 22, x2: 4420, y2: 48, w: 18 }],
        water: { x: 4720, y: 592, w: 400, bottom: 740 },
        box: { x: 2880, y: 540 },
        boulder: { trigger: 5340, startX: 5020, groundY: 560, r: 90, stopPitX: 6090 },
        checkpoints: [
            { x: 520,  y: 560 }, { x: 2470, y: 540 }, { x: 3470, y: 360 },
            { x: 4470, y: 560 }, { x: 5190, y: 560 }, { x: 6720, y: 560 },
            { x: 7700, y: 560, requires: 'spiderWounded' },
            { x: 8700, y: 560 }, { x: 9330, y: 560 }, { x: 10230, y: 560 }, { x: 11010, y: 560 }
        ],
        // La araña: patas que apuñalan (fase 1) y la emboscada con telaraña (fase 2)
        spider: {
            bodyX: 7760, bodyY: 34, groundY: 560,
            huntFrom: 6960, barrierX: 7520,
            plantedLegs: [7505, 7590, 7700, 7830, 7930, 8040],
            cocoonTrigger: 8060, freeHits: 8
        },
        ending: { x: 12600, y: 360, trigger: 12450 },
        bgTrees: [
            { x: 380, y: 560, w: 58 }, { x: 1330, y: 560, w: 36 }, { x: 1980, y: 520, w: 84 },
            { x: 2560, y: 540, w: 30 }, { x: 3130, y: 540, w: 62 }, { x: 3950, y: 360, w: 44 },
            { x: 4560, y: 560, w: 52 }, { x: 5420, y: 560, w: 92 }, { x: 6400, y: 560, w: 48 },
            { x: 6780, y: 560, w: 30 }, { x: 7120, y: 560, w: 70 }, { x: 7420, y: 560, w: 46 },
            { x: 8180, y: 560, w: 80 }, { x: 8520, y: 560, w: 40 }, { x: 8900, y: 560, w: 34 },
            { x: 9060, y: 560, w: 44 }, { x: 9400, y: 560, w: 60 }, { x: 9660, y: 560, w: 30 }, { x: 9990, y: 560, w: 52 },
            { x: 10380, y: 560, w: 36 }, { x: 10860, y: 560, w: 70 },
            { x: 11120, y: 560, w: 64 }, { x: 11330, y: 560, w: 40 }, { x: 11590, y: 560, w: 82 }, { x: 11800, y: 560, w: 48 },
            { x: 12180, y: 560, w: 40 }, { x: 12360, y: 560, w: 30 }
        ],
        webs: [
            { x1: 7120, x2: 7420, y: 120, r: 120 }, { x1: 6780, x2: 7120, y: 300, r: 90 },
            { x1: 8180, x2: 8520, y: 160, r: 130 }, { x1: 8520, x2: 8900, y: 330, r: 80 }
        ],
        // capullos: los que no pudieron salir de sus pensamientos (s = tamaño)
        cocoons: [
            { x: 6640, len: 260, s: 0.8 }, { x: 6760, len: 140 }, { x: 6905, len: 320, s: 1.1 }, { x: 7020, len: 190 },
            { x: 7160, len: 90, s: 0.7 }, { x: 7270, len: 240 }, { x: 7365, len: 330, s: 0.9 }, { x: 7470, len: 160, s: 1.15 },
            { x: 7600, len: 120 }, { x: 7690, len: 290, s: 0.75 }, { x: 7810, len: 200, s: 1.05 }, { x: 7905, len: 100, s: 0.8 },
            { x: 8010, len: 270 }, { x: 8150, len: 170, s: 0.9 }, { x: 8330, len: 230 }, { x: 8440, len: 110, s: 0.7 },
            { x: 8700, len: 150 }, { x: 8790, len: 300, s: 0.85 }
        ],
        vines: [
            { x: 760, len: 170 }, { x: 812, len: 120 }, { x: 2700, len: 230 }, { x: 3580, len: 140 },
            { x: 4300, len: 120 }, { x: 5000, len: 200 }, { x: 5940, len: 160 },
            { x: 9240, len: 210 }, { x: 10120, len: 180 }, { x: 11230, len: 150 }, { x: 11700, len: 240 }
        ],
        hints: [
            { x: 720,  y: 455, text: '←   →' },
            { x: 960,  y: 455, text: '↑  /  espacio' },
            { x: 2790, y: 420, text: 'empuja' }
        ],
        // El palo del abuelo: aparece clavado en el bosque, poco después de despertar
        stick: { x: 650, y: 560 },
        // Recuerdos: aparecen cuando el niño ya lleva el palo y pasa cerca.
        //   pages: cada recuerdo se cuenta por partes. La primera aparece sola al pasar;
        //   las siguientes llegan con E / clic / toque, o solas si el niño se queda quieto junto al recuerdo.
        //   bush: 'small' | 'big' (zarza con moras) · music: el soundtrack se abre · dark: lo cierra · blur: niebla
        // Los textos son recuerdos, no relatos: percepciones borrosas de lo que alguna vez fue.
        // Sugieren más de lo que dicen; nunca nombran el objeto que brilla ni dan hechos explícitos.
        // El orden sigue el viaje: lo que brilla → aprender a caminar como él
        // → cruzar más allá (y la roca te hace correr) → la caída, la risa y las moras
        // → los días que se llenan → el lugar vacío en el camino → lo que volvió sin él.
        memories: [
            { x: 650,  y: 560, stick: true, pages: [
                'Lo reconocería en cualquier parte…'] },
            { x: 4540, y: 560, bush: 'small', pages: [
                'Él nunca tenía prisa.',
                'Yo aprendí a ir a su ritmo…\no eso me gusta creer.'] },
            // en la niebla: recuerdos borrosos, que se enfocan al acercarse
            { x: 9600, y: 560, blur: true, pages: [
                'Un día salió, como siempre…',
                '…y ya nunca lo volví a ver.'] },
            // después de romper el ciclo
            { x: 12150, y: 560, music: true, pages: [
                'Hay cosas que nunca alcancé a decirle…',
                '…pero todavía puedo caminar por los dos.'] }
        ],
        // Recuerdos vividos: objetos del bosque que abren una escena corta del pasado (ver VIGNETTES).
        // Sus palabras viven solo dentro de la escena: si se pasa de largo, no se cuentan con texto.
        //   top: altura de la invitación sobre el suelo · bush: el objeto es la zarza que ya está en el bosque
        vignettes: [{ key: 'tronco', x: 1320, y: 560, top: 200, img: 'log' }, { key: 'cerca', x: 5255, y: 560, top: 225 },
                    { key: 'moras', x: 6330, y: 560, top: 290, bush: 'big' },        // la zarza grande del bosque
                    { key: 'huellas', x: 10330, y: 560, top: 200, img: 'prints', light: true },
                    { key: 'luego', x: 8440, y: 560, top: 190, img: 'phone', buzz: true }],   // buzz: vibra y zumba al acercarse   // light: brilla en la oscuridad
        // Epílogo: la habitación de día se monta aquí, a la derecha del nivel
        epilogue: { x: 14000 },
        // Última línea, sobre la pantalla blanca del final, antes de los créditos
        epitaph: 'A veces, lo que queda de alguien\ncabe en una sola mano.'
    };

    // Soundtrack (musica/umbral.mp3): suena siempre, pero cambia según dónde está el niño.
    //   cutoff = frecuencia del filtro: bajo = apagado, "desde otra habitación"; 20000 = claro
    const MUSIC = {
        room:   { vol: 0.9,  cutoff: 20000 },      // la habitación: la realidad
        forest: { vol: 0.55, cutoff: 1100 },       // el bosque, ya con el palo: lejana, pero siempre presente
        memory: { vol: 0.72, cutoff: 3200 },       // junto a un recuerdo: se abre un poco
        big:    { vol: 0.85, cutoff: 8000 },       // el árbol de moras
        dread:  { vol: 0.16, cutoff: 420 },        // la araña: los pensamientos oscuros la tapan
        fog:    { vol: 0.5,  cutoff: 1500 },       // la niebla: lejana, pero se oye
        loop:   { vol: 0.48, cutoff: 1100 }        // el ciclo (cada vuelta un poco más lejos)
    };

    // El ciclo: lo que piensa cada vez que vuelve al mismo lugar, y al romperlo
    //   (la culpa: pensar en círculo)
    const LOOP_TEXTS = [
        '',
        'Otra vez aquí…',
        'Si hubiera vuelto antes…\nsi hubiera dicho que sí una sola vez más…',
        'Le doy vueltas y vueltas a lo mismo,\ncomo si así pudiera cambiar algo.',
        'Algo me sigue…\ny creo que siempre ha estado ahí.',
        'Ya no quiero seguir huyendo de esto…\nquizá solo tengo que ir hacia la luz\ny dejar que me alcance.'
    ];
    const LOOP_BREAK = 'Esto no se va a ir del todo…\npero ahora va detrás de mí. Es mi sombra, no soy yo.';

    // Monólogo interno en la habitación (una tecla completa la línea; otra pasa a la siguiente).
    // Inspirado en «Redecorate»: querer cambiar la habitación cuando lo que pide un cambio es uno mismo.
    // El final del juego responde a esta pregunta al abrir las cortinas.
    const MONOLOGUE = [
        'Otra noche más mirando el mismo techo…',
        'Todo sigue en su sitio…\ntodo, menos yo.',
        '¿Debería redecorar mi habitación?',
        'Mover la cama,\npintar las paredes de otro color…',
        '…aunque quizá lo que necesita un cambio\nno es la habitación.'
    ];
    const MONO_SINK = 'Hace tanto que no salgo a caminar…';

    // Pensamientos que nacen de lo que hace el jugador (no de un lugar). Cada uno aparece una sola vez,
    // y como los recuerdos, esperan su turno si hay otro texto leyéndose.
    const THOUGHTS = {
        tronco:  'Desde entonces, nunca volví a caminar con las manos vacías.',
        cerca:   'Sin mirar atrás…',
        huellas: 'Todavía lo llevo conmigo.',
        luego:   'Hay momentos que simplemente\nya no van a volver.',
        moras:   'Hay tardes que todavía saben a algo.',
        cocoon:  'Casi me quedo ahí, envuelto…\nquieto, como todo en mi habitación.'
    };

    // Pista de la araña: si el golpe te alcanza dos veces, aparece junto a la trampa (una sola, explícita).
    const SPIDER_HINTS = [
        { deaths: 2, text: 'Quédate quieto al lado de la trampa\ny deja que golpee.' }
    ];
    // Cada caída por la pata le da un poco más de tiempo para apuntar (hasta SPIDER_ASSIST_MAX veces)
    const SPIDER_ASSIST = 0.12, SPIDER_ASSIST_MAX = 5;

    // Epílogo: la habitación de día
    const EPILOGUE = {
        wake:    'Ya es de día…',
        // la respuesta a la pregunta del principio: no hacía falta redecorar
        curtain: 'No hacía falta mover nada…\nun poco de luz también cambia una habitación.',
        stick:   'Todavía guarda la forma de su mano.',
        missing: 'Me falta algo…',
        calls:   ['—¡Chiqui, a comer!', '—¿Chiqui? Te estamos esperando.'],
        answer:  '—¡Ya voy!',
        leave:   'Todavía hay gente que me está esperando…\ny esta vez no voy a dejar pasar tanto tiempo.'
    };

    // Ritmo de lectura de los recuerdos: segundos que se quedan en pantalla después de condensarse
    const READ_BASE = 2.4, READ_PER_CHAR = 0.055, READ_STILL = 1.6;   // READ_STILL: quieto este tiempo extra → pasa de página solo
    const READ_GAP = 1.3;   // respiro entre un texto y el siguiente: si llega otro antes, espera en la cola

    // Habitación: zoom inicial y las dos poses del niño (coordenadas locales, cama en y = 0)
    const ROOM_ZOOM = 1.8;
    const ROOM_SIT = {
        hip: [6, -4], neck: [2, -23], head: [-6, -31],
        elbow: [-4, -12], hand: [-10, -6], elbow2: [-1, -13], hand2: [-7, -7],
        knee: [-9, -4], foot: [-12, 10], knee2: [-6, -5], foot2: [-8, 10]
    };
    const ROOM_LIE = {
        hip: [50, -9], neck: [68, -12], head: [80, -19],
        elbow: [60, -6], hand: [70, -10], elbow2: [62, -8], hand2: [72, -12],
        knee: [37, -15], foot: [24, -8], knee2: [39, -13], foot2: [26, -7]
    };

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let inputTouch = navigator.maxTouchPoints > 0 && /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    /**
     * Panel de volumen compartido por las escenas (tecla V o icono ♪).
     * Permite ajustar Música, Ambiente y Efectos, y en el bosque ofrece reintentar desde el punto de control.
     */
    class VolumePanel {
        constructor(scene, { hasPhysics = false, onRetry = null, iconX = VIEW_W - 34, iconY = 30 } = {}) {
            this.scene = scene;
            this.hasPhysics = hasPhysics;
            this.onRetry = onRetry;
            this.open = false;
            this.sel = 0;
            this.drag = null;

            const serif = '"Cormorant Garamond", Georgia, serif';
            const cx = VIEW_W / 2, cy = VIEW_H / 2, W = 540, H = onRetry ? 372 : 330;
            const fix = o => o.setScrollFactor(0).setDepth(60);

            this.icon = fix(scene.add.text(iconX, iconY, '♪', { fontFamily: serif, fontSize: '34px', color: '#d0d0d0' }))
                .setOrigin(0.5).setAlpha(0.45).setDepth(55).setInteractive({ useHandCursor: true });
            this.icon.on('pointerdown', () => this.toggle());

            const items = [];
            const shade = fix(scene.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x000000, 0.35).setOrigin(0)).setDepth(59).setInteractive();
            shade.on('pointerdown', () => this.toggle());
            const bg = fix(scene.add.rectangle(cx, cy, W, H, 0x000000, 0.88).setStrokeStyle(1, 0xffffff, 0.18)).setInteractive();
            items.push(shade, bg);
            items.push(fix(scene.add.text(cx, cy - H / 2 + 40, 'Volumen', { fontFamily: serif, fontStyle: 'italic', fontSize: '36px', color: '#e0e0e0' }).setOrigin(0.5)));

            const rows = [['music', 'Música'], ['amb', 'Ambiente'], ['sfx', 'Efectos']];
            const barX = cx - 40, barW = 230, rowTop = cy - (onRetry ? 68 : 48);
            this.rows = rows.map(([key, label], i) => {
                const y = rowTop + i * 58;
                const lab = fix(scene.add.text(cx - 205, y, label, { fontFamily: serif, fontSize: '26px', color: '#e0e0e0' }).setOrigin(0, 0.5));
                const track = fix(scene.add.rectangle(barX, y, barW, 4, 0xffffff, 0.2).setOrigin(0, 0.5));
                const fill = fix(scene.add.rectangle(barX, y, barW, 4, 0xe0e0e0, 0.9).setOrigin(0, 0.5));
                const knob = fix(scene.add.circle(barX, y, 9, 0xe6e6e6));
                const val = fix(scene.add.text(barX + barW + 22, y, '', { fontFamily: serif, fontSize: '22px', color: '#bdbdbd' }).setOrigin(0, 0.5));
                const hit = fix(scene.add.zone(barX + barW / 2, y, barW + 40, 40).setInteractive({ useHandCursor: true }));
                const setFromX = x => { this.sel = i; SFX.setVolume(key, clamp((x - barX) / barW, 0, 1)); this.refresh(); };
                hit.on('pointerdown', p => { this.drag = setFromX; setFromX(p.x); });
                items.push(lab, track, fill, knob, val, hit);
                return { key, lab, fill, knob, val, barX, barW };
            });
            scene.input.on('pointermove', p => { if (this.drag && p.isDown) this.drag(p.x); });
            scene.input.on('pointerup', () => { this.drag = null; });

            if (onRetry) {
                const ry = rowTop + 186;
                this.retryBtn = fix(scene.add.text(cx, ry, 'reintentar desde el último punto', {
                    fontFamily: serif, fontStyle: 'italic', fontSize: '21px', color: '#d8d8d8'
                }).setOrigin(0.5).setPadding(14, 6, 14, 6).setInteractive({ useHandCursor: true }));
                this.retryBtn.on('pointerover', () => this.retryBtn.setColor('#ffffff'));
                this.retryBtn.on('pointerout', () => this.retryBtn.setColor('#d8d8d8'));
                this.retryBtn.on('pointerdown', () => { this.toggle(); onRetry(); });
                items.push(this.retryBtn);
            }

            this.controlsHint = fix(scene.add.text(cx, cy + H / 2 - 48, '← → mover   ·   ↑ saltar   ·   E recordar   ·   M silencio   ·   F pantalla completa', {
                fontFamily: serif, fontSize: '15px', color: '#7e7e7e'
            }).setOrigin(0.5));
            this.footerHint = fix(scene.add.text(cx, cy + H / 2 - 22, '', {
                fontFamily: serif, fontStyle: 'italic', fontSize: '18px', color: '#9a9a9a'
            }).setOrigin(0.5));
            items.push(this.controlsHint, this.footerHint);
            this.items = items;
            items.forEach(o => o.setVisible(false));
            this.refresh();
        }

        refresh() {
            const z = (this.scene.cameras && this.scene.cameras.main && this.scene.cameras.main.zoom) || 1;
            const cx = VIEW_W / 2;
            this.rows.forEach((r, i) => {
                const v = SFX.vol[r.key];
                r.fill.width = Math.max(0.001, r.barW * v);
                r.knob.baseX = r.barX + r.barW * v;
                r.knob.x = cx + (r.knob.baseX - cx) / z;
                r.val.setText(Math.round(v * 100) + '%');
                r.lab.setAlpha(i === this.sel ? 1 : 0.55);
                const ks = i === this.sel ? 1.15 : 0.85;
                r.knob.baseSX = r.knob.baseSY = ks;
                r.knob.setScale(ks / z);
            });
            this.footerHint.setText(inputTouch ? 'toca fuera para cerrar' : '↑ ↓ elegir     ← → ajustar     V / Esc cerrar');
            if (this.retryBtn) {
                const canRetry = this.scene.state === 'play';
                this.retryBtn.setVisible(this.open && canRetry);
            }
        }

        toggle() {
            SFX.init();
            this.open = !this.open;
            this.drag = null;
            this.items.forEach(o => o.setVisible(this.open));
            if (this.open) {
                if (this.hasPhysics && this.scene.physics) this.scene.physics.pause();
                this.scene.tweens.pauseAll();
                this.scene.time.paused = true;
                this.refresh();
            } else {
                if (this.hasPhysics && this.scene.physics) this.scene.physics.resume();
                this.scene.tweens.resumeAll();
                this.scene.time.paused = false;
            }
        }

        key(dx, dy) {
            if (!this.open) return;
            if (dy) this.sel = (this.sel + dy + 3) % 3;
            if (dx) { const r = this.rows[this.sel]; SFX.setVolume(r.key, Math.round((SFX.vol[r.key] + dx * 0.1) * 10) / 10); }
            this.refresh();
        }
    }

    /* =====================================================================
     * TEXTO DE HUMO
     *   Todos los textos de la historia usan este estilo: letras claras,
     *   dos copias que se deshacen alrededor como humo y una sombra suave
     *   detrás, para que se lean sobre lo claro y sobre lo oscuro.
     *   Imita lo que se usaba de Phaser.Text (setText, setAlpha, alpha,
     *   setPosition, tweens sobre alpha/x/y, destroy...). blurK: 0 nítido, 1 deshecho.
     * ===================================================================== */
    //   Cada línea aparece como humo que se condensa: primero llegan las copias
    //   difusas, luego las letras se juntan y suben un poco hasta quedar nítidas.
    //   La segunda línea llega un instante después, como un pensamiento que sigue.
    const SMOKE_REVEAL = 1.2;       // segundos que tarda una línea en condensarse
    const SMOKE_STAGGER = 0.8;      // retraso entre una línea y la siguiente

    /**
     * Rendimiento: las capas de niebla y el primer plano son TileSprites a pantalla completa, pero su textura
     * solo tiene algo dibujado en una franja (la niebla, entre las filas ~125 y ~670). La GPU igual mezclaba
     * cada píxel transparente. Se recorta el TileSprite a esa franja (con el mismo desplazamiento de textura):
     * se ve exactamente igual y se pintan bastantes menos píxeles por fotograma.
     * Devuelve las filas recortadas por arriba (hay que sumarlas a la `y` del TileSprite).
     */
    const BAND_CACHE = {};
    function cropTileSprite(ts) {
        const key = ts.texture.key;
        let band = BAND_CACHE[key];
        if (!band) {
            band = BAND_CACHE[key] = { top: 0, h: ts.height };
            try {
                const src = ts.texture.getSourceImage(), w = src.width, h = src.height;
                const c = document.createElement('canvas'); c.width = w; c.height = h;
                const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(src, 0, 0);
                const d = cx.getImageData(0, 0, w, h).data;
                const rowEmpty = y => { for (let i = y * w * 4 + 3, e = i + w * 4; i < e; i += 4) if (d[i]) return false; return true; };
                let top = 0, bot = h - 1;
                while (top < h && rowEmpty(top)) top++;
                while (bot > top && rowEmpty(bot)) bot--;
                if (top < h) { top = Math.max(0, top - 1); bot = Math.min(h - 1, bot + 1); band = BAND_CACHE[key] = { top, h: bot - top + 1 }; }
            } catch (e) { /* sin lectura de píxeles: se deja entera */ }
        }
        if (ts.height !== band.h && ts.height >= band.top + band.h) {
            ts.setSize(ts.width, band.h);
            ts.tilePositionY = band.top;
            ts.cropTop = band.top;
        } else ts.cropTop = ts.cropTop || 0;
        return ts.cropTop;
    }

    class SmokeText {
        constructor(scene, x, y, text, style = {}) {
            this.scene = scene; this.x = x; this.y = y; this.alpha = 1; this.blurK = 0.15;
            this.visible = true; this.seed = Math.random() * 10;
            const size = parseFloat(style.fontSize) || 28;
            this.k = size / 28;
            // dark: letras negras con el mismo efecto, para fondos blancos (la pantalla blanca del final)
            const dark = this.dark = !!style.dark;
            const st = Object.assign({ fontFamily: '"Cormorant Garamond", Georgia, serif', fontStyle: 'italic', align: 'center', lineSpacing: 6 }, style);
            // letra más gruesa (500) y un contorno del color contrario: se lee de lejos, sobre lo claro y sobre lo oscuro
            st.fontStyle = (/italic/.test(st.fontStyle) ? 'italic ' : '') + '500';
            st.color = dark ? '#111111' : '#f4f4f4';
            st.stroke = dark ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.88)';
            st.strokeThickness = Math.max(2, 4.5 * this.k);
            delete st.dark;
            this.style = st;
            this.lineH = size * 1.15 + (st.lineSpacing || 6);
            this.depth = 14.7; this.sf = null; this.reveal = 0; this._t = null; this._text = null;
            this.lines = [];
            this.blob = scene.add.image(x, y, dark ? 'glow' : 'shadeBlob');
            this.setText(text);
            scene.smokes.push(this);
        }
        get text() { return this._text; }
        /** Segundos que tarda en condensarse del todo (todas las líneas). */
        get revealTime() { return Math.max(0, this.lines.length - 1) * SMOKE_STAGGER + SMOKE_REVEAL; }
        get revealed() { return this.reveal >= this.revealTime; }
        /** Completa la aparición al instante (para quien lee rápido). */
        complete() { this.reveal = Math.max(this.reveal, this.revealTime); return this; }
        get width() { return this.lines.reduce((w, l) => Math.max(w, l.main.width), 0); }
        _parts() { return [this.blob, ...this.lines.flatMap(l => [...l.ghosts, l.main])]; }
        _apply() {
            const d = this.depth;
            this.blob.setDepth(d - 0.05);
            this.lines.forEach(l => { l.ghosts.forEach(g => g.setDepth(d - 0.02)); l.main.setDepth(d); });
            if (this.sf !== null) this._parts().forEach(p => p.setScrollFactor(this.sf));
        }
        _fit() {
            const h = Math.max(1, this.lines.length) * this.lineH;
            this.blob.setScale(Math.max(0.9, this.width / 62 + 1.2 * this.k), Math.max(0.8, h / 40 + 1.1 * this.k));
        }
        /** Cambiar el texto vuelve a lanzar la animación de aparición (si es el mismo texto, no hace nada). */
        setText(t, force = false) {
            t = t == null ? '' : String(t);
            if (t === this._text && !force) return this;
            this._text = t; this.reveal = 0;
            this.lines.forEach(l => { l.main.destroy(); l.ghosts.forEach(g => g.destroy()); });
            const sc = this.scene, st = this.style;
            const halo = this.dark ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.95)';
            const gst = Object.assign({}, st, { strokeThickness: 0 });
            this.lines = t ? t.split('\n').map(s => ({
                ghosts: [0, 1].map(() => sc.add.text(this.x, this.y, s, gst).setOrigin(0.5).setAlpha(0)),
                main: sc.add.text(this.x, this.y, s, st).setOrigin(0.5).setAlpha(0)
                    .setShadow(0, 0, halo, 12 * this.k, true, true),
                ls: 0, gls: 0, nc: Math.max(0, s.length - 1)
            })) : [];
            this.lines.forEach(l => { l.mw = l.main.width; l.gw = l.ghosts.length ? l.ghosts[0].width : 0; });
            this._apply(); this._fit();
            return this;
        }
        setDepth(d) { this.depth = d; this._apply(); return this; }
        setScrollFactor(f) { this.sf = f; this._apply(); return this; }
        setAlpha(a) { this.alpha = a; return this; }
        setPosition(x, y) { this.x = x; if (y !== undefined) this.y = y; return this; }
        setVisible(v) { this.visible = v; return this; }
        setOrigin() { return this; }
        setColor() { return this; }
        setLetterSpacing() { return this; }
        destroy() { this._parts().forEach(p => p.destroy()); this.dead = true; }
        draw(t) {
            const dt = this._t === null ? 0 : clamp(t - this._t, 0, 0.1); this._t = t;
            const a = this.visible && this.lines.length ? Math.max(0, this.alpha) : 0;
            // cuando desaparece del todo, la próxima vez vuelve a condensarse desde el humo
            if (a < 0.02) this.reveal = 0; else this.reveal += dt;
            if (a < 0.003 && this._last < 0.003) return;
            this._last = a;
            if (!this.lines.length) { this.blob.setAlpha(0); return; }
            const k = this.blurK, z = this.k, sd = this.seed, n = this.lines.length;
            this.blob.setPosition(this.x, this.y).setAlpha(a * 0.92 * Math.min(1, this.reveal * 2.5));
            this.lines.forEach((l, i) => {
                const r = clamp((this.reveal - i * SMOKE_STAGGER) / SMOKE_REVEAL, 0, 1);
                const e = 1 - Math.pow(1 - r, 3);
                const kk = lerp(1, k, e);                                   // empieza deshecha y se enfoca
                const ly = this.y + (i - (n - 1) / 2) * this.lineH + (1 - e) * 14 * z;
                // Las letras se juntan. Cambiar el espaciado obliga a volver a dibujar el texto (con su
                // contorno y su halo difuminado: ~2-3 ms cada vez) y a subirlo a la GPU. Por eso se cambia en
                // pasos de 1 px (antes 0.5) y el resto se completa con una escala horizontal mínima (±4 %),
                // que además hace el movimiento continuo. Las copias difusas se actualizan en otro fotograma
                // que el texto principal, para no juntar tres re-dibujados en el mismo. Al final queda igual: 0 px, escala 1.
                const lsT = (1 - e) * 7, lq = Math.round(lsT);
                if (lq !== l.ls) { l.ls = lq; l.main.setLetterSpacing(lq); l.mw = l.main.width; }
                else if (lq !== l.gls) { l.gls = lq; l.ghosts.forEach(g => g.setLetterSpacing(lq)); if (l.ghosts.length) l.gw = l.ghosts[0].width; }
                if (Math.abs(l.gls - lq) > 1) { l.gls = lq; l.ghosts.forEach(g => g.setLetterSpacing(lq)); if (l.ghosts.length) l.gw = l.ghosts[0].width; }
                const msx = l.mw > 0 ? (l.mw + (lsT - l.ls) * l.nc) / l.mw : 1;
                const gsx = l.gw > 0 ? (l.gw + (lsT - l.gls) * l.nc) / l.gw : 1;
                l.main.setScale(msx, 1);
                l.main.setPosition(this.x, ly + Math.sin(t * 0.9 + sd + i) * 1.5 * z).setAlpha(a * e * (1 - 0.35 * k));
                l.ghosts.forEach((g, j) => {
                    const s = j ? 1 : -1;
                    g.setScale(gsx, 1).setPosition(this.x + (s * (3 + 16 * kk) + Math.sin(t * 1.1 + j * 2 + sd + i) * 3) * z,
                                  ly + (-4 - 7 * Math.abs(Math.sin(t * 0.6 + j * 1.7 + sd + i)) + s * 2 * kk) * z)
                     .setAlpha(a * 0.3 * (0.45 + kk) * Math.min(1, r * 3));
                });
            });
        }
    }

    /* =====================================================================
     * 2. ESCENA PRINCIPAL
     * ===================================================================== */
    class Umbral extends Phaser.Scene {
        constructor() { super('Umbral'); }

        init(data) { this.skipTitle = !!(data && data.skipTitle) || START_X !== null || params.has('epilogo'); }

        /** Genera todas las texturas a partir de art.js (solo la primera vez). */
        preload() {
            const T = this.textures;
            if (T.exists('sky')) return;
            const add = (k, c) => T.addCanvas(k, c);
            add('sky', ART.sky(VIEW_W, VIEW_H));
            add('forest1', ART.forestLayer({ shade: 'rgb(172,172,168)', count: 16, minW: 5, maxW: 13, groundY: 520, blur: 3, seed: 11 }));
            add('forest2', ART.forestLayer({ shade: 'rgb(138,138,134)', count: 11, minW: 10, maxW: 22, groundY: 560, blur: 2, seed: 22 }));
            add('forest3', ART.forestLayer({ shade: 'rgb(98,98,95)',    count: 8,  minW: 16, maxW: 32, groundY: 610, blur: 1.2, seed: 33 }));
            add('forest4', ART.forestLayer({ shade: 'rgb(52,52,50)',    count: 6,  minW: 24, maxW: 46, groundY: 665, blur: 0.6, seed: 44 }));
            add('fog1', ART.fog(2048, VIEW_H, 5, 0.3));
            add('fog2', ART.fog(2048, VIEW_H, 6, 0.24));
            add('fog3', ART.fog(2048, VIEW_H, 7, 0.18));
            add('ray', ART.lightRay(420, 900));
            add('glow', ART.glow(256));
            add('grain', ART.grain(256));
            add('fg', ART.foreground(2048, 420, 99));
            add('vignette', ART.vignette(VIEW_W, VIEW_H));
            add('crate', ART.crate());
            add('trapOpen', ART.trap(false));
            add('trapShut', ART.trap(true));
            add('mace', ART.mace());
            add('boulder', ART.boulder(LEVEL.boulder.r));
            add('mote', ART.dot(8, 255));
            add('dust', ART.dot(16, 40));
            add('shard', ART.shard());
            add('roomBg', ART.roomBg());
            add('roomDay', ART.roomBg(true));
            add('curtain', ART.curtainPanel());
            add('mother', ART.mother());
            add('roomBed', ART.roomBed());
            add('cane', ART.cane(true));
            add('caneDark', ART.cane(false));
            add('bramble', ART.bramble(130, 70, 5, 10));
            add('brambleBig', ART.bramble(300, 150, 9, 40));
            add('darkness', ART.darkness(1280, 720, 150));
            add('shadeBlob', ART.shade(128));
            add('shadowKid', ART.shadowKid());
            add('fence', ART.fence());
            add('log', ART.log());
            add('prints', ART.prints());
            add('phone', ART.phone());
            ART.levelChunks(LEVEL, 1024).forEach((ch, i) => add('chunk' + i, ch.canvas));
        }

        create() {
            const L = LEVEL;
            this.t = 0;
            this.smokes = [];                         // todos los textos de humo (se dibujan en update)
            this.creditPages = null; this.creditsReady = false; this.creditBusy = false;   // la escena se reutiliza al reiniciar
            this.epi = null; this.endWalk = 0; this.noJump = false; this.gradeBase = undefined;
            this.roomCover = false; this.roomCoverOn = false;
            this.lastDeath = null; this.pushGrace = 0; this.boxBlocked = false; this.landSquash = 0;
            this.jumpHeldPrev = false; this.epiTouchPrev = false;
            this.state = 'title';
            this.roomActive = false;
            this.physics.world.gravity.y = P.gravity;
            this.physics.world.setBounds(0, -400, L.width, L.height + 400);

            /* ---- fondo en capas (parallax manual) ---- */
            this.add.image(0, 0, 'sky').setOrigin(0).setScrollFactor(0).setDepth(0);
            this.sun = this.add.image(VIEW_W * 0.62, VIEW_H * 0.3, 'glow').setScrollFactor(0).setScale(5).setAlpha(0.16).setBlendMode(Phaser.BlendModes.ADD).setDepth(0.5);
            const layer = (key, f, depth, alpha = 1, drift = 0) => {
                const ts = this.add.tileSprite(0, 0, VIEW_W, VIEW_H, key).setOrigin(0).setScrollFactor(0).setDepth(depth).setAlpha(alpha);
                ts.f = f; ts.drift = drift;
                ts.cropTop = key.startsWith('fog') ? cropTileSprite(ts) : 0;      // la niebla: solo su franja
                return ts;
            };
            this.layers = [
                layer('forest1', 0.12, 1),
                layer('fog1', 0.18, 1.5, 0.9, 6),
                layer('forest2', 0.28, 2),
                layer('fog2', 0.4, 2.5, 0.9, 10),
                layer('forest3', 0.52, 3),
                layer('fog3', 0.66, 3.5, 0.8, 14),
                layer('forest4', 0.78, 4)
            ];
            // rayos de luz entre los árboles
            this.rays = [];
            [[900, 0.28], [2300, 0.2], [3900, 0.24], [5400, 0.18], [6900, 0.3]].forEach(([x, a], i) => {
                const r = this.add.image(x, -40, 'ray').setOrigin(0.5, 0).setScrollFactor(0.85, 0.85)
                    .setBlendMode(Phaser.BlendModes.ADD).setAlpha(a).setDepth(4.5).setAngle(-14 + i * 3).setScale(1.2, 1);
                r.baseA = a; r.seed = i * 1.7; this.rays.push(r);
            });

            /* ---- mundo jugable ---- */
            let ci = 0;
            // (Phaser no descarta lo que queda fuera de cámara: en update solo se dejan visibles los trozos cercanos)
            this.chunks = [];
            for (let x = 0; x < L.width; x += 1024) this.chunks.push(this.add.image(x, 0, 'chunk' + ci++).setOrigin(0).setDepth(10));

            this.solids = L.solids.map(s => {
                const z = this.add.zone(s.x + s.w / 2, s.y + s.h / 2, s.w, s.h);
                this.physics.add.existing(z, true);
                return z;
            });

            // textos de ayuda, oscuros, escritos "en el mundo"
            this.hints = L.hints.map(h => this.smokeText(h.x, h.y, h.text, {
                fontFamily: '"Cormorant Garamond", Georgia, serif', fontStyle: 'italic', fontSize: '30px'
            }).setAlpha(0));

            this.createPlayer();
            this.createHazards();
            this.createStory();
            this.createNight();
            this.createAtmosphere();
            this.createInput();
            this.createUI();
            this.createPanel();

            /* ---- cámara y post-procesado (filtros de Phaser 4) ---- */
            const cam = this.cameras.main;
            cam.setZoom(1);
            cam.setBounds(0, 0, L.width, L.height);
            cam.startFollow(this.player, true, 0.075, 0.075, 0, CAM_OY);
            cam.setDeadzone(80, 60);
            cam.setBackgroundColor('#000000');
            if (!params.has('nofx')) try { this.grade = cam.filters.internal.addColorMatrix(); }       // gradación de color (filtro de Phaser 4)
            catch (e) { console.warn('Filtros no disponibles', e); }

            if (DEBUG) this.physics.world.createDebugGraphic();

            if (this.skipTitle) this.beginPlay(true);
            else { this.createRoom(); this.showTitle(); }
            cam.fadeIn(1800, 0, 0, 0);
            // ?epilogo: empezar directamente en la habitación del final (para probar)
            if (params.has('epilogo')) this.time.delayedCall(50, () => { this.whiteout.setAlpha(1); this.startEpilogue(); });
            window.__umbral = this;      // útil para pruebas automáticas
        }

        /* ------------------------------------------------------------ */
        createAtmosphere() {
            // partículas de polvo flotando en la luz
            this.motes = [];
            for (let i = 0; i < 55; i++) {
                const m = this.add.image(0, 0, 'mote').setBlendMode(Phaser.BlendModes.ADD).setDepth(15)
                    .setScale(0.3 + Math.random() * 0.6);
                m.ox = Math.random() * (VIEW_W + 200); m.oy = Math.random() * VIEW_H;
                m.sf = 0.85 + Math.random() * 0.4; m.seed = Math.random() * 100; m.baseA = 0.15 + Math.random() * 0.35;
                m.setScrollFactor(0); this.motes.push(m);
            }
            // primer plano desenfocado (más rápido que la cámara)
            this.fg = this.add.tileSprite(0, VIEW_H - 420, VIEW_W, 420, 'fg').setOrigin(0).setScrollFactor(0).setDepth(16).setAlpha(0.95);
            this.fogFront = this.add.tileSprite(0, 0, VIEW_W, VIEW_H, 'fog3').setOrigin(0).setScrollFactor(0).setDepth(14).setAlpha(0.18);
            cropTileSprite(this.fg); this.fogFront.y = cropTileSprite(this.fogFront);       // solo la franja con algo dibujado

            // grano de película y parpadeo de proyector
            this.grain = this.add.tileSprite(0, 0, VIEW_W, VIEW_H, 'grain').setOrigin(0).setScrollFactor(0).setDepth(40).setAlpha(0.07);
            this.vignetteImg = this.add.image(0, 0, 'vignette').setOrigin(0).setScrollFactor(0).setDepth(39);
            this.flicker = this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x000000).setOrigin(0).setScrollFactor(0).setDepth(41).setAlpha(0);

            // luz final
            const E = LEVEL.ending;
            this.endGlow = this.add.image(E.x, E.y, 'glow').setScale(7).setBlendMode(Phaser.BlendModes.ADD).setDepth(13).setAlpha(0.2);
            this.whiteout = this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0xffffff).setOrigin(0).setScrollFactor(0).setDepth(45).setAlpha(0);

            // emisores de partículas
            this.dustFx = this.add.particles(0, 0, 'dust', {
                emitting: false, lifespan: 700, speed: { min: 15, max: 70 }, angle: { min: 190, max: 350 },
                scale: { start: 0.6, end: 2.2 }, alpha: { start: 0.45, end: 0 }, gravityY: -20
            }).setDepth(12);
            this.shardFx = this.add.particles(0, 0, 'shard', {
                emitting: false, lifespan: 1800, speed: { min: 90, max: 380 }, angle: { min: 200, max: 340 },
                scale: { min: 0.5, max: 1.6 }, rotate: { min: 0, max: 360 }, gravityY: 1100
            }).setDepth(12);
            this.bubbleFx = this.add.particles(0, 0, 'mote', {
                emitting: false, lifespan: 900, speed: { min: 20, max: 60 }, angle: { min: 250, max: 290 },
                scale: { start: 0.5, end: 0.1 }, alpha: { start: 0.6, end: 0 }, gravityY: -120
            }).setDepth(13);
            this.splashFx = this.add.particles(0, 0, 'mote', {
                emitting: false, lifespan: 700, speed: { min: 80, max: 260 }, angle: { min: 230, max: 310 },
                scale: { start: 0.7, end: 0.2 }, alpha: { start: 0.5, end: 0 }, gravityY: 900
            }).setDepth(13);
        }

        shake(ms, amt) { if (!REDUCED_MOTION) this.cameras.main.shake(ms, amt); }

        setTouchMode(on) {
            if (this.isTouch === on) return;
            this.isTouch = inputTouch = on;
            const showUI = on && ['play', 'epilogue', 'cocoon'].includes(this.state);
            this.touchUI.forEach(o => o.setVisible(showUI));
            if (this.subtitle && this.state === 'title') {
                this.subtitle.setText(on ? 'toca para empezar' : 'pulsa cualquier tecla');
            }
            if (this.cocoonHint) {
                this.cocoonHint.setText(on ? 'toca ↑ para liberarte' : 'salta para liberarte');
            }
        }

        createInput() {
            const kb = this.input.keyboard;
            this.keys = kb.addKeys({
                left: 'LEFT', right: 'RIGHT', up: 'UP', down: 'DOWN', space: 'SPACE',
                a: 'A', d: 'D', w: 'W', r: 'R', m: 'M', esc: 'ESC'
            });
            kb.on('keydown-M', () => this.toast(SFX.toggleMute() ? 'sonido apagado' : 'sonido encendido'));
            kb.on('keydown-R', () => { if (this.state === 'play' && !this.panelOpen) this.kill('restart'); });
            kb.on('keydown', e => {
                if (!['KeyV', 'KeyF', 'KeyM', 'Escape'].includes(e.code)) this.setTouchMode(false);
                if (this.panelOpen || e.code === 'KeyV' || e.code === 'KeyF' || e.code === 'Escape') return;
                this.anyInput();
            });
            kb.on('keydown-F', () => {                              // pantalla completa (útil dentro del iframe de itch.io)
                const sc = this.scale;
                if (sc.isFullscreen) sc.stopFullscreen(); else sc.startFullscreen();
            });
            // un toque sobre un botón de la interfaz (p. ej. el icono de volumen) no cuenta como "empezar"
            // E / Enter (o un toque en la mitad de arriba): completar el recuerdo o pasar a la siguiente página
            const recall = () => { if (!this.panelOpen) this.memoryAction(); };
            kb.on('keydown-E', recall);
            kb.on('keydown-ENTER', recall);
            this.input.on('pointerdown', (p, over) => {
                if (p.event && p.event.pointerType === 'touch') this.setTouchMode(true);
                if (this.panelOpen || (over && over.length)) return;
                if (p.y < VIEW_H * 0.45 && this.memoryAction()) return;
                this.anyInput();
            });
            kb.on('keydown-V', () => this.togglePanel());
            kb.on('keydown-ESC', () => { if (this.panelOpen) this.togglePanel(); });
            kb.on('keydown-UP', () => this.panelKey(0, -1));
            kb.on('keydown-W', () => this.panelKey(0, -1));
            kb.on('keydown-DOWN', () => this.panelKey(0, 1));
            kb.on('keydown-S', () => this.panelKey(0, 1));
            kb.on('keydown-LEFT', () => this.panelKey(-1, 0));
            kb.on('keydown-A', () => this.panelKey(-1, 0));
            kb.on('keydown-RIGHT', () => this.panelKey(1, 0));
            kb.on('keydown-D', () => this.panelKey(1, 0));
            this.input.addPointer(2);

            // controles táctiles (se crean una vez y se muestran solo en modo táctil)
            this.touch = { left: false, right: false, jump: false };
            this.isTouch = inputTouch;
            this.touchUI = [];
            const mk = (x, y, label) => {
                const c = this.add.circle(x, y, 58, 0xffffff, 0.08).setScrollFactor(0).setDepth(50).setStrokeStyle(2, 0xffffff, 0.25);
                const t = this.add.text(x, y, label, { fontFamily: 'Georgia, serif', fontSize: '34px', color: '#ffffff' })
                    .setOrigin(0.5).setAlpha(0.4).setScrollFactor(0).setDepth(51);
                this.touchUI.push(c, t);
            };
            mk(110, VIEW_H - 100, '←'); mk(250, VIEW_H - 100, '→'); mk(VIEW_W - 120, VIEW_H - 100, '↑');
            // botón «…» para seguir recordando: encima del salto, solo aparece cuando hay un recuerdo que continuar
            const bx = VIEW_W - 120, by = VIEW_H - 250;
            const bc = this.add.circle(bx, by, 44, 0xffffff, 0.1).setScrollFactor(0).setDepth(50)
                .setStrokeStyle(2, 0xffffff, 0.5).setAlpha(0).setInteractive();
            const bt = this.add.text(bx, by - 8, '…', { fontFamily: 'Georgia, serif', fontSize: '42px', color: '#ffffff' })
                .setOrigin(0.5).setScrollFactor(0).setDepth(51).setAlpha(0);
            bc.on('pointerdown', () => { if (this.actBtnOn && !this.panelOpen) this.memoryAction(); });
            this.actBtn = { c: bc, t: bt, x: bx, y: by, r: 60 };
            this.touchUI.push(bc, bt);
            this.touchUI.forEach(o => o.setVisible(false));
        }

        readTouch() {
            const t = { left: false, right: false, jump: false };
            if (!this.isTouch) return t;
            this.input.manager.pointers.forEach(p => {
                if (!p.isDown) return;
                const x = p.x, y = p.y;                     // coordenadas de pantalla del juego
                if (y < VIEW_H * 0.45) return;
                const B = this.actBtn;                      // el botón «…» no hace saltar
                if (B && this.actBtnOn && Math.hypot(x - B.x, y - B.y) < B.r) return;
                if (x < 180) t.left = true;
                else if (x < 360) t.right = true;
                else if (x > VIEW_W - 300) t.jump = true;
            });
            return t;
        }

        createUI() {
            const serif = '"Cormorant Garamond", Georgia, serif';
            this.title = this.add.text(VIEW_W / 2, VIEW_H * 0.3, 'UMBRAL', {
                fontFamily: serif, fontSize: '132px', fontStyle: '300', color: '#d4d4d4'
            }).setOrigin(0.5).setScrollFactor(0).setDepth(30).setLetterSpacing(38).setAlpha(0);
            this.subtitle = this.add.text(VIEW_W / 2, VIEW_H * 0.3 + 92, this.isTouch ? 'toca para empezar' : 'pulsa cualquier tecla', {
                fontFamily: serif, fontSize: '26px', fontStyle: 'italic', color: '#b8b8b8'
            }).setOrigin(0.5).setScrollFactor(0).setDepth(30).setAlpha(0);
            this.credits = this.add.text(VIEW_W - 28, VIEW_H - 24, 'E  recordar     M  silencio     V  volumen     F  pantalla completa     R  reintentar', {
                fontFamily: serif, fontSize: '18px', color: '#8a8a8a'
            }).setOrigin(1, 1).setScrollFactor(0).setDepth(30).setAlpha(0);
            this.toastText = this.add.text(28, VIEW_H - 24, '', {
                fontFamily: serif, fontSize: '20px', fontStyle: 'italic', color: '#ddd'
            }).setOrigin(0, 1).setScrollFactor(0).setDepth(52).setAlpha(0);
        }

        toast(msg) {
            this.toastText.setText(msg).setAlpha(1);
            this.tweens.killTweensOf(this.toastText);
            this.tweens.add({ targets: this.toastText, alpha: 0, delay: 1200, duration: 800 });
        }

        showTitle() {
            this.wake = 0;                              // 0 = tumbado, 1 = de pie
            this.tweens.add({ targets: this.title, alpha: 0.9, duration: 3000, delay: 1200 });
            this.tweens.add({ targets: this.subtitle, alpha: 0.75, duration: 2000, delay: 3200 });
            this.tweens.add({ targets: this.credits, alpha: 0.6, duration: 2000, delay: 3600 });
            this.cameras.main.setFollowOffset(-260, CAM_OY);
        }

        anyInput() {
            SFX.init();
            // si se entró sin pasar por la habitación (p. ej. con ?x=), la música arranca con la primera tecla
            if (!SFX.musicPlaying() && ['play', 'waking', 'dead', 'cocoon', 'grabbed', 'epiWake', 'epilogue'].includes(this.state))
                SFX.playMusic({ volume: MUSIC.forest.vol, fade: 2, restart: true });
            if (this.state === 'title' && this.t > 0.6) {
                // el soundtrack es "la realidad": suena en la habitación y se apaga al adentrarse en el bosque
                SFX.playMusic({ volume: MUSIC.room.vol, fade: 1.5, restart: true });
                this.startRoomIntro();
            } else if (this.state === 'intro' && !this.monoFading && this.monoIdx >= 0 && this.monoIdx < MONOLOGUE.length && this.t - this.monoShownAt > 0.35) {
                // primero se completa la línea; la siguiente tecla pasa a la otra
                const t = this.monoText;
                if (t && t.text && !t.revealed) { this.tweens.killTweensOf(t); t.setAlpha(0.9); t.complete(); }
                else this.nextMono();
            } else if (this.state === 'credits' && !this.creditsReady) {
                if (this.creditPage >= 0 && this.t - this.creditPageAt > 1.5) this.nextCreditPage();   // adelantar una pantalla
            } else if (this.state === 'credits' && this.creditsReady) {
                this.state = 'leaving';
                SFX.stopMusic(1.2);
                SFX.resetAmbience();
                this.cameras.main.fadeOut(1200, 0, 0, 0);
                this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({ skipTitle: false }));
            }
        }

        beginPlay(instant) {
            this.state = 'waking';
            this.tweens.killTweensOf([this.title, this.subtitle, this.credits]);
            this.tweens.add({ targets: [this.title, this.subtitle, this.credits], alpha: 0, duration: instant ? 1 : 1400 });
            this.tweens.add({
                targets: this, wake: 1, duration: instant ? 1 : 1700, delay: instant ? 0 : 500, ease: 'Sine.easeInOut',
                onComplete: () => { this.state = 'play'; if (this.isTouch) this.touchUI.forEach(o => o.setVisible(true)); }
            });
            this.tweens.add({ targets: this.cameras.main.followOffset, x: 0, y: CAM_OY, duration: 3000, ease: 'Sine.easeInOut' });
            if (instant) this.wake = 1;
        }

        /* =================================================================
         * 2b. LA HABITACIÓN
         *   El juego empieza de noche en el cuarto del niño, con el soundtrack.
         *   Al pulsar una tecla se tumba y "se hunde": las paredes se estiran
         *   como troncos, todo se oscurece, la niebla sube y aparece tumbado
         *   en el bosque. El bastón del abuelo brilla en la esquina, pero el
         *   niño no se lo lleva.
         * ================================================================= */
        createRoom() {
            const A = ART, R = A.ROOM, B = A.BED, C = A.CANE;
            const room = this.room = this.add.container(VIEW_W * 0.42, VIEW_H * 0.7)
                .setScrollFactor(0).setDepth(25).setScale(ROOM_ZOOM);
            const bg = this.add.image(0, R.floor, 'roomBg').setScale(0.5)
                .setOrigin(R.ox / R.w, (R.oy + R.floor) / R.h);              // origen en el suelo: al estirarse crece hacia arriba
            const winGlow = this.add.image(-200, -160, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(1.7).setAlpha(0.22);
            const bed = this.add.image(0, 0, 'roomBed').setScale(0.5).setOrigin(B.ox / B.w, B.oy / B.h);
            const kid = this.add.graphics();
            // el palo del abuelo apoyado en la esquina: versión apagada debajo y encendida encima
            const caneOff = this.add.image(178, R.floor, 'caneDark').setScale(0.5).setOrigin(C.ox / C.w, C.oy / C.h).setRotation(-0.12);
            const cane = this.add.image(178, R.floor, 'cane').setScale(0.5).setOrigin(C.ox / C.w, C.oy / C.h).setRotation(-0.12);
            const caneGlow = this.add.image(173, -18, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(0.5).setAlpha(0);
            const fog = this.add.image(0, 160, 'fog2').setScale(0.5).setAlpha(0);
            const dark = this.add.rectangle(-3000, -2000, 6000, 4000, 0x000000).setOrigin(0).setAlpha(0);
            room.add([bg, winGlow, bed, kid, caneOff, cane, caneGlow, fog, dark]);
            this.roomParts = { bg, winGlow, bed, kid, cane, caneGlow, fog, dark };
            this.roomPose = 0;                  // 0 = sentado, 1 = tumbado
            this.roomCaneGlow = 1;              // 1 = su brillo débil normal, 0 = apagado
            this.caneFlick = 1; this.caneDying = false;
            this.roomActive = true;
            this.roomCover = true;              // la habitación tapa toda la pantalla (ver applyRoomCover)
        }

        /**
         * Rendimiento: mientras la habitación ocupa toda la pantalla (título y monólogo), el bosque que hay
         * detrás no se ve en absoluto (comprobado píxel a píxel), pero se dibujaba entero: cielo, 7 capas,
         * niebla, primer plano... Se le dice a la cámara que lo ignore hasta que la habitación empieza a hundirse.
         */
        applyRoomCover() {
            const on = !!this.roomCover, id = this.cameras.main.id;
            if (!on && !this.roomCoverOn) return;
            for (const o of this.sys.displayList.list) {
                if (on && o.depth < 25) o.cameraFilter |= id;
                else if (o.cameraFilter & id) o.cameraFilter &= ~id;
            }
            this.roomCoverOn = on;
        }

        startRoomIntro() {
            this.state = 'intro';
            this.tweens.killTweensOf([this.title, this.subtitle, this.credits]);
            this.tweens.add({ targets: [this.title, this.subtitle, this.credits], alpha: 0, duration: 1400 });

            // el reloj marca el tiempo mientras piensa
            this.clockN = 0;
            this.clockEv = this.time.addEvent({ delay: 1000, loop: true, callback: () => SFX.clock(this.clockN++ % 2 === 1) });

            this.monoText = this.smokeText(VIEW_W / 2, VIEW_H * 0.27, '', {
                fontFamily: '"Cormorant Garamond", Georgia, serif', fontStyle: 'italic', fontSize: '32px', color: '#d2d2d2', align: 'center'
            }).setOrigin(0.5).setScrollFactor(0).setDepth(30).setAlpha(0);
            this.monoIdx = -1;
            this.monoFading = false;
            this.monoShownAt = 0;
            this.time.delayedCall(1300, () => this.nextMono());
        }

        /** Muestra la siguiente línea del monólogo; al terminar, el niño se tumba y se hunde. */
        nextMono() {
            if (this.monoTimer) this.monoTimer.remove();
            this.monoIdx++;
            this.monoShownAt = this.t;
            const t = this.monoText;
            this.tweens.killTweensOf(t);
            if (this.monoIdx >= MONOLOGUE.length) {
                this.monoFading = false;
                this.tweens.add({ targets: t, alpha: 0, duration: 600 });
                this.startSink();
                return;
            }
            const text = MONOLOGUE[this.monoIdx];
            const lines = text.split('\n').length;
            const show = () => {
                this.monoFading = false;
                t.setText(text, true);
                this.monoShownAt = this.t;
                this.tweens.add({ targets: t, alpha: 0.9, duration: 900 });
                this.monoTimer = this.time.delayedCall(2600 + text.length * 50 + (lines - 1) * 700, () => this.nextMono());
            };
            if (t.alpha > 0.05) {
                this.monoFading = true;
                this.tweens.add({ targets: t, alpha: 0, duration: 450, onComplete: show });
            } else show();
        }

        startSink() {
            const P = this.roomParts, room = this.room, tw = (cfg) => this.tweens.add(cfg);
            this.monoIdx = MONOLOGUE.length;

            // el reloj se va quedando sin cuerda
            if (this.clockEv) this.clockEv.remove();
            [0.4, 1.5, 2.8, 4.4].forEach((s, i) => this.time.delayedCall(s * 1000, () => SFX.clock(i % 2 === 1)));

            // se tumba en la cama, y piensa una última cosa
            tw({ targets: this, roomPose: 1, duration: 1900, delay: 300, ease: 'Sine.easeInOut' });
            this.time.delayedCall(900, () => {
                const t = this.monoText;
                t.setText(MONO_SINK);
                tw({ targets: t, alpha: 0.75, duration: 1200, onComplete: () => tw({ targets: t, alpha: 0, duration: 1600, delay: 1500 }) });
            });

            // mientras se tumba, la luz del palo empieza a fallar… y se apaga. Se queda en la habitación.
            this.time.delayedCall(1300, () => {
                this.caneDying = true;
                tw({ targets: this, roomCaneGlow: 0, duration: 2600, ease: 'Cubic.easeIn' });
            });

            // se hunde
            this.time.delayedCall(3200, () => {
                this.roomCover = false; this.applyRoomCover();      // desde aquí el bosque empieza a verse
                const cam = this.cameras.main, b = this.player.body;
                // posición en pantalla del niño tumbado en el bosque, para que la habitación "caiga" justo ahí
                const tx = b.center.x - cam.scrollX - 33, ty = b.bottom - cam.scrollY - 10;
                tw({ targets: room, scale: 1, x: tx, y: ty, duration: 4600, ease: 'Sine.easeInOut' });
                tw({ targets: P.bg, scaleY: 0.85, duration: 4600, ease: 'Sine.easeIn' });   // las paredes se estiran como troncos
                tw({ targets: [P.bed, P.kid], y: 18, duration: 3600, ease: 'Sine.easeIn' });
                tw({ targets: P.dark, alpha: 0.6, duration: 3800 });
                tw({ targets: P.fog, alpha: 0.65, y: -40, duration: 4200, ease: 'Sine.easeOut' });
                tw({ targets: P.winGlow, alpha: 0.03, duration: 3000 });
            });
            this.time.delayedCall(5500, () => {
                tw({ targets: room, alpha: 0, duration: 2600, ease: 'Sine.easeIn', onComplete: () => {
                    room.destroy(); this.room = null; this.roomActive = false;
                    if (this.monoText) { this.monoText.destroy(); this.monoText = null; }
                    this.beginPlay(false);
                } });
            });
        }

        updateRoom(dt) {
            const P = this.roomParts;
            // parpadeo: casi siempre encendido y débil, con caídas cortas al azar (más seguidas cuando se está apagando)
            const dipChance = this.caneDying ? 0.16 : 0.025;
            const target = Math.random() < dipChance ? Math.random() * 0.25 : 0.8 + 0.2 * Math.sin(this.t * 2.3);
            this.caneFlick = lerp(this.caneFlick, target, target < this.caneFlick ? 0.6 : 0.12);
            const k = this.roomCaneGlow * this.caneFlick;
            P.caneGlow.setAlpha(0.13 * k);
            P.cane.setAlpha(clamp(0.25 + 0.6 * k, 0, 1) * (this.roomCaneGlow > 0.02 ? 1 : 0));
            this.drawRoomKid(P.kid, this.roomPose);
        }

        /** El niño en la habitación: sentado al borde de la cama, cabizbajo → tumbado y encogido. */
        drawRoomKid(g, k) {
            g.clear();
            const e = k, br = Math.sin(this.t * 1.7) * 0.7 * (1 - k * 0.6);          // respiración
            const J = {};
            Object.keys(ROOM_SIT).forEach(n => {
                const a = ROOM_SIT[n], b = ROOM_LIE[n];
                J[n] = [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
            });
            ['neck', 'head', 'elbow', 'hand', 'elbow2', 'hand2'].forEach(n => { J[n][1] += br; });
            const th = lerp(-0.45, 1.5, e);                    // giro de la cabeza
            const cs = Math.cos(th), sn = Math.sin(th);
            const H = (x, y) => [J.head[0] + (-x) * cs - y * sn, J.head[1] + (-x) * sn + y * cs];   // mira a la izquierda
            const C = 0x020202;
            const limb = (a, b, w) => { g.lineStyle(w, C, 1); g.lineBetween(a[0], a[1], b[0], b[1]); g.fillStyle(C, 1); g.fillCircle(b[0], b[1], w / 2); };

            // pierna y brazo de atrás
            limb(J.hip, J.knee2, 5.5); limb(J.knee2, J.foot2, 5);
            limb(J.neck, J.elbow2, 4); limb(J.elbow2, J.hand2, 3.6);
            // bufanda
            const s1 = [J.neck[0] + 7, J.neck[1] + 5 + Math.sin(this.t * 1.3)], s2 = [s1[0] + 6, s1[1] + 8 - e * 6];
            limb(J.neck, s1, 4.5); limb(s1, s2, 3);
            // torso
            const dx = J.neck[0] - J.hip[0], dy = J.neck[1] - J.hip[1], d = Math.hypot(dx, dy) || 1;
            const nx = -dy / d, ny = dx / d;
            g.fillStyle(C, 1);
            g.fillPoints([
                { x: J.hip[0] + nx * 7, y: J.hip[1] + ny * 7 }, { x: J.neck[0] + nx * 4.5, y: J.neck[1] + ny * 4.5 },
                { x: J.neck[0] - nx * 4.5, y: J.neck[1] - ny * 4.5 }, { x: J.hip[0] - nx * 6.5, y: J.hip[1] - ny * 6.5 }
            ], true);
            // cabeza con capucha
            g.fillCircle(J.head[0], J.head[1], 10.5);
            const h1 = H(-5, -9), h2 = H(-19, 4), h3 = H(-3, 9), nose = H(10.5, 1);
            g.fillTriangle(h1[0], h1[1], h2[0], h2[1], h3[0], h3[1]);
            g.fillCircle(nose[0], nose[1], 2);
            // pierna y brazo de delante
            limb(J.hip, J.knee, 5.5); limb(J.knee, J.foot, 5);
            limb(J.neck, J.elbow, 4); limb(J.elbow, J.hand, 3.6);
        }

        /* =================================================================
         * 2c. LA HISTORIA: el palo del abuelo y los recuerdos
         * ================================================================= */
        createStory() {
            const L = LEVEL, St = L.stick, C = ART.CANE;
            const serif = '"Cormorant Garamond", Georgia, serif';
            this.hasStick = START_X !== null && START_X > St.x;
            this.stickGlow = this.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(12.2).setScale(0.35).setAlpha(0).setVisible(false);

            // el palo clavado en el suelo, brillando
            this.stickGround = this.add.image(St.x, St.y + 8, 'cane').setOrigin(C.ox / C.w, C.oy / C.h)
                .setScale(0.42).setRotation(0.16).setDepth(11).setVisible(!this.hasStick);
            this.stickGroundGlow = this.add.image(St.x + 5, St.y - 40, 'glow').setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(11.5).setScale(0.9).setAlpha(0).setVisible(!this.hasStick);

            // recuerdos: cada uno se cuenta por páginas (ver LEVEL.memories)
            this.memories = L.memories.map(m => {
                const o = { ...m, seen: false, read: false, page: 0, pin: 0, still: 0, vis: 0, tx: m.x };
                if (m.bush) {
                    const big = m.bush === 'big';
                    o.bushImg = this.add.image(m.x, m.y + 6, big ? 'brambleBig' : 'bramble').setOrigin(0.5, 1).setDepth(9.5);
                    o.bushGlow = this.add.image(m.x, m.y - (big ? 70 : 32), 'glow').setBlendMode(Phaser.BlendModes.ADD)
                        .setDepth(9.6).setScale(big ? 2.2 : 1.1).setAlpha(0);
                }
                o.txt = this.smokeText(m.x, m.y - 190, m.pages[0], { fontSize: '30px' }).setAlpha(0);
                return o;
            });
            // objetos que abren un recuerdo vivido: brillan muy poco hasta que se viven
            this.vignettes = (L.vignettes || []).map(v => ({
                ...v, lived: false,
                img: v.bush ? this.add.image(v.x, v.y + 6, 'brambleBig').setOrigin(0.5, 1).setDepth(9.5) : this.add.image(v.x, v.y + (v.light || v.buzz ? -2 : 6), v.img || 'fence').setOrigin(0.5, 1).setScale(v.light ? 0.75 : v.buzz ? 0.9 : 0.5)
                    .setDepth(v.light || v.buzz ? 16.5 : 9.5).setBlendMode(v.light ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL),   // las huellas, sobre la hierba y la oscuridad
                glow: this.add.image(v.x, v.y - (v.bush ? 70 : v.light || v.buzz ? 10 : 40), 'glow').setBlendMode(Phaser.BlendModes.ADD)
                    .setDepth(v.light || v.buzz ? 16.4 : 9.6).setScale(v.bush ? 2.2 : v.light || v.buzz ? 1.6 : 1.3, v.light || v.buzz ? 0.6 : (v.bush ? 2.2 : 1.3)).setAlpha(0),
                intro: VIGNETTES[v.key].intro ? this.smokeText(v.x, v.y - v.top, VIGNETTES[v.key].intro, { fontSize: '30px' }).setAlpha(0) : null
            }));
            this.nearVignette = null;
            this.thoughts = [];              // pensamientos que nacen de lo que hace el jugador
            this.activeMem = null;           // el recuerdo que se está leyendo (solo uno a la vez)
            this.memQueue = [];              // los que llegaron mientras se leía otro: esperan su turno, en orden
            this.memGap = READ_GAP;          // segundos desde que el último texto terminó de leerse
            this.saidThought = {};
            this.storyPrev = this.state;
            // indicador discreto: «E · seguir recordando»
            this.memPrompt = this.add.text(0, 0, '', {
                fontFamily: serif, fontStyle: 'italic', fontSize: '19px', color: '#f0f0f0',
                stroke: 'rgba(0,0,0,0.85)', strokeThickness: 4
            }).setOrigin(0.5).setDepth(14.72).setAlpha(0).setLetterSpacing(1);
            // el texto del indicador se elige al mostrarlo: aquí todavía no se sabe si la pantalla es táctil
            this.memPromptTxt = () => this.isTouch ? 'toca  …  para seguir recordando' : 'E  ·  seguir recordando';
            this.musicSwell = 0;
        }

        /** Segundos que una página se queda en pantalla después de condensarse. */
        readTime(s) { return READ_BASE + s.replace(/\s+/g, ' ').length * READ_PER_CHAR; }

        /** Muestra la página `i` de un recuerdo (o pensamiento). */
        memShow(m, i) {
            m.page = i;
            m.txt.setText(m.pages[i]);
            m.pin = this.readTime(m.pages[i]);
            m.still = 0;
            if (i > 0) SFX.memoryPage();
        }

        /** Entrar en un recuerdo vivido: el bosque se funde en blanco y se pausa. */
        startVignette(v) {
            this.state = 'memory';
            this.nearVignette = null;
            if (this.activeMem) { this.activeMem.vis = 0; this.activeMem.txt.setAlpha(0); this.activeMem = null; }
            this.memGap = READ_GAP;
            this.memPrompt.setAlpha(0);
            if (v.intro) v.intro.setAlpha(0);
            this.player.body.setVelocity(0, 0);
            this.touchUI.forEach(o => o.setVisible(false));
            SFX.memory(false);
            const cam = this.cameras.main;
            cam.fadeOut(900, 246, 246, 242);
            cam.once('camerafadeoutcomplete', () => {
                this.scene.pause();
                // Una escena en pausa se sigue dibujando. El recuerdo la tapa entera (empieza en blanco y tiene
                // su propio cielo), así que se oculta mientras dura: se ahorra dibujar el bosque dos veces.
                this.scene.setVisible(false);
                this.scene.launch('Recuerdo', { key: v.key, isTouch: this.isTouch, onEnd: (ran, completed) => this.endVignette(v, ran, completed) });
            });
        }

        /** Volver del recuerdo. Si se salió corriendo, el niño sigue corriendo en el bosque (y la roca cae detrás). */
        endVignette(v, ran, completed = true) {
            this.scene.resume();
            this.scene.setVisible(true);
            if (completed) v.lived = true;
            const b = this.player.body;
            b.reset(v.x + (ran ? 60 : 0), v.y - 31);
            if (ran) { b.setVelocityX(P.speed); this.facing = 1; }
            this.scarf.forEach(s => { s.x = s.px = b.center.x; s.y = s.py = b.center.y - 20; });
            this.state = 'play';
            if (this.isTouch) this.touchUI.forEach(o => o.setVisible(true));
            const cam = this.cameras.main;
            cam.resetFX();
            cam.fadeIn(ran ? 500 : 1100, 246, 246, 242);
            if (completed && THOUGHTS[v.key]) this.thought(v.key);
        }

        /**
         * Un pensamiento que nace de una acción (levantarse, salir del capullo…). Una sola vez cada uno.
         * No interrumpe: entra en la cola y aparece junto al niño cuando le toca.
         */
        thought(key) {
            if (this.saidThought[key] || !THOUGHTS[key]) return;
            this.saidThought[key] = true;
            this.memQueue.push({ x: 0, tx: 0, y: 560, pages: [THOUGHTS[key]], thought: true, seen: true, read: false, page: 0, pin: 0, still: 0, vis: 0 });
        }

        /** Empieza a leerse un recuerdo (o pensamiento) que estaba esperando su turno. */
        memStart(m) {
            m.queued = false;
            m.seen = true;
            if (m.thought) {                     // el pensamiento nace donde está el niño ahora
                const px = this.player.body.center.x;
                m.x = m.tx = px;
                m.txt = this.smokeText(px, 370, m.pages[0], { fontSize: '28px' }).setAlpha(0);
                this.thoughts.push(m);
            }
            this.memShow(m, 0);
            if (m.thought) m.pin *= 0.75;           // un pensamiento pasa más rápido que un recuerdo
            this.activeMem = m;
            this.memGap = 0;
            if (m.bushGlow) {
                this.tweens.add({ targets: m.bushGlow, alpha: 0.45, duration: 900, yoyo: true, hold: 600,
                    onComplete: () => { if (!m.read) this.tweens.add({ targets: m.bushGlow, alpha: 0.14, duration: 1200 }); } });
            }
            if (!m.stick) SFX.memory(!!m.dark);
        }

        /**
         * E / Enter / clic o toque en la parte de arriba: si el texto aún se está condensando,
         * se completa al instante; si ya se lee, pasa a la siguiente página; en la última, se despide.
         * Devuelve true si había un recuerdo que atender.
         */
        memoryAction() {
            if (this.nearVignette && this.state === 'play') { this.startVignette(this.nearVignette); return true; }
            const m = this.activeMem;
            if (!m || m.vis < 0.2 || !(this.state === 'play' || this.state === 'ending')) return false;
            if (!m.txt.revealed) { m.txt.complete(); return true; }
            if (m.page < m.pages.length - 1) { this.memShow(m, m.page + 1); return true; }
            m.read = true;
            m.pin = Math.min(m.pin, 0.5);
            return true;
        }

        /**
         * La música no se apaga nunca en el bosque: cambia de "lugar".
         * Lejana y apagada en el bosque, se abre junto a los recuerdos,
         * casi desaparece cerca de la araña y vuelve completa en el final.
         */
        updateMusic(dt) {
            if (!['waking', 'play', 'grabbed', 'cocoon', 'dead'].includes(this.state)) return;
            if (this.state === 'dead') return;                      // al morir ya se oye "tapada" (SFX.muffle)
            const M = MUSIC, px = this.player.body.center.x, S = LEVEL.spider;
            const mixT = (A, B, k) => ({ vol: lerp(A.vol, B.vol, k), cutoff: A.cutoff * Math.pow(B.cutoff / A.cutoff, k) });

            // antes de encontrar el palo: la habitación se va quedando lejos a medida que se adentra
            let cur = this.hasStick ? M.forest : mixT(M.room, M.forest, clamp((px - 520) / 500, 0, 0.8));

            // junto a un recuerdo ya visto, la música se abre (o se cierra, si el recuerdo es oscuro)
            let best = null, bestK = 0;
            this.memories.forEach(m => {
                if (!m.seen) return;
                const k = clamp(1 - (Math.abs(px - m.x) - 120) / 220, 0, 1);
                if (k > bestK) { bestK = k; best = m; }
            });
            if (best) cur = mixT(cur, best.dark ? M.dread : best.music ? M.big : M.memory, bestK * (best.dark ? 0.6 : 1));

            // al recoger el palo, un momento en que suena más cerca
            this.musicSwell = Math.max(0, this.musicSwell - dt / 9);
            if (this.musicSwell > 0) cur = mixT(cur, M.big, this.musicSwell);

            // la araña: los pensamientos más oscuros la tapan casi del todo
            const sp = this.sp, spiderNear = sp && sp.mode !== 'gone' && px > S.huntFrom - 250 && px < S.cocoonTrigger + 300;
            this.dread = lerp(this.dread || 0, spiderNear || this.state === 'cocoon' || this.state === 'grabbed' ? 1 : 0, Math.min(1, dt * 1.5));
            if (this.dread > 0.01) cur = mixT(cur, M.dread, this.dread);

            // la niebla y el ciclo: cada vuelta suena más lejos; en la luz, vuelve
            if (this.fogK > 0.01) cur = mixT(cur, M.fog, this.fogK * 0.85);
            if (this.loopK > 0.01) {
                const L = this.loopBroken ? M.memory : { vol: Math.max(0.3, M.loop.vol - 0.03 * this.loopN), cutoff: Math.max(700, M.loop.cutoff - 60 * this.loopN) };
                cur = mixT(cur, L, this.loopK);
            }
            if (this.loopProgress > 0.01) cur = mixT(cur, M.big, this.loopProgress);

            SFX.setMusic(cur.vol, cur.cutoff);
        }

        updateStory(dt) {
            const b = this.player.body, px = b.center.x, St = LEVEL.stick;
            const alive = this.state === 'play' || this.state === 'ending';

            // el palo esperando en el suelo
            if (!this.hasStick) {
                const pulse = 0.85 + 0.15 * Math.sin(this.t * 2.2) - (Math.random() < 0.02 ? 0.3 : 0);
                this.stickGroundGlow.setAlpha(0.32 * pulse);
                if (this.state === 'play' && this.onGround && Math.abs(px - St.x) < 26) this.pickStick();
            }

            // pensamientos que nacen de lo que acaba de pasar
            if (this.storyPrev !== this.state) {
                if (this.storyPrev === 'cocoon' && this.state === 'play') this.thought('cocoon');
                this.storyPrev = this.state;
            }

            // un recuerdo despierta al pasar cerca con el palo en la mano
            // objetos que abren un recuerdo: cerca de ellos aparece «E · recordar»
            this.nearVignette = null;
            for (const v of this.vignettes) {
                v.glow.setAlpha(v.lived ? 0 : (0.16 + 0.08 * Math.sin(this.t * 2)) * (this.hasStick ? 1 : 0.4));
                if (v.buzz && !v.lived && v.img) {                // vibra a ratos, como si alguien llamara
                    const d = Math.abs(px - v.x), on = d < 500 && (this.t % 3.2) < 1.1;
                    v.img.x = v.x + (on ? Math.sin(this.t * 70) * 1.5 : 0);
                    if (on && !v.buzzing && this.state === 'play') SFX.buzz(clamp(1 - d / 500, 0.2, 1));
                    v.buzzing = on;
                }
                if (!v.lived && this.state === 'play' && this.hasStick && this.onGround && Math.abs(px - v.x) < 75) this.nearVignette = v;
                if (v.intro) {                       // la invitación aparece al acercarse, antes de poder recordar
                    const show = !v.lived && this.state === 'play' && this.hasStick && Math.abs(px - v.x) < 230;
                    v.intro.setAlpha(lerp(v.intro.alpha, show ? 0.88 : 0, 1 - Math.exp(-dt * (show ? 2.5 : 6))));
                }
            }
            // un recuerdo despierta al pasar cerca: no interrumpe al que se está leyendo, se pone en la cola
            for (const m of this.memories) {
                if (m.seen || m.queued || !alive || !this.hasStick) continue;
                if (Math.abs(px - m.x) >= 150) continue;
                m.queued = true;
                this.memQueue.push(m);
            }

            // cerca de un objeto que abre un recuerdo, los demás textos se apartan (y esperan)
            let hush = false;
            for (const v of this.vignettes) if (!v.lived && v.intro && Math.abs(px - v.x) < 230) { hush = true; break; }

            // solo se lee uno a la vez: el activo, mientras le quede tiempo de lectura o el niño siga cerca
            const Q = this.memQueue, S = LEVEL.spider, LP = LEVEL.loop, ls = this.loopSmoke;
            const danger = (!this.spiderWounded && !this.spiderSkipped && px > S.huntFrom - 60 && px < S.barrierX + 40)
                || (!this.loopBroken && px > LP.a - 40 && px < LP.wallX) || (!!ls && ls.alpha > 0.08);
            let act = this.activeMem;
            if (act && (!alive || hush || danger || (act.pin <= 0 && (act.thought || Math.abs(px - act.x) > 270)))) act = null;
            const reading = !!act && act.pin > 0;
            this.memGap = reading ? 0 : this.memGap + dt;

            // el siguiente de la cola, cuando el anterior ya se leyó y pasó un respiro
            // (si el niño ya pasó de largo, el recuerdo se desliza hasta el borde de la pantalla, como siempre)
            // ningún texto nuevo mientras las patas de la araña atacan, ni dentro del ciclo (que tiene sus propias
            // palabras), ni junto a un objeto que invita a recordar: espera a que el camino se calme
            if (Q.length && alive && !danger && !hush && this.memGap >= READ_GAP) {
                act = Q.shift();
                this.memStart(act);
            }
            // si hay otro esperando y el niño sigue avanzando, el que se lee no se alarga: una vez leído, deja paso.
            // Así nada se pierde, pero tampoco se queda atrás cuando se corre sin parar.
            if (reading && Q.length && Math.abs(this.player.body.velocity.x) > 120 && act.txt.revealed) act.pin = Math.min(act.pin, 1.4);

            // si no se lee ninguno, el recuerdo ya visto más cercano (como un eco)
            if (!act && !hush && !danger && alive) {
                let best = 270;
                for (const m of this.memories) { const d = Math.abs(px - m.x); if (m.seen && d < best) { best = d; act = m; } }
            }
            this.activeMem = act;

            const canRead = alive && this.state !== 'credits';
            const cam = this.cameras.main, lo = cam.scrollX + 340, hi = cam.scrollX + VIEW_W - 340;
            for (const m of this.memories) this.updateMemory(m, act, px, dt, canRead, lo, hi);
            for (let i = this.thoughts.length - 1; i >= 0; i--) {
                const o = this.thoughts[i];
                this.updateMemory(o, act, px, dt, canRead, lo, hi);
                if (o !== act && o.vis < 0.01) { o.txt.destroy(); this.thoughts.splice(i, 1); }
            }

            // el indicador discreto, debajo del texto, cuando queda más por recordar
            const p = this.memPrompt;
            const nv = this.nearVignette;
            const showP = !!nv || (!!act && canRead && act.vis > 0.35 && act.txt.revealed && act.page < act.pages.length - 1);
            if (nv) p.setText(this.isTouch ? 'toca  …  para recordar' : 'E  ·  recordar').setPosition(nv.x, nv.y - nv.top + 45);
            else if (showP) {
                p.setText(this.memPromptTxt())
                    .setPosition(act.tx, act.txt.y + act.txt.lines.length * act.txt.lineH / 2 + 30);
            }
            p.setAlpha(lerp(p.alpha, showP ? 0.5 + 0.18 * Math.sin(this.t * 2.4) : 0, 1 - Math.exp(-dt * 8)));

            // en el celular, el botón «…» aparece mientras haya algo que completar o una página más
            const B = this.actBtn;
            if (B) {
                const on = !!nv || (!!act && canRead && act.vis > 0.35 && (!act.txt.revealed || act.page < act.pages.length - 1));
                this.actBtnOn = on;
                const a = lerp(B.c.alpha, on ? 1 : 0, 1 - Math.exp(-dt * 8));
                const pulse = on ? 1 + 0.06 * Math.sin(this.t * 3) : 1;
                const z = this.cameras.main.zoom || 1;
                B.c.setAlpha(a); B.t.setAlpha(a * 0.9);
                B.c.setScale(pulse * (B.c.baseSX ?? 1) / z);
            }
        }

        /** Un recuerdo o pensamiento: tiempo de lectura, página siguiente, posición en pantalla y opacidad. */
        updateMemory(m, act, px, dt, canRead, lo, hi) {
            const isAct = m === act && canRead, last = m.page >= m.pages.length - 1;
            if (isAct && m.txt.revealed) {
                m.pin -= dt;
                // quedarse quieto junto al recuerdo también lo hace avanzar: detenerse es recordar
                const still = this.onGround && Math.abs(this.player.body.velocity.x) < 12 && Math.abs(px - m.x) < 270;
                m.still = still && !last ? m.still + dt : 0;
                if (still && !last) m.pin = Math.max(m.pin, 0.25);
                if (m.still > Math.min(this.readTime(m.pages[m.page]) * 0.45, 2.0) + READ_STILL) this.memShow(m, m.page + 1);
                else if (last && m.pin <= 0) m.read = true;
            }
            if (m.read && m.bushGlow && !m.glowDone) {
                m.glowDone = true;
                this.tweens.add({ targets: m.bushGlow, alpha: 0.05, duration: 2000 });
            }
            // mientras se lee, el texto no se queda atrás: se desliza hasta el borde de la pantalla
            const target = m.thought ? px : isAct && m.pin > 0 ? clamp(m.x, lo, hi) : (m.vis > 0.02 && !isAct ? m.tx : m.x);
            m.tx = lerp(m.tx, target, 1 - Math.exp(-dt * 5));
            m.txt.setPosition(m.tx);
            const want = !isAct ? 0 : m.pin > 0 ? 0.9 : m.read ? 0.42 : 0.72;
            m.vis = lerp(m.vis, want, 1 - Math.exp(-dt * (want > m.vis ? 2.2 : 5)));
            m.txt.setAlpha(m.vis);
            // en la niebla los recuerdos se deshacen de lejos y se enfocan al acercarse (pero se pueden leer)
            m.txt.blurK = m.blur ? clamp((Math.abs(px - m.x) - 40) / 210, 0, 1) * (isAct && m.pin > 0 ? 0.3 : 0.7) : 0.1;
        }

        pickStick() {
            this.hasStick = true;
            const St = LEVEL.stick;
            this.stickGround.setVisible(false);
            this.tweens.add({ targets: this.stickGroundGlow, alpha: 0.9, scale: 2.4, duration: 450, yoyo: true,
                onComplete: () => this.stickGroundGlow.setVisible(false) });
            this.dustFx.explode(6, St.x, St.y);
            this.cameras.main.flash(500, 40, 40, 40);
            SFX.checkpoint();
            this.musicSwell = 1;
        }

        /* =================================================================
         * 2d. LA NIEBLA Y EL CICLO
         *   Niebla: todo se oscurece; solo la luz del palo deja ver las
         *   trampas, los fosos y las raíces. Los recuerdos llegan como humo.
         *   Ciclo: el camino se repite detrás de una muralla de espinas, y
         *   una sombra con su forma lo sigue cada vez más cerca. Cuando ya
         *   lo ha pensado todo (LOOP_TEXTS), el palo parpadea en la luz:
         *   si se queda quieto, la sombra lo alcanza y se vuelve su sombra
         *   en el suelo. No desaparece, pero ya no lo define. La muralla cae.
         * ================================================================= */

        smokeText(x, y, text, style) { return new SmokeText(this, x, y, text, style); }

        createNight() {
            const LP = LEVEL.loop;
            // la escena se reutiliza al reiniciar (scene.restart): todo el estado de la noche empieza de cero
            this.darkA = 0; this.fogK = 0; this.loopK = 0;
            this.merging = false; this.mergeEv = null; this.blinking = false; this.lightHum = false;
            this.stickBlink = false; this.stickBoost = 0; this.dread = 0;

            // oscuridad: el círculo de luz (imagen con un agujero suave) y cuatro bandas negras alrededor
            // que tapan lo que la imagen no alcanza (jugador en un foso, cámara contra el borde, temblores).
            // Se crean una sola vez y se reutilizan cada fotograma.
            this.darkImg = this.add.image(0, 0, 'darkness').setScrollFactor(0).setDepth(14.5).setAlpha(0).setVisible(false);
            this.darkBands = [0, 1, 2, 3].map(() => this.add.rectangle(0, 0, 1, 1, 0x000000).setOrigin(0)
                .setScrollFactor(0).setDepth(14.5).setAlpha(0).setVisible(false));

            // raíces
            this.rootG = this.add.graphics().setDepth(11.2);
            this.roots = LEVEL.roots.map(r => ({ ...r, phase: 'idle', t: 0, h: 0 }));

            // el ciclo
            this.loopN = 0; this.loopBroken = false; this.stillT = 0; this.loopProgress = 0; this.loopFade = 1;
            this.loopRay = this.add.image(LP.spot, -80, 'ray').setOrigin(0.5, 0).setScale(0.5, 0.8)
                .setBlendMode(Phaser.BlendModes.ADD).setDepth(14.6).setAlpha(0);
            // la luz a la que tiene que ir: un haz ancho y suave detrás del rayo, un halo que respira,
            // un charco de luz en el suelo y motas que suben. Todo encima de la oscuridad (14.5).
            const ADD = Phaser.BlendModes.ADD;
            this.loopRayWide = this.add.image(LP.spot, -80, 'ray').setOrigin(0.5, 0).setScale(1.1, 0.8)
                .setBlendMode(ADD).setDepth(14.56).setAlpha(0);
            this.loopHalo = this.add.image(LP.spot, 430, 'glow').setScale(3.4).setBlendMode(ADD).setDepth(14.55).setAlpha(0);
            this.loopPool = this.add.image(LP.spot, 560, 'glow').setScale(2.4, 0.42).setBlendMode(ADD).setDepth(14.62).setAlpha(0);
            this.loopMotes = this.add.particles(0, 0, 'mote', {
                emitting: false, x: { min: LP.spot - 55, max: LP.spot + 55 }, y: { min: 470, max: 565 },
                lifespan: { min: 2200, max: 3600 }, speedY: { min: -38, max: -16 }, speedX: { min: -6, max: 6 },
                scale: { start: 0.9, end: 0.2 }, alpha: { start: 0.7, end: 0 }, frequency: 120, blendMode: 'ADD'
            }).setDepth(14.64);
            this.loopLight = 0; this.gateK = 0;
            this.loopWalls = [
                this.add.image(LP.wallX, 568, 'brambleBig').setOrigin(0.5, 1).setScale(1.1, 3.4).setDepth(11),
                this.add.image(LP.wallX + 70, 568, 'brambleBig').setOrigin(0.5, 1).setScale(0.9, 2.7).setDepth(11).setFlipX(true)
            ];
            const wz = this.add.zone(LP.wallX + 20, 260, 70, 600);
            this.physics.add.existing(wz, true);
            this.loopWallCol = this.physics.add.collider(this.player, wz);
            this.loopSmoke = this.smokeText(LP.a + 330, 360, '', { fontSize: '30px' }).setAlpha(0);

            // la sombra: tiene su forma, lo sigue y deja un rastro de humo
            this.shade = { x: LP.a - 500, active: false, merged: false, a: 0 };
            this.shadeImg = this.add.image(0, 0, 'shadowKid').setOrigin(0.5, 1).setDepth(14.8).setAlpha(0);
            this.shadeFx = this.add.particles(0, 0, 'shadeBlob', {
                emitting: false, lifespan: 1400, speedY: { min: -40, max: -15 }, speedX: { min: -12, max: 12 },
                scale: { start: 0.25, end: 0.7 }, alpha: { start: 0.35, end: 0 }, frequency: 90
            }).setDepth(14.75);
            this.groundShade = this.add.image(0, 0, 'shadeBlob').setDepth(11.9).setAlpha(0);   // su sombra en el suelo, al final
        }

        resetRoots() { this.roots.forEach(r => { r.phase = 'idle'; r.t = 0; r.h = 0; }); }

        /** Coloca la oscuridad: el agujero de luz centrado en (cx, cy) en pantalla y las cuatro bandas
         *  que cubren el resto de la vista con un margen, para que nunca quede una franja iluminada.
         *  Los bordes caen en píxeles enteros y las piezas se tocan sin solaparse: con alfa < 1 un
         *  solape se vería como una línea más oscura. */
        placeDarkness(cx, cy, radius, a) {
            const d = this.darkImg, on = a > 0.01;
            d.setVisible(on);
            for (let i = 0; i < 4; i++) this.darkBands[i].setVisible(false);
            if (!on) return;
            const s = radius / 150, hw = Math.round(d.width * s / 2), hh = Math.round(d.height * s / 2);
            const x0 = Math.round(cx) - hw, y0 = Math.round(cy) - hh, x1 = x0 + 2 * hw, y1 = y0 + 2 * hh;
            d.setPosition(x0 + hw, y0 + hh).setDisplaySize(2 * hw, 2 * hh).setAlpha(a);
            const M = 80, L = -M, T = -M, R = VIEW_W + M, B = VIEW_H + M;      // margen para los temblores
            const l = clamp(x0, L, R), r = clamp(x1, L, R), t = clamp(y0, T, B), b = clamp(y1, T, B);
            this.darkBand(0, L, T, R - L, t - T, a);        // arriba
            this.darkBand(1, L, b, R - L, B - b, a);        // abajo
            this.darkBand(2, L, t, l - L, b - t, a);        // izquierda
            this.darkBand(3, r, t, R - r, b - t, a);        // derecha
        }

        darkBand(i, x, y, w, h, a) {
            if (w > 0 && h > 0) this.darkBands[i].setPosition(x, y).setScale(w, h).setAlpha(a).setVisible(true);
        }

        updateNight(dt) {
            const b = this.player.body, px = b.center.x, F = LEVEL.fog, LP = LEVEL.loop;
            const alive = this.state === 'play';
            const ramp = (x, a, c) => clamp((x - a) / (c - a), 0, 1);

            /* ---- oscuridad: solo se ve lo que alumbra el palo ---- */
            this.fogK = ramp(px, F.from, F.from + 260) * (1 - ramp(px, F.to - 220, F.to));
            this.loopK = ramp(px, LP.a - 160, LP.a) * (1 - ramp(px, LP.wallX + 40, LP.wallX + 260));
            // en el ciclo la exposición baja más: así la luz a la que tiene que ir se ve por contraste
            const gateOpen = this.loopN >= LOOP_TEXTS.length - 1;          // ya lo pensó todo
            this.gateK = lerp(this.gateK, gateOpen && !this.loopBroken ? 1 : 0, Math.min(1, dt * 1.2));
            const loopLevel = Math.min(0.9 + 0.04 * this.gateK, 0.6 + 0.07 * this.loopN) * this.loopFade;
            const target = Math.max(this.fogK * 0.95, this.loopK * loopLevel);
            this.darkA = lerp(this.darkA, target, Math.min(1, dt * 3));
            const cam = this.cameras.main;
            const flick = 1 + Math.sin(this.t * 2.3) * 0.04 + (Math.random() < 0.03 ? -0.12 : 0);
            const radius = lerp(230, 300 - 40 * this.gateK, this.loopK) * flick * (1 + this.loopProgress * 0.6);
            this.placeDarkness(b.center.x - cam.scrollX, b.center.y - 12 - cam.scrollY, radius, this.darkA);

            /* ---- raíces que brotan del suelo ---- */
            const g = this.rootG; g.clear();
            this.roots.forEach(r => {
                r.t += dt;
                if (r.phase === 'idle') {
                    if (alive && px > r.x - 160 && px < r.x + r.w / 2 + 10) { r.phase = 'warn'; r.t = 0; SFX.rootWarn(); }
                } else if (r.phase === 'warn') {
                    if (Math.random() < 0.3) this.dustFx.explode(1, r.x + (Math.random() - 0.5) * r.w, r.y);
                    if (r.t > 0.55) {
                        r.phase = 'up'; r.t = 0; SFX.rootBurst();
                        this.shake(160, 0.006);
                        this.dustFx.explode(14, r.x, r.y);
                    }
                } else if (r.phase === 'up') {
                    r.h = Math.min(100, r.h + dt * 1500);
                    if (r.t > 1.1) { r.phase = 'down'; r.t = 0; }
                } else if (r.phase === 'down') {
                    r.h = Math.max(0, r.h - dt * 190);
                    if (r.h <= 0) { r.phase = 'rest'; r.t = 0; }
                } else if (r.phase === 'rest' && r.t > 0.9) r.phase = 'idle';

                if (alive && r.h > 25 && Math.abs(px - r.x) < r.w / 2 + 6 && b.bottom > r.y - r.h + 8) this.kill('roots');
                this.drawRoot(g, r);
            });

            /* ---- el ciclo ---- */
            const nearLight = Math.abs(px - LP.spot) < 60;
            this.stickBlink = !this.loopBroken && gateOpen && nearLight && this.loopK > 0.5;
            if (this.merging && this.state === 'dead') this.cancelMerge();    // murió (o reinició) mientras la sombra llegaba
            if (!this.loopBroken && !this.merging) {
                // el parpadeo no pisa otro fundido en curso (p. ej. el de reaparecer): espera a que termine
                if (alive && px > LP.b && !this.blinking && !cam.fadeEffect.isRunning) this.loopTeleport();
                const still = alive && gateOpen && this.onGround && nearLight && Math.abs(b.velocity.x) < 15;
                this.stillT = still ? this.stillT + dt : Math.max(0, this.stillT - dt * 1.5);
                this.loopProgress = clamp(this.stillT / LP.needed, 0, 1);
                if (still && this.stillT > 0.15 && !this.lightHum) { this.lightHum = true; SFX.checkpoint(); }
                if (!still && this.stillT <= 0) this.lightHum = false;
                if (this.loopProgress >= 1) this.mergeShade();
            } else if (this.loopBroken) this.loopProgress = Math.max(0, this.loopProgress - dt * 0.4);
            this.stickBoost = Math.max(this.fogK * 0.5, this.loopProgress, this.stickBlink ? 0.35 : 0);

            // la luz del sitio: tenue y creciendo cada vuelta; cuando ya lo pensó todo, llama
            const base = gateOpen ? 0.8 : Math.min(0.5, 0.22 + 0.07 * this.loopN);
            const lightT = this.loopBroken ? 0 : (base + this.loopProgress * 0.5) * clamp(this.loopK * 1.5, 0, 1);
            this.loopLight = lerp(this.loopLight, lightT, Math.min(1, dt * 2.5));
            const L = this.loopLight, breath = 0.5 + 0.5 * Math.sin(this.t * 1.4);
            const pulse = 0.85 + 0.15 * Math.sin(this.t * 1.7);
            this.loopRay.setAlpha(Math.min(1, L * pulse)).setScale(0.5 + 0.12 * this.gateK + 0.1 * this.loopProgress, 0.8);
            this.loopRayWide.setAlpha(L * (0.22 + 0.18 * this.gateK) * (0.9 + 0.1 * breath));
            this.loopHalo.setAlpha(L * (0.12 + 0.22 * this.gateK + 0.2 * this.loopProgress) * (0.75 + 0.25 * breath))
                .setScale(3.2 + 0.4 * breath + 0.8 * this.loopProgress);
            this.loopPool.setAlpha(Math.min(0.85, L * (0.35 + 0.35 * this.gateK + 0.3 * this.loopProgress) * (0.85 + 0.15 * breath)))
                .setScale(2.4 + 0.6 * this.loopProgress, 0.42 + 0.06 * breath);
            const moteOn = L > 0.25 && !this.loopBroken;
            if (moteOn !== this.loopMotes.emitting) { if (moteOn) this.loopMotes.start(); else this.loopMotes.stop(); }
            this.loopMotes.frequency = gateOpen ? 70 - 40 * this.loopProgress : 160;

            /* ---- la sombra ---- */
            this.updateShade(dt, px, gateOpen);

            /* ---- lo que piensa en el ciclo ---- */
            const o = this.loopSmoke;
            const showLoop = this.loopBroken ? Math.abs(px - o.anchorX) < 360 && px < LP.wallX + 40
                : this.loopN > 0 && px > LP.a - 50 && px < LP.b + 50;
            const loopLo = cam.scrollX + 340, loopHi = cam.scrollX + VIEW_W - 340;
            if (showLoop && o.text) {
                const targetX = clamp(o.anchorX ?? o.x, loopLo, loopHi);
                o.setPosition(lerp(o.x, targetX, 1 - Math.exp(-dt * 5)), o.y);
            }
            const fadeRate = showLoop && o.text ? 2.6 : 5.5;
            o.setAlpha(lerp(o.alpha, showLoop && o.text ? 0.9 : 0, 1 - Math.exp(-dt * fadeRate)));
            o.blurK = this.loopBroken ? 0.1 : 0.3;
        }

        updateShade(dt, px, gateOpen) {
            const S = this.shade, LP = LEVEL.loop, img = this.shadeImg;
            if (S.merged) {
                // ya es su sombra: alargada en el suelo, a sus pies, desvaneciéndose poco a poco
                this.groundShade.setPosition(px - 26, 562).setAlpha(Math.max(0, this.groundShade.alpha - dt * 0.05));
                img.setAlpha(0); this.shadeFx.stop();
                return;
            }
            S.active = this.loopN > 0 && this.loopK > 0.3 && !this.loopBroken;
            // cada vuelta más cerca; cuando se queda quieto en la luz, llega hasta él
            const D = Math.max(120, 420 - 75 * (this.loopN - 1)) * (1 - this.loopProgress);
            const tx = px - D - 8;
            if (this.merging) S.x = lerp(S.x, px - 4, Math.min(1, dt * 3));
            else S.x = lerp(S.x, tx, Math.min(1, dt * (S.x < tx - 400 ? 6 : 1.6)));
            S.a = lerp(S.a, S.active || this.merging ? 0.95 : 0, Math.min(1, dt * 2));
            const bob = Math.sin(this.t * 2.1) * 2;
            img.setPosition(S.x, 562 + bob).setAlpha(S.a).setFlipX(false).setScale(1, 1 + Math.sin(this.t * 1.3) * 0.02);
            this.shadeFx.setPosition(S.x, 500);
            if (S.a > 0.3 && !this.shadeFx.emitting) this.shadeFx.start();
            if (S.a <= 0.3 && this.shadeFx.emitting) this.shadeFx.stop();
        }

        /** La sombra lo alcanza… y se vuelve su sombra en el suelo. Entonces el ciclo se rompe. */
        mergeShade() {
            if (this.merging) return;
            this.merging = true;
            SFX.blink();
            this.mergeEv = this.time.delayedCall(1300, () => {
                this.mergeEv = null;
                if (!this.merging) return;
                if (this.state !== 'play') { this.cancelMerge(); return; }
                const S = this.shade;
                S.merged = true;
                const px = this.player.body.center.x;
                this.groundShade.setPosition(px - 26, 562).setScale(2.6, 0.32).setAlpha(0.7);
                this.shadeFx.explode(18, px, 520);
                this.merging = false;
                this.breakLoop();
            });
        }

        /** Si muere (o reinicia) mientras la sombra lo alcanza, el ciclo sigue: tendrá que volver a quedarse quieto. */
        cancelMerge() {
            if (this.mergeEv) { this.mergeEv.remove(false); this.mergeEv = null; }
            this.merging = false; this.stillT = 0; this.loopProgress = 0; this.lightHum = false;
        }

        drawRoot(g, r) {
            const cam = this.cameras.main;
            if (r.x < cam.scrollX - 200 || r.x > cam.scrollX + VIEW_W + 200) return;
            const C = 0x030303, n = 5;
            if (r.phase === 'warn') {
                // la tierra se agrieta y asoman las puntas
                for (let i = 0; i < n; i++) {
                    const x = r.x - r.w / 2 + (i + 0.5) * r.w / n, tip = 5 + Math.abs(Math.sin(this.t * 38 + i)) * 5;
                    g.fillStyle(C, 1); g.fillTriangle(x - 3, r.y + 1, x + 3, r.y + 1, x + Math.sin(i) * 2, r.y - tip);
                }
            }
            if (r.h <= 0) return;
            for (let i = 0; i < n; i++) {
                const x0 = r.x - r.w / 2 + (i + 0.5) * r.w / n;
                const hh = r.h * (0.6 + 0.4 * Math.abs(Math.sin(i * 2.7 + r.x)));
                const lean = Math.sin(i * 1.9 + r.x) * 16;
                const x1 = x0 + lean, y1 = r.y - hh;
                this.taper(g, x0, r.y + 4, x1, y1, 9, 1.2, C);
                for (let k = 1; k < 4; k++) {                      // espinas
                    const t = k / 4, x = lerp(x0, x1, t), y = lerp(r.y, y1, t), s = k % 2 ? 1 : -1;
                    g.fillStyle(C, 1); g.fillTriangle(x - 2, y, x + 2, y, x + s * 8, y - 5);
                }
            }
        }

        /** El camino se repite: un parpadeo y vuelves al principio del tramo. */
        loopTeleport() {
            const LP = LEVEL.loop, D = LP.b - LP.a, cam = this.cameras.main;
            this.blinking = true;
            SFX.blink();
            cam.fadeOut(170, 0, 0, 0);
            cam.once('camerafadeoutcomplete', () => {
                if (!this.blinking) return;                     // la escena se reinició entretanto
                this.blinking = false;
                if (this.state === 'play') {                    // si murió durante el parpadeo, de él se encarga respawn()
                    const b = this.player.body, vx = b.velocity.x, vy = b.velocity.y;
                    b.reset(b.center.x - D, b.center.y);
                    b.setVelocity(vx, vy);
                    cam.scrollX -= D;
                    this.scarf.forEach(s => { s.x -= D; s.px -= D; });
                    this.shade.x -= D;
                    this.loopN++;
                    this.loopSmoke.anchorX = LP.a + 330;
                    this.loopSmoke.setText(LOOP_TEXTS[Math.min(this.loopN, LOOP_TEXTS.length - 1)], true)
                        .setPosition(LP.a + 330, 360).setAlpha(0);
                }
                cam.fadeIn(360, 0, 0, 0);
            });
        }

        /** El ciclo se rompe: la muralla cae. La oscuridad se aclara, pero no del todo. */
        breakLoop() {
            const LP = LEVEL.loop;
            this.loopBroken = true;
            this.loopWallCol.active = false;
            this.loopWalls.forEach((w, i) => this.tweens.add({
                targets: w, alpha: 0, scaleY: w.scaleY * 0.25, duration: 1600, delay: i * 200, ease: 'Quad.easeIn'
            }));
            this.shardFx.explode(30, LP.wallX, 470);
            this.dustFx.explode(30, LP.wallX, 560);
            SFX.breakFree();
            this.cameras.main.flash(1000, 200, 200, 200);
            this.shake(500, 0.006);
            this.tweens.add({ targets: this, loopFade: 0.45, duration: 2600, ease: 'Sine.easeInOut' });
            this.musicSwell = 1;
            const lx = this.player.body.center.x + 40;
            this.loopSmoke.anchorX = lx;
            this.loopSmoke.setText(LOOP_BREAK, true).setPosition(lx, 350).setAlpha(0);
        }

        /* =================================================================
         * 3. PERSONAJE
         * ================================================================= */
        createPlayer() {
            const cp = START_X !== null
                ? { x: START_X, y: this.groundAt(START_X) }
                : LEVEL.checkpoints[0];
            this.checkpoint = LEVEL.checkpoints.reduce((best, c) => (c.x <= cp.x + 1 ? c : best), LEVEL.checkpoints[0]);
            if (START_X !== null) this.checkpoint = { x: cp.x, y: cp.y };

            const p = this.player = this.add.zone(cp.x, cp.y - 30, 24, 60);
            this.physics.add.existing(p);
            p.body.setMaxVelocity(900, 1100);
            p.body.setSize(24, 60);
            this.physics.add.collider(p, this.solids);

            this.pg = this.add.graphics().setDepth(12);         // dibujo del personaje
            this.facing = 1;
            this.phase = 0;
            this.wake = 1;
            this.lastGround = -1; this.lastJumpPress = -1;
            this.wasOnGround = true; this.prevVy = 0;
            this.pushing = false;
            this.scarf = [];
            for (let i = 0; i < 9; i++) this.scarf.push({ x: cp.x, y: cp.y - 48, px: cp.x, py: cp.y - 48 });
            this.scarfK = 1;
            // contorno del torso y sus puntos ya transformados: se reutilizan cada fotograma
            this.torsoShape = [[-6.5, 2], [7, 2], [4.5, -19], [-4.5, -19]];
            this.torsoPts = this.torsoShape.map(() => ({ x: 0, y: 0 }));
            // cámara: pequeño adelanto hacia donde corre y suavizado independiente de los Hz
            this.camLook = 0; this.camLookSet = null; this.camLerpSet = null;
        }

        groundAt(x) {
            let best = LEVEL.height;
            for (const s of LEVEL.solids) if (!s.invisible && x >= s.x && x <= s.x + s.w && s.y < best) best = s.y;
            return best;
        }

        updatePlayer(dt) {
            const b = this.player.body, k = this.keys;
            const tch = this.readTouch();
            if (this.state === 'grabbed' || this.state === 'cocoon') {
                this.onGround = b.blocked.down || b.touching.down;
                this.pushing = false; this.pushBlend = 0;
                if (this.state === 'cocoon') this.updateCocoon(dt, tch);
                else b.setVelocityX(0);
                return;
            }
            const canMove = this.state === 'play' || this.state === 'epilogue';
            const left = canMove && (k.left.isDown || k.a.isDown || tch.left);
            const right = canMove && (k.right.isDown || k.d.isDown || tch.right);
            const jumpHeld = canMove && (k.up.isDown || k.w.isDown || k.space.isDown || tch.jump);
            const jumpPressed = jumpHeld && !this.jumpHeldPrev;
            this.jumpHeldPrev = jumpHeld;

            const onGround = b.blocked.down || b.touching.down;
            if (onGround) this.lastGround = this.t;
            if (jumpPressed) this.lastJumpPress = this.t;

            let dir = (right ? 1 : 0) - (left ? 1 : 0);
            if (this.state === 'ending' || this.state === 'outro') dir = this.endWalk || 0;
            if (dir) this.facing = dir;

            // caja: empujar
            const box = this.box;
            const nearBox = box && Math.abs(b.bottom - box.body.bottom) < 6 &&
                Math.abs((b.center.x + dir * 13) - box.x) < 40 + 2 && Math.sign(box.x - b.center.x) === dir;
            const contact = dir > 0 ? b.touching.right || b.blocked.right : b.touching.left || b.blocked.left;
            if (contact && nearBox) this.pushGrace = 0.18; else this.pushGrace = (this.pushGrace || 0) - dt;
            this.pushing = onGround && dir !== 0 && nearBox && (contact || this.pushGrace > 0);
            const maxSpeed = this.pushing ? P.pushSpeed : (this.state === 'ending' || this.state === 'outro' ? 110 : P.speed);

            const target = dir * maxSpeed;
            const acc = onGround ? P.accelGround : P.accelAir;
            const vx = b.velocity.x;
            b.setVelocityX(vx < target ? Math.min(vx + acc * dt, target) : Math.max(vx - acc * dt, target));

            if (box) {
                const boxBlocked = this.pushing && (dir > 0 ? box.body.blocked.right : box.body.blocked.left);
                this.boxBlocked = boxBlocked;
                if (this.pushing && !boxBlocked) {
                    // empuje con ritmo: la caja avanza a tirones, siguiendo cada paso
                    const effort = 0.45 + 0.95 * Math.max(0, Math.sin(this.phase * 2));
                    const v = dir * P.pushSpeed * effort * clamp(this.pushBlend * 1.5, 0, 1);
                    box.body.setVelocityX(v);
                    b.setVelocityX(v);
                    this.boxDust = (this.boxDust || 0) + dt * effort;
                    if (this.boxDust > 0.12) {
                        this.boxDust = 0;
                        this.dustFx.explode(1, box.x - dir * 38, box.body.bottom - 2);
                    }
                } else box.body.setVelocityX(0);
                const moving = Math.abs(box.body.velocity.x) > 5 && box.body.blocked.down;
                SFX.loop('scrape', this.loopCfg.scrape);
                SFX.setLoop('scrape', moving ? 0.25 + Math.abs(box.body.velocity.x) / P.pushSpeed * 0.6 : 0, 180 + Math.abs(box.body.velocity.x));
                if (this.pushing) {
                    this.effortT = (this.effortT || 0) + dt;
                    if (this.effortT > (boxBlocked ? 1.3 : 1.8)) { this.effortT = 0; SFX.effort(); }
                }
                if (box.y > 590) {
                    box.setPosition(LEVEL.box.x, LEVEL.box.y - 40);
                    box.body.reset(LEVEL.box.x, LEVEL.box.y - 40);
                    this.dustFx.explode(10, LEVEL.box.x, LEVEL.box.y - 10);
                }
            }
            this.pushBlend = lerp(this.pushBlend || 0, this.pushing ? 1 : 0, Math.min(1, dt * 10));

            // salto con "coyote time" y "jump buffer"
            if (canMove && !this.noJump && this.t - this.lastJumpPress < P.buffer && this.t - this.lastGround < P.coyote && b.velocity.y >= -10) {
                b.setVelocityY(-P.jump);
                this.lastJumpPress = -1; this.lastGround = -1;
                SFX.jump();
                this.dustFx.explode(5, b.center.x, b.bottom);
            }
            // salto variable (el freno va por tiempo: a 30 o 144 Hz el salto corto mide lo mismo que a 60)
            if (!jumpHeld && b.velocity.y < -200) b.setVelocityY(b.velocity.y * Math.pow(0.86, dt * 60));

            // aterrizaje
            if (onGround && !this.wasOnGround && this.prevVy > 300) {
                const f = clamp(this.prevVy / 950, 0.2, 1);
                SFX.land(f * (0.9 + Math.random() * 0.2));         // un poco distinto cada vez, para que no suene a máquina
                this.dustFx.explode(4 + (f * 8 | 0), b.center.x, b.bottom);
                if (this.prevVy > 850) this.shake(140, 0.004);
                this.landSquash = f;
            }
            this.wasOnGround = onGround;
            this.prevVy = b.velocity.y;
            this.onGround = onGround;

            // fase de la animación de caminar + pasos
            const spd = Math.abs(b.velocity.x);
            if (onGround && (spd > 30 || (this.pushing && !this.boxBlocked))) {
                const before = Math.floor(this.phase / Math.PI);
                this.phase += dt * Math.max(spd, this.pushing ? 60 : 0) * (this.pushing ? 0.05 : 0.042);
                if (Math.floor(this.phase / Math.PI) !== before) SFX.step(this.standingOnBox() ? 'wood' : 'grass');
            } else if (onGround) {
                this.phase = Math.round(this.phase / Math.PI) * Math.PI + (this.phase % Math.PI) * Math.pow(0.8, dt * 60);
            }
            this.landSquash = Math.max(0, (this.landSquash || 0) - dt * 4);
        }

        standingOnBox() {
            const b = this.player.body, box = this.box;
            return box && Math.abs(b.bottom - box.body.top) < 3 && Math.abs(b.center.x - box.x) < 52;
        }

        /** Bufanda: cadena de puntos con integración Verlet. */
        //   Pensada para pasos de 1/60 s. Para que se mueva igual a cualquier frecuencia de pantalla:
        //   - a 30 Hz (o en un fotograma lento) se dan dos pasos con el ancla a medio camino;
        //   - a 120/144 Hz el paso es más corto: el amortiguado va por tiempo (0.9 cada 1/60 s),
        //     viento y gravedad escalan con k² y hay menos iteraciones de la cuerda por paso.
        //   A 60 Hz es el mismo cálculo de siempre (k ≈ 1, un paso, 5 iteraciones).
        updateScarf(dt, anchorX, anchorY) {
            const s = this.scarf, n = s.length, seg = 5.2;
            const wind = Math.sin(this.t * 1.3) * 0.25 + Math.sin(this.t * 3.7) * 0.1 - 0.05;
            const K = dt * 60, steps = Math.max(1, Math.ceil(K - 0.25)), k = K / steps;
            const keep = Math.pow(0.9, k) * clamp(k / (this.scarfK || k), 0.5, 2), kk = k * k;
            const its = clamp(Math.round(5 * k), 2, 5);
            this.scarfK = k;
            const ax0 = s[0].x, ay0 = s[0].y;
            for (let st = 1; st <= steps; st++) {
                const ax = ax0 + (anchorX - ax0) * st / steps, ay = ay0 + (anchorY - ay0) * st / steps;
                s[0].x = ax; s[0].y = ay;
                for (let i = 1; i < n; i++) {
                    const p = s[i];
                    const vx = (p.x - p.px) * keep, vy = (p.y - p.py) * keep;
                    p.px = p.x; p.py = p.y;
                    p.x += vx + wind * 0.4 * kk; p.y += vy + 0.32 * kk;
                }
                for (let it = 0; it < its; it++) {
                    for (let i = 1; i < n; i++) {
                        const a = s[i - 1], b = s[i];
                        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001;
                        const diff = (d - seg) / d;
                        if (i === 1) { b.x -= dx * diff; b.y -= dy * diff; }
                        else { a.x += dx * diff * 0.5; a.y += dy * diff * 0.5; b.x -= dx * diff * 0.5; b.y -= dy * diff * 0.5; }
                    }
                    s[0].x = ax; s[0].y = ay;
                }
            }
        }

        /** Dibuja al personaje con animación procedural (sin sprites). */
        drawPlayer(dt) {
            const g = this.pg; g.clear();
            if (this.hidePlayer) return;
            const b = this.player.body;
            const f = this.facing;
            const px = b.center.x, py = b.bottom;
            const spd = Math.abs(b.velocity.x);
            const run = this.onGround ? clamp(spd / P.speed, 0, 1) : 0;
            const ph = this.phase;
            const air = !this.onGround && this.state !== 'dead';
            const rising = air && b.velocity.y < 0;

            // rotación global (tumbado al inicio, o desplomado al morir)
            let rot = 0, offY = 0;
            if (this.wake < 1) { const w = 1 - this.wake; rot = f * (Math.PI / 2) * w; offY = -5 * w; }
            if (this.state === 'dead' && this.deathPose) { rot = this.deathPose.rot; offY = this.deathPose.offY; }
            const cr = Math.cos(rot), sr = Math.sin(rot);
            const T = (x, y) => [px + (x * f) * cr - y * sr, py + offY + (x * f) * sr + y * cr];

            const squash = (this.landSquash || 0) * 4;
            const bob = this.onGround ? -Math.abs(Math.sin(ph)) * 2.5 * run + Math.sin(this.t * 2.2) * 0.6 * (1 - run) : 0;
            const pb = this.cocooned ? 0 : (this.pushBlend || 0);          // 0 = normal, 1 = empujando
            const strain = this.boxBlocked && this.pushing;
            const tremble = strain ? Math.sin(this.t * 47) * 0.6 : 0;
            const shift = -9 * pb;                                          // se aparta un poco para apoyar las manos
            const hip = [shift + tremble * 0.3, -28 + bob * (1 - pb) + squash + 4 * pb];

            // inclinación del torso
            let lean = 0.1 * run;
            if (air) lean = rising ? -0.04 : 0.06;
            lean = lerp(lean, 0.5 + (strain ? 0.06 : 0), pb);
            const neck = [hip[0] + Math.sin(lean) * 19, hip[1] - Math.cos(lean) * 19];
            const headDrop = pb * 2;
            const head = [neck[0] + Math.sin(lean) * lerp(10, 6.5, pb) + 1 - pb, neck[1] - Math.cos(lean) * 10 + headDrop];

            const fk = (base, th, bend) => {
                const knee = [base[0] + Math.sin(th) * 14, base[1] + Math.cos(th) * 14];
                return { knee, foot: [knee[0] + Math.sin(th - bend) * 14.5, knee[1] + Math.cos(th - bend) * 14.5] };
            };
            const mix = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];

            // piernas
            const legs = [0, 1].map(k => {
                let th, bend;
                if (this.cocooned) { th = k ? 0.04 : -0.04; bend = 0.05; }
                else if (air) {
                    if (rising) { th = k ? -0.25 : 0.75; bend = k ? 0.5 : 1.5; }
                    else { th = (k ? -0.15 : 0.3) + Math.sin(this.t * 9 + k * 2) * 0.12; bend = 0.35 + k * 0.2; }
                } else {
                    const a = ph + k * Math.PI;
                    th = Math.sin(a) * 0.72 * run + (k ? -0.04 : 0.04) * (1 - run);
                    bend = (Math.cos(a) > 0 ? Math.cos(a) * 1.15 : 0.12) * run + 0.04;
                }
                const normal = fk(hip, th, bend);
                if (pb < 0.01) return normal;
                // pose de empuje: una pierna estirada atrás clavada en el suelo, la otra adelantada y flexionada
                let u, lift;
                if (strain) { u = k ? 0.05 : 0.85; lift = 0; }
                else { const a = ph * 2 + k * Math.PI; u = (Math.sin(a) + 1) / 2; lift = Math.max(0, Math.cos(a)) * 0.55; }
                const push = fk(hip, -0.62 + 1.08 * u + tremble * 0.01, u * 0.95 + lift);
                return { knee: mix(normal.knee, push.knee, pb), foot: mix(normal.foot, push.foot, pb) };
            });

            // brazos
            const sh = [neck[0] - Math.sin(lean) * 2, neck[1] + 2];
            const ik = (base, tgt, l1, l2) => {                              // IK de dos huesos, codo hacia abajo
                const dx = tgt[0] - base[0], dy = tgt[1] - base[1];
                const d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
                const a = Math.atan2(dy, dx);
                const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
                const ea = a + Math.acos(c);
                const el = [base[0] + Math.cos(ea) * l1, base[1] + Math.sin(ea) * l1];
                return { el, hand: [base[0] + Math.cos(a) * d, base[1] + Math.sin(a) * d] };
            };
            const box = this.box;
            const faceX = box ? (f > 0 ? box.body.left - px : px - box.body.right) : 12;
            const arms = [0, 1].map(k => {
                let a1, a2;
                if (this.cocooned) { a1 = 0.08; a2 = 0.05; }
                else if (air) { a1 = rising ? (k ? -0.6 : 0.9) : (k ? 1.6 : -1.1) + Math.sin(this.t * 8 + k) * 0.2; a2 = 0.5; }
                else { a1 = -Math.sin(ph + k * Math.PI) * 0.75 * run + 0.06 + Math.sin(this.t * 2.2 + k) * 0.03; a2 = 0.35 + 0.4 * run; }
                const el = [sh[0] + Math.sin(a1) * 11, sh[1] + Math.cos(a1) * 11];
                const hand = [el[0] + Math.sin(a1 + a2) * 10, el[1] + Math.cos(a1 + a2) * 10];
                if (pb < 0.01) return { el, hand };
                // manos apoyadas en la cara de la caja (a dos alturas)
                const tgt = [Math.min(faceX, 22) - 0.5, sh[1] + (k ? -1 : 6) + tremble * 0.4];
                const p2 = ik(sh, tgt, 11, 10);
                return { el: mix(el, p2.el, pb), hand: mix(hand, p2.hand, pb) };
            });

            const C = 0x020202;
            const limb = (a, b2, w) => {
                const A = T(a[0], a[1]), B = T(b2[0], b2[1]);
                g.lineStyle(w, C, 1); g.lineBetween(A[0], A[1], B[0], B[1]);
                g.fillStyle(C, 1); this.dot(g, B[0], B[1], w / 2);
            };

            // bufanda (detrás)
            const nW = T(neck[0], neck[1] + 2);
            this.updateScarf(dt, nW[0], nW[1]);
            for (let i = 1; i < this.scarf.length; i++) {
                const a = this.scarf[i - 1], c = this.scarf[i];
                const w = lerp(5, 1.6, i / this.scarf.length);
                g.lineStyle(w, C, 1); g.lineBetween(a.x, a.y, c.x, c.y);
                g.fillStyle(C, 1); this.dot(g, c.x, c.y, w / 2);
            }

            // pierna y brazo de atrás
            limb(hip, legs[1].knee, 5.5); limb(legs[1].knee, legs[1].foot, 5);
            limb(sh, arms[1].el, 4); limb(arms[1].el, arms[1].hand, 3.6);

            // torso (abrigo un poco acampanado)
            const torso = this.torsoPts, sl = Math.sin(lean);
            for (let i = 0; i < 4; i++) {
                const [x, y] = this.torsoShape[i];
                const P2 = T(hip[0] + x + sl * (-y), hip[1] + y);
                torso[i].x = P2[0]; torso[i].y = P2[1];
            }
            g.fillStyle(C, 1);
            g.fillPoints(torso, true);

            // cabeza con capucha (cabeza grande, de niño)
            const H = T(head[0], head[1]);
            this.dot(g, H[0], H[1], 10.5);
            const hood = [T(head[0] - 5, head[1] - 9), T(head[0] - 19, head[1] + 4), T(head[0] - 3, head[1] + 9)];
            g.fillTriangle(hood[0][0], hood[0][1], hood[1][0], hood[1][1], hood[2][0], hood[2][1]);
            const nose = T(head[0] + 10.5, head[1] + 1);
            this.dot(g, nose[0], nose[1], 2);

            // pierna y brazo de delante
            limb(hip, legs[0].knee, 5.5); limb(legs[0].knee, legs[0].foot, 5);
            limb(sh, arms[0].el, 4); limb(arms[0].el, arms[0].hand, 3.6);

            // el palo del abuelo en la mano: se apoya en el suelo al caminar, cuelga en el aire
            const showStick = this.hasStick && !this.cocooned;
            if (showStick) {
                const hd = arms[0].hand;
                const plant = this.onGround && pb < 0.5 && this.state !== 'dead';
                this.stickPlant = lerp(this.stickPlant || 0, plant ? 1 : 0, Math.min(1, dt * 10));
                const bG = [hd[0] + 9 + Math.sin(ph) * 5 * run, -1], bA = [hd[0] + 5, hd[1] + 30];
                const bot = mix(bA, bG, this.stickPlant);
                const dx = hd[0] - bot[0], dy = hd[1] - bot[1], dd = Math.hypot(dx, dy) || 1;
                const top = [hd[0] + dx / dd * 24, hd[1] + dy / dd * 24];
                const A = T(bot[0], bot[1]), B = T(top[0], top[1]);
                g.lineStyle(4.2, C, 1); g.lineBetween(A[0], A[1], B[0], B[1]);
                g.lineStyle(1.6, 0xe6e6e6, 0.95); g.lineBetween(A[0], A[1], B[0], B[1]);
                const M = T(hd[0], hd[1] + 4);
                const boost = this.stickBoost || 0;
                const blink = this.stickBlink ? (Math.sin(this.t * 7) > 0 ? 1.6 : 0.35) : 1;
                this.stickGlow.setPosition(M[0], M[1]).setScale(0.35 * (1 + 1.6 * boost) * (this.stickBlink ? 1.4 : 1))
                    .setAlpha(0.2 * (1 + 2.2 * boost) * blink * (0.85 + 0.15 * Math.sin(this.t * 2.3)));
            }
            if (this.stickGlow) this.stickGlow.setVisible(showStick);

            this.drawCocoon(g);
        }

        /* =================================================================
         * 4. PELIGROS
         * ================================================================= */
        createHazards() {
            const L = LEVEL;
            this.traps = L.traps.map(t => {
                const img = this.add.image(t.x, t.y + 6, 'trapOpen').setOrigin(0.5, 1).setDepth(11);
                return { ...t, img, shut: false };
            });

            // caja empujable (un tope invisible evita que caiga al foso izquierdo y bloquee el camino)
            const box = this.box = this.physics.add.image(L.box.x, L.box.y - 40, 'crate').setDepth(11);
            box.body.pushable = false;
            box.body.setDragX(0);
            box.body.setMaxVelocity(300, 1100);
            this.physics.add.collider(box, this.solids);
            const boxStop = this.add.zone(2365, 440, 10, 220);
            this.physics.add.existing(boxStop, true);
            this.physics.add.collider(box, boxStop);
            this.physics.add.collider(this.player, box);

            // péndulos con maza
            this.ropeG = this.add.graphics().setDepth(11);
            this.pends = L.pendulums.map(pd => ({ ...pd, img: this.add.image(pd.x, 0, 'mace').setDepth(11), ang: 0, w: 0 }));

            // agua (los puntos de la superficie se reutilizan: 51 de la orilla + 2 del fondo)
            this.waterG = this.add.graphics().setDepth(13);
            this.inWater = false;
            this.waterPts = [];
            for (let x = L.water.x; x <= L.water.x + L.water.w; x += 8) this.waterPts.push({ x, y: 0 });
            this.waterN = this.waterPts.length;
            this.waterPts.push({ x: L.water.x + L.water.w, y: L.water.bottom + 20 }, { x: L.water.x, y: L.water.bottom + 20 });

            // objetos que se reutilizan cada fotograma (caja del jugador y ajustes de los sonidos en bucle)
            this.plRect = { x: 0, y: 0, w: 0, h: 0 };
            this.loopCfg = {
                scrape: { freq: 260, q: 1.5, brown: true },
                swing: { freq: 700, q: 0.8 },
                rumble: { freq: 140, q: 0.7, type: 'lowpass', brown: true }
            };

            // roca
            const B = L.boulder;
            this.boulder = { state: 'idle', x: B.startX, y: -200, vx: 0, vy: 0, rot: 0 };
            this.boulderImg = this.add.image(B.startX, -300, 'boulder').setDepth(11);
            this.boulderBridge = null;

            // destello metálico ocasional en las trampas abiertas
            this.traps.forEach(t => {
                t.glint = this.add.image(t.x - 14, t.y - 26, 'mote').setBlendMode(Phaser.BlendModes.ADD).setDepth(11.5).setScale(0.9).setAlpha(0);
                t.glintT = Math.random() * 3;
            });

            this.createSpider();
        }

        resetHazards(cp) {
            this.traps.forEach(t => { if (t.keep) return; t.shut = false; t.img.setTexture('trapOpen').setPosition(t.x, t.y + 6).setRotation(0); });
            this.resetSpider();
            if (this.roots) this.resetRoots();
            if (cp.x < LEVEL.box.x + 200) {
                this.box.setPosition(LEVEL.box.x, LEVEL.box.y - 40);
                this.box.body.reset(LEVEL.box.x, LEVEL.box.y - 40);
            }
            const bo = this.boulder;
            if (bo.state !== 'wedged') {
                bo.state = 'idle'; bo.x = LEVEL.boulder.startX; bo.y = -200; bo.vx = 0; bo.vy = 0;
                this.boulderImg.setPosition(bo.x, -300);
            }
            this.inWater = false;
        }

        updateHazards(dt) {
            const b = this.player.body;
            const pl = this.plRect;
            pl.x = b.left; pl.y = b.top; pl.w = b.width; pl.h = b.height;
            const alive = this.state === 'play' || this.state === 'ending';
            // lo que queda fuera de cámara (con margen) no se dibuja ni se anima
            const cam = this.cameras.main, vx0 = cam.scrollX - 150, vx1 = cam.scrollX + VIEW_W + 150;

            // trampas para osos
            for (const t of this.traps) {
                t.glintT -= dt;
                if (t.glintT < 0) {
                    t.glintT = 2 + Math.random() * 3;
                    if (!t.shut && t.x > vx0 && t.x < vx1) this.tweens.add({ targets: t.glint, alpha: { from: 0, to: 0.9 }, scale: { from: 0.4, to: 1.3 }, duration: 260, yoyo: true });
                }
                if (t.shut || !alive) continue;
                if (Math.abs(b.center.x - t.x) < 20 && b.bottom >= t.y - 6 && b.bottom <= t.y + 4) {
                    t.shut = true; t.img.setTexture('trapShut');
                    SFX.trapSnap();
                    this.shake(180, 0.008);
                    this.kill('trap');
                }
            }

            // fosos con estacas
            if (alive) for (const p of LEVEL.pits) {
                if (p.boulderPit && this.boulder.state === 'wedged') continue;
                if (b.center.x > p.x && b.center.x < p.x + p.w && b.bottom > p.y) this.kill('spikes');
            }
            if (alive && b.top > LEVEL.height) this.kill('spikes');

            // péndulos
            const rg = this.ropeG;
            rg.clear();
            let swingLevel = 0;
            for (const pd of this.pends) {
                const ang = pd.amp * Math.sin(this.t * pd.speed + pd.phase);
                const w = pd.amp * pd.speed * Math.cos(this.t * pd.speed + pd.phase);
                const mx = pd.x + Math.sin(ang) * pd.len, my = pd.py + Math.cos(ang) * pd.len;
                pd.img.setPosition(mx, my).setRotation(-ang * 1.6 + this.t * 0.3);
                // cuerda: pequeña curva para que se vea más orgánica (solo si se ve)
                if (Math.max(pd.x, mx) + 60 > vx0 && Math.min(pd.x, mx) - 60 < vx1) {
                    rg.lineStyle(3, 0x030303, 1);
                    const mxm = (pd.x + mx) / 2 - w * 6, mym = (pd.py + my) / 2;
                    rg.beginPath(); rg.moveTo(pd.x, pd.py);
                    for (let i = 1; i <= 12; i++) {
                        const t = i / 12, it = 1 - t;
                        rg.lineTo(it * it * pd.x + 2 * it * t * mxm + t * t * mx, it * it * pd.py + 2 * it * t * mym + t * t * my);
                    }
                    rg.strokePath();
                }

                const dist = Math.abs(mx - b.center.x);
                swingLevel += Math.abs(w) / (pd.amp * pd.speed) * clamp(1 - dist / 700, 0, 1);
                if (alive && this.circleRect(mx, my, 38, pl)) {
                    this.player.body.setVelocity(Math.sign(w || 1) * 500, -300);
                    this.kill('mace');
                }
            }
            SFX.loop('swing', this.loopCfg.swing);
            SFX.setLoop('swing', swingLevel * 0.22, 500 + swingLevel * 500);

            // agua
            const W = LEVEL.water;
            const inPool = b.center.x > W.x && b.center.x < W.x + W.w && b.bottom > W.y + 4;
            if (inPool && !this.inWater) {
                this.inWater = true;
                SFX.splash(this.prevVy > 300);
                this.splashFx.explode(18, b.center.x, W.y);
                this.ripple = 1;
            }
            if (this.inWater && alive) {
                b.setVelocityY(Math.min(b.velocity.y, 70));
                b.setVelocityX(b.velocity.x * Math.pow(0.9, dt * 60));      // frena igual a cualquier frecuencia
                if (b.top > W.y + 6) this.kill('drown');
            }
            this.drawWater(dt);

            // roca rodante
            this.updateBoulder(dt, pl, alive);

            // la araña
            this.updateSpider(dt, pl);
        }

        drawWater(dt = 1 / 60) {
            const W = LEVEL.water, g = this.waterG;
            g.clear();
            const cam = this.cameras.main;
            if (W.x > cam.scrollX + VIEW_W + 50 || W.x + W.w < cam.scrollX - 50) return;
            this.ripple = Math.max(0, (this.ripple || 0) - 0.6 * dt);          // la onda dura lo mismo a cualquier frecuencia
            const pts = this.waterPts, n = this.waterN;                         // puntos reutilizados (sin copias por fotograma)
            const px = this.player.body.center.x;
            for (let i = 0; i < n; i++) {
                const x = pts[i].x;
                const r = this.ripple * Math.sin((x - px) * 0.08 - this.t * 10) * 5 * Math.exp(-Math.abs(x - px) / 120);
                pts[i].y = W.y + Math.sin(x * 0.03 + this.t * 1.6) * 1.6 + Math.sin(x * 0.07 - this.t * 2.3) * 1 + r;
            }
            g.fillStyle(0x0d0d0d, 0.78);
            g.fillPoints(pts, true);
            g.lineStyle(1.5, 0xbdbdbd, 0.45);
            g.strokePoints(pts, false, false, n);
        }

        circleRect(cx, cy, r, R) {
            const nx = clamp(cx, R.x, R.x + R.w), ny = clamp(cy, R.y, R.y + R.h);
            return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
        }

        updateBoulder(dt, pl, alive) {
            const B = LEVEL.boulder, bo = this.boulder, img = this.boulderImg;
            const px = this.player.body.center.x;
            if (bo.state === 'idle' && alive && this.state === 'play' && px > B.trigger && px < B.trigger + 400) {
                bo.state = 'falling'; bo.x = B.startX; bo.y = -220; bo.vy = 0;
            }
            if (bo.state === 'falling') {
                bo.vy += 1800 * dt; bo.y += bo.vy * dt;
                if (bo.y >= B.groundY - B.r) {
                    bo.y = B.groundY - B.r; bo.state = 'rolling'; bo.vx = 60;
                    SFX.thud(); this.shake(380, 0.012);
                    this.dustFx.explode(30, bo.x, B.groundY);
                }
            }
            if (bo.state === 'rolling') {
                bo.vx = Math.min(bo.vx + 160 * dt, 252);
                bo.x += bo.vx * dt;
                bo.rot += bo.vx * dt / B.r;
                if (bo.x >= B.stopPitX) {
                    bo.state = 'dropping'; bo.vy = 0;
                }
            }
            if (bo.state === 'dropping') {
                bo.vy += 1800 * dt; bo.y += bo.vy * dt;
                bo.x = Math.min(bo.x + 60 * dt, B.stopPitX + 6);
                if (bo.y >= 618) {
                    bo.y = 618; bo.state = 'wedged';
                    SFX.crash(); this.shake(500, 0.016);
                    this.dustFx.explode(40, bo.x, 560);
                    // la roca se queda encajada y sirve de puente
                    const z = this.add.zone(6090, 552 + 30, 140, 60);
                    this.physics.add.existing(z, true);
                    this.physics.add.collider(this.player, z);
                    this.boulderBridge = z;
                }
            }
            if (bo.state !== 'idle') img.setPosition(bo.x, bo.y).setRotation(bo.rot);

            // ruido de la roca
            const near = clamp(1 - Math.abs(bo.x - px) / 900, 0, 1);
            SFX.loop('rumble', this.loopCfg.rumble);
            SFX.setLoop('rumble', bo.state === 'rolling' ? (0.4 + bo.vx / 252) * near * 1.4 : 0);
            if (bo.state === 'rolling') this.shake(60, 0.0015 * near);

            if (alive && (bo.state === 'rolling' || bo.state === 'falling') && this.circleRect(bo.x, bo.y, B.r * 0.93, pl))
                this.kill('boulder');
        }


        /* =================================================================
         * 4b. LA ARAÑA
         *   Fase 1: desde la copa de los árboles apuñala con una pata donde
         *           estás parado. Hay que atraer el golpe hacia la trampa.
         *   Fase 2: herida, más adelante cae sobre ti y te envuelve en
         *           telaraña. Hay que forcejear (saltar) antes de que vuelva.
         * ================================================================= */
        createSpider() {
            const S = LEVEL.spider;
            this.spG = this.add.graphics().setDepth(12.5);
            this.spiderWounded = false;
            this.stabDeaths = 0;
            // pruebas con ?x= más allá de la araña: se da por superada
            this.spiderSkipped = START_X !== null && START_X > S.cocoonTrigger;
            if (this.spiderSkipped) this.spiderWounded = true;
            const bar = this.add.zone(S.barrierX + 15, 280, 30, 560);
            this.physics.add.existing(bar, true);
            this.barrierCollider = this.physics.add.collider(this.player, bar);
            this.legPieces = [];
            const serif = '"Cormorant Garamond", Georgia, serif';
            this.cocoonHint = this.smokeText(0, 0, this.isTouch ? 'toca ↑ para liberarte' : 'salta para liberarte', {
                fontFamily: serif, fontStyle: 'italic', fontSize: '26px'
            }).setAlpha(0);
            const trap = this.spiderTrap = this.traps.find(t => t.spider);      // se busca una sola vez
            this.spBase = [0, 0]; this.spKnee = [0, 0];                          // cadera y rodilla reutilizadas al dibujar
            this.spAb = [];                                                      // contorno del abdomen
            for (let i = 0; i < 28; i++) this.spAb.push({ x: 0, y: 0 });
            this.spCeph = [];                                                    // cefalotórax (elipse de 32 puntos)
            for (let i = 0; i < 32; i++) this.spCeph.push({ x: 0, y: 0 });
            this.spiderHint = this.smokeText(trap.x, 420, '', {
                fontFamily: serif, fontStyle: 'italic', fontSize: '28px'
            }).setAlpha(0);
            this.spiderHintIdx = -1;
            this.resetSpider();
        }

        resetSpider() {
            const S = LEVEL.spider, G = S.groundY;
            const legs = [];
            const bases = [[-78, 20], [-70, 26], [-58, 30], [-44, 32], [-30, 32], [-18, 30], [-6, 26], [4, 20]];
            for (let i = 0; i < 8; i++) {
                const tip = i === 0 ? [S.bodyX - 260, 250]
                    : i === 1 ? [S.bodyX - 200, 330]
                    : [S.plantedLegs[i - 2], G + 4];
                const long = i < 2;
                legs.push({ base: bases[i], tip: tip.slice(), home: tip.slice(), l1: long ? 360 : 280, l2: long ? 430 : 330, lost: false });
            }
            if (this.spiderWounded) legs[0].lost = true;
            this.sp = {
                mode: this.spiderSkipped ? 'gone' : this.spiderWounded ? 'away' : 'hunt',
                bx: S.bodyX, by: this.spiderWounded ? -500 : S.bodyY,
                legs, phase: 'rest', pt: 0, tx: 0, aimFrom: null, mt: 0
            };
            this.barrierCollider.active = !this.spiderWounded;
            this.cocoonWrap = 0; this.cocooned = false; this.cocoonHits = 0; this.cocoonShake = 0;
        }

        /** IK de dos segmentos para una pata (rodilla hacia arriba, como un arácnido). */
        //   `out` (opcional) recibe el resultado, para no crear arrays al dibujar cada fotograma.
        legKnee(B, T, l1, l2, up = true, out = [0, 0]) {
            const dx = T[0] - B[0], dy = T[1] - B[1];
            const d = clamp(Math.hypot(dx, dy), 10, l1 + l2 - 0.5);
            const a = Math.atan2(dy, dx);
            const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
            const k1 = a + Math.acos(c), k2 = a - Math.acos(c);
            const k = (B[1] + Math.sin(k1) * l1 < B[1] + Math.sin(k2) * l1) === up ? k1 : k2;
            out[0] = B[0] + Math.cos(k) * l1; out[1] = B[1] + Math.sin(k) * l1;
            return out;
        }

        updateSpider(dt, pl) {
            const S = LEVEL.spider, G = S.groundY, sp = this.sp, b = this.player.body;
            const px = b.center.x, alive = this.state === 'play';
            sp.mt += dt;
            const legs = sp.legs, stab = legs[0];
            const restX = sp.bx - 250 + Math.sin(this.t * 1.3) * 25, restY = 240 + Math.sin(this.t * 2.1) * 20;

            // pata "en el aire" que se mueve inquieta
            if (sp.mode === 'hunt' || sp.mode === 'caught') {
                legs[1].tip[0] = lerp(legs[1].tip[0], sp.bx - 190 + Math.sin(this.t * 1.7) * 40, dt * 3);
                legs[1].tip[1] = lerp(legs[1].tip[1], 320 + Math.sin(this.t * 2.6) * 30, dt * 3);
                for (let i = 2; i < 8; i++) legs[i].tip[1] = G + 4 - Math.max(0, Math.sin(this.t * 2 + i)) * 3;
                sp.by = S.bodyY + Math.sin(this.t * 1.6) * 6;
            }

            if (sp.mode === 'hunt') {
                const active = px > S.huntFrom && alive;
                sp.pt += dt;
                // tiempo para apuntar: más lento que antes, y más aún con cada caída por la pata
                const assist = 1 + SPIDER_ASSIST * Math.min(this.stabDeaths, SPIDER_ASSIST_MAX);
                const aimTime = (px > S.barrierX - 110 ? 0.6 : 1.15) * assist;
                if (sp.phase === 'rest') {
                    stab.tip[0] = lerp(stab.tip[0], restX, dt * 4); stab.tip[1] = lerp(stab.tip[1], restY, dt * 4);
                    if (active && sp.pt > 0.8) {
                        sp.phase = 'aim'; sp.pt = 0; sp.tx = px;
                        SFX.tick(); this.time.delayedCall(90, () => SFX.tick()); this.time.delayedCall(170, () => SFX.tick());
                    }
                } else if (sp.phase === 'aim') {
                    if (sp.pt < aimTime * 0.62) sp.tx = lerp(sp.tx, px, Math.min(1, dt * 9));   // sigue y luego se fija
                    const shake = Math.sin(this.t * 40) * 3;
                    stab.tip[0] = lerp(stab.tip[0], sp.tx + 26 + shake, dt * 9);
                    stab.tip[1] = lerp(stab.tip[1], G - 270, dt * 9);
                    if (sp.pt > aimTime) { sp.phase = 'strike'; sp.pt = 0; sp.aimFrom = stab.tip.slice(); }
                } else if (sp.phase === 'strike') {
                    const k = Math.min(1, sp.pt / 0.085);
                    stab.tip[0] = lerp(sp.aimFrom[0], sp.tx, k * k);
                    stab.tip[1] = lerp(sp.aimFrom[1], G + 6, k * k);
                    if (k >= 1) {
                        sp.phase = 'stuck'; sp.pt = 0;
                        SFX.stab(); this.shake(120, 0.006);
                        this.dustFx.explode(7, sp.tx, G);
                        const trap = this.spiderTrap;
                        if (!trap.shut && Math.abs(trap.x - sp.tx) < 44 + 4 * Math.min(this.stabDeaths, SPIDER_ASSIST_MAX)) {
                            // ¡la pata cae en la trampa!
                            trap.shut = true; trap.keep = true; trap.img.setTexture('trapShut');
                            SFX.trapSnap(); SFX.screech();
                            this.shake(500, 0.012);
                            sp.mode = 'caught'; sp.mt = 0;
                        } else if (alive && Math.abs(px - sp.tx) < 24 && b.bottom > G - 80) {
                            this.stabDeaths++;
                            this.kill('stab');
                        }
                    }
                } else if (sp.phase === 'stuck') {
                    if (sp.pt > 0.45) { sp.phase = 'pull'; sp.pt = 0; }
                } else if (sp.phase === 'pull') {
                    stab.tip[0] = lerp(stab.tip[0], restX, dt * 6); stab.tip[1] = lerp(stab.tip[1], restY, dt * 6);
                    if (sp.pt > 0.4) { sp.phase = 'rest'; sp.pt = 0; }
                }
            } else if (sp.mode === 'caught') {
                // forcejea con la trampa: la pata se sacude hasta arrancarse
                const trap = this.spiderTrap;
                const k = sp.mt;
                stab.tip[0] = sp.tx + Math.sin(k * 31) * 9;
                stab.tip[1] = G + 4 - Math.abs(Math.sin(k * 8)) * 70 * Math.min(1, k * 2);
                trap.img.setPosition(stab.tip[0], stab.tip[1] + 30).setRotation(Math.sin(k * 31) * 0.25);
                sp.by = S.bodyY + Math.sin(k * 23) * 8;
                if (k > 1.5) {
                    // se arranca: el trozo de pata cae con la trampa
                    const knee = this.legKnee([sp.bx + stab.base[0], sp.by + stab.base[1]], stab.tip, stab.l1, stab.l2);
                    this.legPieces.push({ x1: knee[0], y1: knee[1], x2: stab.tip[0], y2: stab.tip[1], vy: -100, vx: -40, rot: 0, vr: -1.5 });
                    this.tweens.add({ targets: trap.img, y: G + 6, rotation: 0.4, duration: 700, ease: 'Bounce.easeOut' });
                    stab.lost = true;
                    SFX.screech();
                    this.shake(300, 0.01);
                    sp.mode = 'retreat'; sp.mt = 0;
                    this.spiderWounded = true;
                    this.barrierCollider.active = false;
                    this.spiderHint.setAlpha(0);
                }
            } else if (sp.mode === 'retreat') {
                const k = Math.min(1, sp.mt / 2.2), e = k * k;
                sp.bx = lerp(S.bodyX, S.bodyX + 500, e);
                sp.by = lerp(S.bodyY, -520, e);
                legs.forEach((l, i) => { if (i) { l.tip[0] = lerp(l.tip[0], sp.bx + l.base[0] * 2, dt * 2.5); l.tip[1] = lerp(l.tip[1], sp.by + 200, dt * 2.5); } });
                if (k >= 1) sp.mode = 'away';
            } else if (sp.mode === 'away') {
                if (alive && px > S.cocoonTrigger) {
                    // emboscada: cae del árbol justo delante
                    sp.mode = 'drop'; sp.mt = 0; sp.bx = px + 75; sp.by = -420;
                    legs.forEach((l, i) => { l.tip = [sp.bx + (i - 4) * 30, sp.by + 240]; l.l1 = 150; l.l2 = 185; });
                    this.state = 'grabbed';
                    b.setVelocity(0, b.velocity.y);
                }
            } else if (sp.mode === 'drop') {
                const k = Math.min(1, sp.mt / 0.4);
                sp.by = lerp(-420, G - 150, k * k);
                legs.forEach((l, i) => {
                    if (i === 0) return;
                    const spread = [0, -1, -0.6, 1.2, 1.7, 2.3, 2.8, 3.2][i];
                    l.tip[0] = lerp(l.tip[0], px + 40 + spread * 75, dt * 10);
                    l.tip[1] = lerp(l.tip[1], i < 3 ? G - 40 : G + 4, dt * 10);
                });
                if (k >= 1) {
                    sp.mode = 'wrap'; sp.mt = 0;
                    SFX.thud(); SFX.screech(); this.shake(400, 0.012);
                    this.dustFx.explode(25, px + 60, G);
                    this.cocooned = true;
                }
            } else if (sp.mode === 'wrap') {
                // la araña envuelve al personaje dando vueltas con dos patas
                sp.by = G - 150 + Math.sin(sp.mt * 14) * 4;
                sp.bx = lerp(sp.bx, px + 70, dt * 4);
                for (let j = 0; j < 2; j++) {
                    const a = sp.mt * 13 + j * Math.PI, tip = legs[j + 1].tip;
                    tip[0] = px + Math.cos(a) * 20; tip[1] = b.bottom - 32 + Math.sin(a) * 26;
                }
                this.cocoonWrap = Math.min(1, sp.mt / 1.7);
                if (Math.floor(sp.mt / 0.22) !== Math.floor((sp.mt - dt) / 0.22)) SFX.web();
                if (sp.mt > 1.9) { sp.mode = 'climb'; sp.mt = 0; }
            } else if (sp.mode === 'climb') {
                const k = Math.min(1, sp.mt / 0.9);
                sp.by = lerp(G - 150, 60, 1 - (1 - k) * (1 - k));
                legs.forEach((l, i) => { if (i) { l.tip[0] = lerp(l.tip[0], sp.bx + (i - 4) * 40, dt * 5); l.tip[1] = lerp(l.tip[1], sp.by + 190 + (i % 2) * 30, dt * 5); } });
                if (k >= 1) {
                    sp.mode = 'lurk'; sp.mt = 0;
                    this.state = 'cocoon';
                    this.cocoonHits = 0;
                }
            } else if (sp.mode === 'lurk') {
                // baja despacio sobre el capullo: hay que liberarse antes
                sp.bx = lerp(sp.bx, px + 30, dt * 0.8);
                sp.by += (48 + sp.mt * 4) * dt;
                legs.forEach((l, i) => {
                    if (!i) return;
                    const a = this.t * 3 + i;
                    l.tip[0] = lerp(l.tip[0], sp.bx + (i - 4) * 38 + Math.sin(a) * 10, dt * 4);
                    l.tip[1] = lerp(l.tip[1], sp.by + 200 + Math.cos(a) * 15, dt * 4);
                });
                if (Math.floor(sp.mt * 3) !== Math.floor((sp.mt - dt) * 3)) SFX.tick();
                if (sp.by + 175 > b.top) this.kill('spider');
            } else if (sp.mode === 'feed') {
                sp.by -= 380 * dt;
            } else if (sp.mode === 'flee') {
                sp.by -= (300 + sp.mt * 900) * dt;
                legs.forEach((l, i) => { if (i) { l.tip[0] = lerp(l.tip[0], sp.bx + (i - 4) * 30, dt * 6); l.tip[1] = lerp(l.tip[1], sp.by + 150, dt * 6); } });
                if (sp.by < -700) sp.mode = 'gone';
            }

            // trozos de pata cayendo
            this.legPieces.forEach(pc => {
                if (pc.rest) return;
                pc.vy += 1400 * dt; const dy = pc.vy * dt, dx = pc.vx * dt;
                pc.x1 += dx; pc.x2 += dx; pc.y1 += dy; pc.y2 += dy;
                const low = Math.max(pc.y1, pc.y2);
                if (low > G + 2) { const fix = low - (G + 2); pc.y1 -= fix; pc.y2 -= fix; pc.y1 = lerp(pc.y1, G - 4, 0.5); pc.rest = true; }
            });

            // pista si muere varias veces (los fundidos van por tiempo: a 60 Hz es lo mismo que 0.04 / 0.08 por fotograma)
            const trap = this.spiderTrap, f60 = dt * 60;
            let hi = -1;
            SPIDER_HINTS.forEach((h, i) => { if (this.stabDeaths >= h.deaths) hi = i; });
            if (hi !== this.spiderHintIdx && hi >= 0) { this.spiderHintIdx = hi; this.spiderHint.setText(SPIDER_HINTS[hi].text, true).setAlpha(0); }
            const showHint = hi >= 0 && !this.spiderWounded && Math.abs(px - trap.x) < 420 && alive;
            this.spiderHint.setAlpha(lerp(this.spiderHint.alpha, showHint ? 0.85 : 0, 1 - Math.pow(0.96, f60)));
            const showC = this.state === 'cocoon';
            this.cocoonHint.setPosition(px, b.bottom + 45).setAlpha(lerp(this.cocoonHint.alpha, showC ? 0.75 : 0, 1 - Math.pow(0.92, f60)));

            this.cocoonShake = Math.max(0, this.cocoonShake - dt * 5);
            this.drawSpider();
        }

        updateCocoon(dt, tch) {
            const b = this.player.body, k = this.keys;
            const left = k.left.isDown || k.a.isDown || tch.left;
            const right = k.right.isDown || k.d.isDown || tch.right;
            const jumpHeld = k.up.isDown || k.w.isDown || k.space.isDown || tch.jump;
            const jumpPressed = jumpHeld && !this.jumpHeldPrev;
            this.jumpHeldPrev = jumpHeld;
            const dir = (right ? 1 : 0) - (left ? 1 : 0);
            const onG = this.onGround;
            if (onG) b.setVelocityX(b.velocity.x * Math.pow(0.7, dt * 60));
            this.hopCd = Math.max(0, (this.hopCd || 0) - dt);
            if (dir && onG && this.hopCd <= 0) {                 // saltitos dentro del capullo
                this.facing = dir;
                b.setVelocity(dir * 95, -220);
                this.hopCd = 0.35; this.cocoonHits += 0.4; this.cocoonShake = 0.6;
                SFX.struggle();
            }
            if (jumpPressed) {                                    // forcejear
                this.cocoonHits += 1; this.cocoonShake = 1;
                if (onG) b.setVelocityY(-130);
                SFX.struggle();
                this.splashFx.explode(3, b.center.x, b.center.y);
            }
            if (this.cocoonHits >= LEVEL.spider.freeHits) {
                // ¡libre!
                this.cocoonWrap = 0; this.cocooned = false;
                this.state = 'play';
                this.splashFx.explode(30, b.center.x, b.center.y);
                this.shardFx.explode(8, b.center.x, b.center.y);
                SFX.tear(); SFX.screech();
                this.shake(250, 0.008);
                this.sp.mode = 'flee'; this.sp.mt = 0;
            }
        }

        drawSpider() {
            const g = this.spG, sp = this.sp, C = 0x030303;
            g.clear();
            const cam = this.cameras.main, cx0 = cam.scrollX - 100, cx1 = cam.scrollX + VIEW_W + 100;
            for (const pc of this.legPieces)                     // trozos de pata (solo los que se ven)
                if (Math.max(pc.x1, pc.x2) > cx0 && Math.min(pc.x1, pc.x2) < cx1) this.taper(g, pc.x1, pc.y1, pc.x2, pc.y2, 7, 2, C);
            const mode = sp.mode;
            if (mode === 'gone' || mode === 'away') return;
            if (sp.bx < cam.scrollX - 900 || sp.bx > cam.scrollX + VIEW_W + 900) return;
            const bx = sp.bx, by = sp.by;

            // hilo de seda del que cuelga
            if (mode === 'drop' || mode === 'wrap' || mode === 'climb' || mode === 'lurk' || mode === 'feed' || mode === 'flee') {
                g.lineStyle(1.5, 0xc8c8c8, 0.55); g.lineBetween(bx + 10, by - 40, bx + 14, by - 900);
            }
            // hilos hacia el capullo
            if (this.cocoonWrap > 0 && (sp.mode === 'climb' || sp.mode === 'lurk' || sp.mode === 'wrap')) {
                const b = this.player.body;
                g.lineStyle(1, 0xd0d0d0, 0.45);
                g.lineBetween(bx - 30, by + 30, b.center.x, b.top + 8);
                g.lineBetween(bx - 10, by + 34, b.center.x + 6, b.top + 12);
            }

            // patas
            const B = this.spBase, K = this.spKnee;
            for (const l of sp.legs) {
                B[0] = bx + l.base[0]; B[1] = by + l.base[1];
                this.legKnee(B, l.tip, l.l1, l.l2, true, K);
                this.taper(g, B[0], B[1], K[0], K[1], 11, 8, C);
                g.fillStyle(C, 1); this.dot(g, K[0], K[1], 4.5);
                if (l.lost) {                                       // muñón
                    const dx = l.tip[0] - K[0], dy = l.tip[1] - K[1], d = Math.hypot(dx, dy) || 1;
                    this.taper(g, K[0], K[1], K[0] + dx / d * 40, K[1] + dy / d * 40, 8, 5, C);
                    continue;
                }
                this.taper(g, K[0], K[1], l.tip[0], l.tip[1], 8, 1.6, C);
                // pelillos
                for (let h = 1; h < 4; h++) {
                    const t = h / 4, x = lerp(K[0], l.tip[0], t), y = lerp(K[1], l.tip[1], t);
                    g.lineStyle(1.2, C, 1); g.lineBetween(x, y, x + 6, y - 5);
                }
            }

            // cuerpo: cefalotórax + abdomen grande, todo en silueta
            const breathe = 1 + Math.sin(this.t * 3) * 0.03;
            g.fillStyle(C, 1);
            const ce = this.spCeph;                              // = fillEllipse(bx - 40, by + 18, 76, 52), sin crear objetos
            for (let i = 0; i < 32; i++) {
                const a = i / 32 * Math.PI * 2;
                ce[i].x = bx - 40 + 38 * Math.cos(a); ce[i].y = by + 18 + 26 * Math.sin(a);
            }
            g.fillPoints(ce, true);
            const ab = this.spAb;
            for (let i = 0; i < 28; i++) {
                const a = i / 28 * Math.PI * 2;
                let rx = 72 * breathe, ry = 56 * breathe;
                if (Math.cos(a) > 0.6) rx *= 1.08;               // abdomen un poco apuntado
                const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
                const r = -0.25;
                ab[i].x = bx + 55 + x * Math.cos(r) - y * Math.sin(r); ab[i].y = by - 6 + x * Math.sin(r) + y * Math.cos(r);
            }
            g.fillPoints(ab, true);
            g.lineStyle(1.3, C, 1);
            for (let i = 1; i < 28; i += 2) { const p = ab[i]; g.lineBetween(p.x, p.y, p.x + (p.x - bx - 55) * 0.12, p.y + (p.y - by + 6) * 0.12); }
            // quelíceros
            g.fillTriangle(bx - 74, by + 24, bx - 98, by + 46, bx - 70, by + 36);
            g.fillTriangle(bx - 64, by + 30, bx - 82, by + 54, bx - 58, by + 40);
            // un brillo húmedo en los ojos (solo un destello gris, nada luminoso)
            g.fillStyle(0x6a6a6a, 0.7); this.dot(g, bx - 66, by + 10, 2); this.dot(g, bx - 59, by + 7, 1.6);
        }

        /** Segmento con grosor decreciente (patas). Reutiliza sus cuatro puntos. */
        taper(g, x1, y1, x2, y2, w1, w2, color) {
            const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
            const nx = -dy / d, ny = dx / d;
            const P = this.tpPts || (this.tpPts = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }]);
            P[0].x = x1 + nx * w1 / 2; P[0].y = y1 + ny * w1 / 2;
            P[1].x = x2 + nx * w2 / 2; P[1].y = y2 + ny * w2 / 2;
            P[2].x = x2 - nx * w2 / 2; P[2].y = y2 - ny * w2 / 2;
            P[3].x = x1 - nx * w1 / 2; P[3].y = y1 - ny * w1 / 2;
            g.fillStyle(color, 1);
            g.fillPoints(P, true);
        }

        /**
         * Círculo relleno como polígono. Phaser dibuja cada arco con 100 puntos (y crea un objeto
         * por punto en cada fotograma); para círculos de 1 a 10 px bastan 8–32 lados: el borde se
         * aparta menos de 0.1 px del círculo, así que se ve igual y cuesta mucho menos.
         */
        dot(g, x, y, r) {
            const n = clamp(Math.ceil(r * 2.6) + 6, 8, 32);
            const tabs = Umbral.dotTabs || (Umbral.dotTabs = []);
            const u = tabs[n] || (tabs[n] = Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2), Math.sin(i / n * Math.PI * 2)]));
            const P = this.dotPts || (this.dotPts = Array.from({ length: 32 }, () => ({ x: 0, y: 0 })));
            for (let i = 0; i < n; i++) { P[i].x = x + u[i][0] * r; P[i].y = y + u[i][1] * r; }
            return g.fillPoints(P, true, false, n);
        }

        /** Capullo de seda sobre el personaje. */
        drawCocoon(g) {
            const w = this.cocoonWrap; if (w <= 0) return;
            const b = this.player.body;
            const sx = Math.sin(this.t * 55) * 2.5 * this.cocoonShake;
            const cx = b.center.x + sx, bottom = b.bottom + 2, h = 52 * w;
            const pts = this.cocPts || (this.cocPts = Array.from({ length: 25 }, () => ({ x: 0, y: 0 })));
            for (let i = 0; i <= 24; i++) {
                const a = i / 24 * Math.PI * 2;
                pts[i].x = cx + Math.cos(a) * 14.5; pts[i].y = bottom - h / 2 + Math.sin(a) * h / 2;
            }
            g.fillStyle(0xb9b9b9, 0.97); g.fillPoints(pts, true);
            g.lineStyle(1.2, 0x6c6c6c, 0.9);
            for (let i = 0; i < Math.floor(11 * w); i++) {
                const y = bottom - 4 - i * 4.6, d = (i % 2 ? 1 : -1);
                g.lineBetween(cx - 13, y + d * 3, cx + 13, y - d * 3);
            }
            g.lineStyle(1, 0x8a8a8a, 1); g.strokePoints(pts, true);
            // hilos sueltos
            g.lineStyle(1, 0xcfcfcf, 0.6);
            g.lineBetween(cx + 10, bottom - h + 6, cx + 22 + Math.sin(this.t * 3) * 4, bottom - h - 6);
            g.lineBetween(cx - 12, bottom - h * 0.4, cx - 22, bottom - h * 0.4 + 9);
        }

        /* =================================================================
         * 5. MUERTE, CHECKPOINTS Y FINAL
         * ================================================================= */
        kill(cause) {
            if (!['play', 'ending', 'cocoon', 'grabbed'].includes(this.state)) return;
            this.state = 'dead';
            this.lastDeath = cause;
            this.activeMem = null;
            this.memPrompt.setAlpha(0);
            const b = this.player.body;
            const cam = this.cameras.main;
            cam.stopFollow();
            this.deathPose = { rot: 0, offY: 0 };

            if (cause === 'restart') {
                this.respawnSoon(80);
                return;
            }
            SFX.death();
            if (cause === 'spider') {
                // la araña se lleva el capullo hacia arriba
                b.setAllowGravity(false); b.setVelocity(0, -380);
                this.sp.mode = 'feed'; SFX.screech();
                this.respawnSoon(1100);
                return;
            }
            if (cause === 'drown') {
                b.setVelocity(0, 25); b.setAllowGravity(false);
                this.bubbleFx.explode(10, b.center.x, b.top);
                SFX.bubbles();
                this.time.delayedCall(400, () => { this.bubbleFx.explode(6, b.center.x, b.top); SFX.bubbles(); });
            } else {
                if (cause !== 'mace') b.setVelocity(0, 0);
                if (cause === 'boulder' || cause === 'mace') {
                    this.shardFx.explode(cause === 'boulder' ? 28 : 18, b.center.x, b.center.y);
                    this.hidePlayer = cause === 'boulder';
                    cam.shake(250, 0.01);
                } else this.shardFx.explode(10, b.center.x, b.bottom - 10);
                this.tweens.add({
                    targets: this.deathPose, rot: this.facing * (cause === 'trap' ? 1.35 : -1.45), offY: -6,
                    duration: cause === 'mace' ? 250 : 420, ease: 'Quad.easeIn'
                });
            }
            this.respawnSoon(cause === 'drown' ? 1300 : 950);
        }

        respawnSoon(delay) {
            const cam = this.cameras.main;
            this.time.delayedCall(delay, () => {
                cam.fadeOut(650, 0, 0, 0);
                cam.once('camerafadeoutcomplete', () => this.respawn());
            });
        }

        respawn() {
            const cp = this.checkpoint, b = this.player.body;
            this.resetHazards(cp);
            b.reset(cp.x, cp.y - 30);
            b.setAllowGravity(true);
            b.setVelocity(0, 0);
            this.scarf.forEach(s => { s.x = s.px = cp.x; s.y = s.py = cp.y - 48; });
            this.hidePlayer = false;
            this.deathPose = null;
            this.cocooned = false; this.cocoonWrap = 0;
            this.activeMem = null; this.memGap = READ_GAP;
            this.state = 'play';
            this.cameras.main.startFollow(this.player, true, 0.075, 0.075, 0, CAM_OY);
            this.cameras.main.fadeIn(900, 0, 0, 0);
            SFX.muffle(false);
        }

        updateCheckpoints() {
            const x = this.player.body.center.x, onG = this.onGround;
            LEVEL.checkpoints.forEach(c => {
                if (c.requires && !this[c.requires]) return;
                if (onG && x > c.x && c.x > this.checkpoint.x && Math.abs(this.player.body.bottom - c.y) < 8) this.checkpoint = c;
            });
        }

        updateEnding(dt) {
            const E = LEVEL.ending, x = this.player.body.center.x;
            const k = clamp((x - (E.x - 880)) / 880, 0, 1);
            this.endGlow.setAlpha(0.2 + k * 0.6).setScale(7 + k * 4 + Math.sin(this.t * 1.5) * 0.3);
            if (this.state === 'play') this.whiteout.setAlpha(k * 0.22);

            if (this.state === 'play' && x > E.trigger) {
                this.state = 'ending';
                this.endWalk = 1;
                this.touchUI.forEach(o => o.setVisible(false));
                SFX.ending();
                this.tweens.add({
                    targets: this.whiteout, alpha: 1, duration: 4200, ease: 'Sine.easeIn',
                    onComplete: () => this.showEpitaph()
                });
            }
        }

        /** Sobre el blanco: la última línea, en silencio, y luego los créditos. */
        showEpitaph() {
            const t = this.smokeText(VIEW_W / 2, VIEW_H / 2, LEVEL.epitaph, {
                fontFamily: '"Cormorant Garamond", Georgia, serif', fontStyle: 'italic', fontSize: '34px', dark: true,
                color: '#1a1a1a', align: 'center', lineSpacing: 10
            }).setOrigin(0.5).setScrollFactor(0).setDepth(46.5).setAlpha(0);
            this.tweens.add({ targets: t, alpha: 0.9, duration: 2200, delay: 600 });
            this.tweens.add({ targets: t, alpha: 0, duration: 1800, delay: 6800, onComplete: () => {
                t.destroy(); this.startEpilogue();
            } });
        }

        /** Créditos en cuatro pantallas: el juego · para mi abuelo · habla con alguien · Stay Alive.
         *  Cada una se puede adelantar con una tecla; en la última, una tecla vuelve a empezar. */
        showCredits() {
            if (this.creditPages) return;                  // solo una vez por partida
            this.state = 'credits';
            this.endWalk = 0;
            this.creditsReady = false;
            this.creditPage = -1;
            const serif = '"Cormorant Garamond", Georgia, serif';
            const cx = VIEW_W / 2, cy = VIEW_H / 2;
            const black = this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x000000).setOrigin(0).setScrollFactor(0).setDepth(46).setAlpha(0);
            this.tweens.add({ targets: black, alpha: 1, duration: 3500, delay: 800 });
            const txt = (y, s, size, style, ls, full = 0.92) => {
                const t = this.add.text(cx, y, s, { fontFamily: serif, fontSize: size + 'px', fontStyle: style, color: '#d8d8d8', align: 'center' })
                    .setOrigin(0.5).setScrollFactor(0).setDepth(47).setLetterSpacing(ls).setAlpha(0);
                t.full = full; return t;
            };
            const smoke = (y, s, size) => {
                const t = this.smokeText(cx, y, s, { fontFamily: serif, fontStyle: 'italic', fontSize: size + 'px', lineSpacing: 12 })
                    .setScrollFactor(0).setDepth(47.5).setAlpha(0);
                t.k = Math.min(t.k, 1.3);                 // letras grandes, pero el humo igual de sutil
                t.full = 0.95; return t;
            };
            // la canción solo se acredita si está en esta versión (en itch.io se publica sin ella)
            const el = SFX.music && SFX.music.el;
            const hasSong = !!(el && !el.error && el.readyState > 0);   // el archivo existe y se pudo cargar
            const lived = this.memories.filter(m => m.read).length + this.vignettes.filter(v => v.lived).length;
            const memLine = `recuerdos que volviste a vivir: ${lived} de ${this.memories.length + this.vignettes.length}`;
            this.creditPages = [
                { hold: 7500, stagger: 800, items: [
                    txt(cy - 95, 'UMBRAL', 84, '300', 30),
                    txt(cy + 5, 'un juego de Isaac Proaño', 28, 'italic', 2),
                    txt(cy + 45, 'hecho con Phaser 4  ·  2026', 20, 'normal', 4),
                    ...(hasSong ? [
                        txt(cy + 110, 'música: «Redecorate» (Stems Shutter) — Twenty One Pilots', 18, 'italic', 1),
                        txt(cy + 136, 'versión hecha con los stems por Nic Stonewood', 16, 'italic', 1)
                    ] : []),
                    txt(cy + (hasSong ? 196 : 120), memLine, 16, 'italic', 2, 0.6)
                ] },
                { hold: 7000, items: [smoke(cy, 'para mi abuelo', 92)] },
                { hold: 8500, stagger: 2600, items: [
                    smoke(cy - 30, 'si alguna vez te sientes así,\nhabla con alguien', 44),
                    txt(cy + 100, 'en Ecuador: línea 171, opción 6 (Ministerio de Salud Pública)  ·  emergencias: 911', 17, 'normal', 1, 0.72)
                ] },
                { last: true, stagger: 1800, items: [
                    txt(cy - 20, 'Stay Alive', 84, '300', 20),
                    txt(cy + 70, '|-/', 36, '300', 2, 0.7),
                    txt(VIEW_H - 64, this.isTouch ? 'toca para volver a empezar' : 'pulsa cualquier tecla para volver a empezar', 16, 'italic', 1, 0.5)
                ] }
            ];
            this.time.delayedCall(4300, () => this.showCreditPage(0));
        }

        showCreditPage(i) {
            const page = this.creditPages[i];
            this.creditPage = i;
            this.creditPageAt = this.t;
            page.items.forEach((o, j) => this.tweens.add({ targets: o, alpha: o.full, duration: 2400, delay: j * (page.stagger || 0) }));
            if (page.last) this.time.delayedCall(2600, () => { this.creditsReady = true; });
            else this.creditTimer = this.time.delayedCall(page.hold, () => this.nextCreditPage());
        }

        nextCreditPage() {
            const page = this.creditPages && this.creditPages[this.creditPage];
            if (!page || page.last || this.creditBusy) return;
            this.creditBusy = true;
            if (this.creditTimer) this.creditTimer.remove();
            page.items.forEach(o => { this.tweens.killTweensOf(o); this.tweens.add({ targets: o, alpha: 0, duration: 1500 }); });
            this.time.delayedCall(2100, () => {
                page.items.forEach(o => o.destroy());
                this.creditBusy = false;
                this.showCreditPage(this.creditPage + 1);
            });
        }

        /* =================================================================
         * 6. EPÍLOGO · REDECORAR
         *   La luz blanca del final se disuelve en la habitación, de día.
         *   La mamá lo llama a comer. Puede abrir las cortinas (redecorar),
         *   tomar el palo, que vuelve a brillar, y salir por la puerta, donde
         *   ella lo espera. Hay gente que lo quiere. Luego, los créditos.
         *   La habitación se monta en el mundo, a la derecha del nivel, para
         *   que el niño se mueva con su física y su animación de siempre.
         * ================================================================= */
        startEpilogue() {
            const E = LEVEL.epilogue, RX = E.x, OY = 560 - ART.ROOM.floor, A = ART;
            const R = A.ROOM, B = A.BED, C = A.CANE, cam = this.cameras.main, b = this.player.body;
            const serif = '"Cormorant Garamond", Georgia, serif';
            this.state = 'epiWake';
            this.epi = { curtain: false, stick: false, door: false, calls: 0, idleT: 0, saidMissing: false };

            // fuera el bosque
            [...this.layers, this.sun, this.fg, this.fogFront, this.darkImg, ...this.rays, ...this.motes]
                .forEach(o => o && o.setVisible(false));

            // la habitación por la mañana
            const add = (o, d) => o.setDepth(d);
            add(this.add.image(RX, 560, 'roomDay').setScale(0.5).setOrigin(R.ox / R.w, (R.oy + R.floor) / R.h), 10);
            this.epiSun = add(this.add.image(RX - 200, OY - 160, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(2).setAlpha(0.18), 10.2);
            add(this.add.image(RX, OY, 'roomBed').setScale(0.5).setOrigin(B.ox / B.w, B.oy / B.h), 10.5);
            this.epiCane = add(this.add.image(RX + 178, 560, 'cane').setScale(0.5).setOrigin(C.ox / C.w, C.oy / C.h).setRotation(-0.12), 10.6);
            this.epiCaneGlow = add(this.add.image(RX + 173, OY - 18, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(0.6).setAlpha(0.35), 10.7);
            const CU = A.CURTAIN;
            this.epiCurtains = [
                add(this.add.image(RX - 230, OY - 244, 'curtain').setScale(0.5).setOrigin(0.5, 0), 10.6),
                add(this.add.image(RX - 170, OY - 244, 'curtain').setScale(0.5).setOrigin(0.5, 0).setFlipX(true), 10.6)
            ];
            this.epiDim = add(this.add.rectangle(RX - 470, OY - 380, 1060, 600, 0x000000).setOrigin(0).setAlpha(0.32), 11.8);
            this.epiBeam = add(this.add.image(RX - 205, OY - 236, 'ray').setOrigin(0.5, 0).setScale(0.32, 0.36).setAngle(-30)
                .setBlendMode(Phaser.BlendModes.ADD).setAlpha(0), 11.9);
            // la puerta: detrás, la luz del pasillo y la mamá
            this.epiHall = add(this.add.rectangle(RX + 298, OY - 174, 76, 202, 0xf2f2f2).setOrigin(0).setAlpha(0), 10.8);
            this.epiMom = add(this.add.image(RX + 345, 562, 'mother').setScale(0.5).setOrigin(0.5, 1).setAlpha(0), 10.9);
            this.epiDoor = add(this.add.rectangle(RX + 298, OY - 174, 76, 202, 0x070707).setOrigin(0), 10.95);
            this.epiUnderDoor = add(this.add.image(RX + 336, 560, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(0.9, 0.12).setAlpha(0.2), 11);

            // textos: lo que piensa (cursiva) y la voz de su mamá (desde la puerta)
            this.epiText = add(this.smokeText(RX + 30, OY - 180, '', {
                fontFamily: serif, fontStyle: 'italic', fontSize: '19px', align: 'center', lineSpacing: 4
            }).setAlpha(0), 13);
            this.epiVoice = add(this.smokeText(RX + 255, OY - 232, '', {
                fontFamily: serif, fontSize: '19px', align: 'center'
            }).setAlpha(0), 13);
            this.epiPrompt = add(this.smokeText(0, 0, '', {
                fontFamily: serif, fontStyle: 'italic', fontSize: '14px'
            }).setAlpha(0), 13);

            // física de la habitación: suelo, paredes y la cama
            const solid = (x, y, w, h) => {
                const z = this.add.zone(x + w / 2, y + h / 2, w, h); this.physics.add.existing(z, true);
                this.physics.add.collider(this.player, z); return z;
            };
            solid(RX - 470, 560, 1060, 80);
            solid(RX - 330, 0, 30, 560);
            solid(RX + 400, 0, 30, 560);
            solid(RX - 10, OY, 114, 10);
            this.physics.world.setBounds(RX - 470, -400, 1060, 1300);

            // el niño, dormido en la cama; el palo vuelve a la esquina
            b.reset(RX + 40, OY - 30); b.setVelocity(0, 0); b.setAllowGravity(true);
            this.scarf.forEach(s => { s.x = s.px = RX + 40; s.y = s.py = OY - 48; });
            this.hasStick = false; this.facing = 1; this.wake = 0;
            this.hidePlayer = false; this.deathPose = null; this.cocooned = false;

            // la cámara se acerca, como al principio
            cam.stopFollow();
            cam.setBounds(RX - 340, 225, 800, 455);
            cam.setZoom(ROOM_ZOOM);
            cam.centerOn(RX + 40, OY - 40);
            cam.startFollow(this.player, true, 0.08, 0.08, 0, 20);
            this.zoomUI(ROOM_ZOOM);

            SFX.playMusic({ volume: 0.9, fade: 3 });
            if (SFX.ambGain && SFX.ctx) SFX.ambGain.gain.setTargetAtTime(0.1, SFX.ctx.currentTime, 2);

            // despertar: el blanco se disuelve en la mañana
            this.tweens.add({ targets: this.whiteout, alpha: 0, duration: 3200, ease: 'Sine.easeOut' });
            this.time.delayedCall(1800, () => this.epiSay(EPILOGUE.wake));
            this.time.delayedCall(4200, () => this.tweens.add({
                targets: this, wake: 1, duration: 1700, ease: 'Sine.easeInOut',
                onComplete: () => { this.state = 'epilogue'; if (this.isTouch) this.touchUI.forEach(o => o.setVisible(true)); }
            }));
            this.time.delayedCall(7600, () => this.momCall());
        }

        /** Los objetos de pantalla fija también se ven afectados por el zoom: se compensan. */
        zoomUI(z) {
            const cx = VIEW_W / 2, cy = VIEW_H / 2;
            const objs = [...this.touchUI, this.volIcon, this.toastText, this.vignetteImg, ...(this.panel ? this.panel.items : [])];
            objs.forEach(o => {
                if (!o) return;
                if (o.baseX === undefined) { o.baseX = o.x; o.baseY = o.y; o.baseSX = o.scaleX; o.baseSY = o.scaleY; }
                o.setPosition(cx + (o.baseX - cx) / z, cy + (o.baseY - cy) / z).setScale(o.baseSX / z, o.baseSY / z);
            });
            if (this.panel) this.panel.refresh();
        }

        epiSay(text, hold = 3200) {
            const t = this.epiText, RX = LEVEL.epilogue.x, OY = 560 - ART.ROOM.floor;
            const px = this.player ? this.player.body.center.x : RX + 30;
            this.tweens.killTweensOf(t);
            t.setPosition(clamp(px, RX - 140, RX + 230), OY - 180).setText(text, true).setAlpha(0);
            this.tweens.add({ targets: t, alpha: 0.9, duration: 900 });
            this.tweens.add({ targets: t, alpha: 0, duration: 900, delay: 900 + hold });
        }

        /** La mamá llama desde el otro lado de la puerta. */
        momCall() {
            if (!this.epi || this.epi.door) return;
            const lines = EPILOGUE.calls, RX = LEVEL.epilogue.x, OY = 560 - ART.ROOM.floor;
            const t = this.epiVoice;
            SFX.knock();
            this.tweens.add({ targets: this.epiUnderDoor, alpha: 0.45, duration: 600, yoyo: true, hold: 1800 });
            this.tweens.killTweensOf(t);
            t.setPosition(RX + 255, OY - 232).setText(lines[Math.min(this.epi.calls, lines.length - 1)], true).setAlpha(0);
            this.tweens.add({ targets: t, alpha: 0.95, duration: 700, delay: 500 });
            this.tweens.add({ targets: t, alpha: 0, duration: 900, delay: 4200 });
            this.epi.calls++;
            this.epi.idleT = 0;
        }

        updateEpilogue(dt) {
            if (!this.epi || (this.state !== 'epilogue' && this.state !== 'outro')) return;
            const RX = LEVEL.epilogue.x, OY = 560 - ART.ROOM.floor, px = this.player.body.center.x, ep = this.epi;
            this.epiCaneGlow.setAlpha(ep.stick ? 0 : 0.3 + 0.1 * Math.sin(this.t * 2.2));
            if (this.epiText && this.epiText.alpha > 0.02) {
                const tx = clamp(px, RX - 140, RX + 260);
                this.epiText.setPosition(lerp(this.epiText.x, tx, 1 - Math.exp(-dt * 4)), this.epiText.y);
            }

            // si tarda, lo vuelven a llamar
            ep.idleT += dt;
            if (!ep.door && ep.idleT > 16) this.momCall();

            const things = [
                { key: 'curtain', x: RX - 200, label: 'abrir', done: ep.curtain },
                { key: 'stick', x: RX + 178, label: 'tomar', done: ep.stick },
                { key: 'door', x: RX + 336, label: 'salir', done: ep.door }
            ];
            let near = null;
            if (this.state === 'epilogue') things.forEach(o => { if (!o.done && Math.abs(px - o.x) < 42 && this.onGround) near = o; });
            this.noJump = !!near;
            const p = this.epiPrompt;
            if (near) p.setText('↑  ' + near.label).setPosition(near.x, OY - 92);
            p.setAlpha(lerp(p.alpha, near ? 0.75 : 0, 0.15));

            // la acción usa la tecla de saltar
            const k = this.keys, JD = Phaser.Input.Keyboard.JustDown;
            const tj = this.readTouch().jump, touchPress = tj && !this.epiTouchPrev; this.epiTouchPrev = tj;
            const pressed = JD(k.up) || JD(k.w) || JD(k.space) || touchPress;
            if (!near || !pressed) return;

            if (near.key === 'curtain') {
                ep.curtain = true;
                this.tweens.add({ targets: this.epiCurtains[0], x: RX - 278, duration: 1400, ease: 'Sine.easeInOut' });
                this.tweens.add({ targets: this.epiCurtains[1], x: RX - 122, duration: 1400, ease: 'Sine.easeInOut' });
                this.tweens.add({ targets: this.epiDim, alpha: 0, duration: 2200 });
                this.tweens.add({ targets: this.epiBeam, alpha: 0.42, duration: 2200 });
                this.tweens.add({ targets: this.epiSun, alpha: 0.45, duration: 2200 });
                SFX.web();
                this.epiSay(EPILOGUE.curtain);
            } else if (near.key === 'stick') {
                ep.stick = true;
                this.epiCane.setVisible(false);
                this.hasStick = true;
                this.cameras.main.flash(400, 60, 60, 60);
                SFX.checkpoint();
                this.epiSay(EPILOGUE.stick);
            } else if (near.key === 'door') {
                if (!ep.stick) {
                    this.epiSay(EPILOGUE.missing, 1800);
                    return;
                }
                ep.door = true;
                this.openDoor();
            }
        }

        /** La puerta se abre: luz, y ella esperándolo. Él sale con su palo. */
        openDoor() {
            const RX = LEVEL.epilogue.x;
            this.state = 'outro';
            this.touchUI.forEach(o => o.setVisible(false));
            SFX.doorOpen();
            this.tweens.add({ targets: this.epiDoor, scaleX: 0.12, duration: 1300, ease: 'Sine.easeOut' });
            this.tweens.add({ targets: this.epiHall, alpha: 1, duration: 1300 });
            this.tweens.add({ targets: this.epiMom, alpha: 1, duration: 1500, delay: 500 });
            this.tweens.add({ targets: this.epiUnderDoor, alpha: 0.6, scaleY: 0.3, duration: 1300 });
            this.time.delayedCall(1400, () => {
                const v = this.epiVoice;
                this.tweens.killTweensOf(v);
                v.setText(EPILOGUE.answer, true).setPosition(this.player.body.center.x, 560 - ART.ROOM.floor - 135).setAlpha(0);
                this.tweens.add({ targets: v, alpha: 0.95, duration: 500 });
                this.tweens.add({ targets: v, alpha: 0, duration: 800, delay: 2000 });
            });
            this.time.delayedCall(3200, () => this.epiSay(EPILOGUE.leave, 3600));
            this.time.delayedCall(4600, () => { this.endWalk = 1; });
            this.time.delayedCall(6400, () => this.tweens.add({
                targets: this.whiteout, alpha: 1, duration: 2600, ease: 'Sine.easeIn',
                onComplete: () => {
                    this.cameras.main.setZoom(1);
                    this.zoomUI(1);
                    this.showCredits();
                }
            }));
        }

        /* =================================================================
         * PANEL DE VOLUMEN Y PAUSA (tecla V o el icono ♪)
         * ================================================================= */
        get panelOpen() { return !!(this.panel && this.panel.open); }

        createPanel() {
            this.panel = new VolumePanel(this, {
                hasPhysics: true,
                onRetry: () => { if (this.state === 'play') this.kill('restart'); }
            });
            this.volIcon = this.panel.icon;
        }

        togglePanel() { this.panel.toggle(); }
        panelKey(dx, dy) { this.panel.key(dx, dy); }

        /* =================================================================
         * BUCLE PRINCIPAL
         * ================================================================= */
        update(time, delta) {
            const dt = Math.min(delta / 1000, 1 / 30);
            if (this.roomCover || this.roomCoverOn) this.applyRoomCover();
            if (this.panelOpen) {                                   // juego en pausa mientras se ajusta el volumen
                this.grain.tilePositionX = Math.random() * 256;
                return;
            }
            this.t += dt;
            const cam = this.cameras.main;

            if (this.roomActive) this.updateRoom(dt);
            this.updateEpilogue(dt);
            // f60: cuántos fotogramas "de 60 Hz" caben en este; los factores por fotograma se elevan a f60
            // para que todo frene y se funda igual a 30, 60 o 144 Hz (a 60 Hz no cambia nada)
            const f60 = dt * 60;
            if (this.state !== 'dead') this.updatePlayer(dt);
            else this.player.body.setVelocityX(this.player.body.velocity.x * Math.pow(0.92, f60));
            if (!this.epi && this.state !== 'credits' && this.state !== 'leaving') {
                this.updateHazards(dt);
                this.updateStory(dt);
                this.updateNight(dt);
                this.updateCheckpoints();
                this.updateEnding(dt);
            }
            this.drawPlayer(dt);

            /* ---- cámara ----
             *  - Suavizado: Phaser aplica el lerp una vez por fotograma, así que a 144 Hz la cámara iba
             *    2.4 veces más "pegada" que a 60 y a 30 Hz se quedaba atrás. Se corrige el factor con f60
             *    (a 60 Hz queda el 0.075 de siempre).
             *  - Adelanto: con la zona muerta, al correr el niño iba pegado al borde de delante y se veía
             *    poco de lo que viene. Un pequeño adelanto (hasta 44 px, muy lento) lo deja casi centrado.
             *  Si otro código cambia el encuadre (título, reaparecer, epílogo) se toma su valor como base. */
            const fo = cam.followOffset, pb = this.player.body;
            if (fo.x !== this.camLookSet) this.camLook = 0;
            const baseX = fo.x + this.camLook;
            const runK = this.state === 'play' ? clamp((Math.abs(pb.velocity.x) - 60) / (P.speed - 60), 0, 1) : 0;
            this.camLook += (this.facing * 44 * runK - this.camLook) * (1 - Math.exp(-dt * 1.6));
            fo.x = baseX - this.camLook; this.camLookSet = fo.x;
            if (cam.lerp.x !== this.camLerpSet || cam.lerp.y !== this.camLerpSetY) { this.camLerpBX = cam.lerp.x; this.camLerpBY = cam.lerp.y; }
            cam.lerp.set(1 - Math.pow(1 - this.camLerpBX, f60), 1 - Math.pow(1 - this.camLerpBY, f60));
            this.camLerpSet = cam.lerp.x; this.camLerpSetY = cam.lerp.y;

            /* ---- parallax y atmósfera ---- */
            const sx = cam.scrollX, sy = cam.scrollY, t = this.t;
            // trozos del nivel: solo los que se ven (con margen por el zoom del epílogo y los temblores de cámara)
            const wv = cam.worldView, cx0 = Math.min(sx, wv.x) - 256, cx1 = Math.max(sx + VIEW_W, wv.right) + 256;
            for (const c of this.chunks) c.visible = c.x + 1024 > cx0 && c.x < cx1;
            for (const l of this.layers) {
                l.tilePositionX = sx * l.f + t * l.drift;
                l.y = -(sy - 50) * l.f * 0.6 + l.cropTop;
            }
            this.sun.x = VIEW_W * 0.62 - sx * 0.02;
            this.fg.tilePositionX = sx * 1.35;
            this.fg.y = VIEW_H - 400 - (sy - 50) * 1.3 + 60 + this.fg.cropTop;
            this.fogFront.tilePositionX = sx * 1.15 + t * 20;
            for (const r of this.rays) r.setAlpha(r.baseA * (0.75 + 0.25 * Math.sin(t * 0.6 + r.seed)));
            for (const m of this.motes) {
                const x = ((m.ox - sx * m.sf + Math.sin(t * 0.3 + m.seed) * 30) % (VIEW_W + 200) + VIEW_W + 200) % (VIEW_W + 200) - 100;
                const y = ((m.oy - sy * m.sf - t * 6 + Math.sin(t * 0.5 + m.seed) * 20) % VIEW_H + VIEW_H) % VIEW_H;
                m.setPosition(x, y).setAlpha(m.baseA * (0.6 + 0.4 * Math.sin(t * 1.3 + m.seed)));
            }

            const px = pb.center.x;

            this.updateMusic(dt);

            // textos de ayuda: aparecen al acercarse (0.05 por fotograma a 60 Hz)
            const hintK = 1 - Math.pow(0.95, f60);
            for (const h of this.hints) {
                const d = Math.abs(h.x - px);
                const target = this.state === 'play' ? clamp(1 - (d - 120) / 260, 0, 0.7) : 0;
                h.setAlpha(lerp(h.alpha, target, hintK));
            }

            // textos de humo: se quitan los destruidos sin crear un array nuevo cada fotograma
            const sm = this.smokes;
            let live = 0;
            for (let i = 0; i < sm.length; i++) if (!sm[i].dead) sm[live++] = sm[i];
            sm.length = live;
            for (let i = 0; i < live; i++) sm[i].draw(t);

            // grano + parpadeo de proyector antiguo (mismo ritmo de parpadeos por segundo a cualquier frecuencia)
            this.grain.tilePositionX = Math.random() * 256;
            this.grain.tilePositionY = Math.random() * 256;
            // (por debajo de 0.002 ya no se ve: se deja en 0 para no dibujar un rectángulo invisible a pantalla completa)
            const flk = REDUCED_MOTION ? 0 : (Math.random() < 0.06 * f60 ? Math.random() * 0.05 : this.flicker.alpha * Math.pow(0.8, f60));
            this.flicker.setAlpha(flk < 0.002 ? 0 : flk);
            if (this.grade) {
                const cm = this.grade.colorMatrix;
                const v = REDUCED_MOTION ? 0.97 : 0.97 + Math.sin(t * 23) * 0.006 + (Math.random() - 0.5) * 0.012;
                // La base (gris + contraste) se calcula una sola vez. El brillo solo escala las tres primeras
                // columnas de la matriz, así que basta con copiar la base escalada: da exactamente los mismos
                // números que reset() + grayscale() + contrast() + brightness(), sin crear arrays.
                if (this.gradeBase === undefined) {
                    cm.reset(); cm.grayscale(1); cm.contrast(0.1, true);
                    this.gradeBase = cm._matrix instanceof Float32Array && cm._matrix.length === 20 ? Float32Array.from(cm._matrix) : null;
                    this.gradeM = new Float32Array(20);
                }
                const B = this.gradeBase;
                if (B) {
                    const M = this.gradeM;
                    for (let i = 0; i < 20; i++) M[i] = i % 5 < 3 ? B[i] * v : B[i];
                    cm.set(M);
                } else {                                            // por si cambia la API interna de Phaser
                    cm.reset(); cm.grayscale(1); cm.contrast(0.1, true); cm.brightness(v, true);
                }
            }
        }
    }

    /* =====================================================================
     * 7. RECUERDOS VIVIDOS (escena «Recuerdo»)
     *   Escenas cortas del pasado que se abren desde un objeto del bosque.
     *   Más luz que el presente (bordes blancos, como una foto sobreexpuesta),
     *   el niño más pequeño y el abuelo como una silueta alta con lo suyo en
     *   la mano. Sin palabras: la escena cuenta la historia sola.
     *   El bosque se pausa mientras tanto y, al terminar, se vuelve al mismo lugar.
     *   Cada recuerdo se describe en VIGNETTES (posiciones y ritmo).
     * ===================================================================== */
    const MEM_GROUND = 600;
    // Cada recuerdo: tamaño de la escena, posiciones, ritmo y textos. El guion está en Recuerdo.script_<clave>.
    // Los textos nunca detienen el juego: aparecen y se desvanecen solos, como pensamientos.
    const VIGNETTES = {
        // La cerca: caminan, cruzan una cerca rota, alguien llama a lo lejos… y corren.
        // Al salir, el niño sigue corriendo en el bosque y la roca cae detrás de él.
        cerca: {
            width: 2500, kidX: 200, oldX: 400, fenceX: 960,
            walk: 112, kidWalk: 170, kidRun: 300, oldRun: 315,
            voiceAt: 1380,          // el abuelo se detiene aquí (ya pasaron la cerca)
            runFor: 900,            // lo que hay que correr hasta que todo se funde en blanco
            intro: 'Había una cerca por aquí…',                 // en el bosque, junto a la cerca, antes de entrar
            lines: {
                start: 'Él siempre sabía por dónde ir…',       // al empezar a caminar
                fence: '…o eso creía yo.',                      // al cruzar la cerca rota
                voice: 'Una voz, a lo lejos.',                  // cuando alguien llama
                run:   'Y de pronto, los dos corriendo.'        // al echar a correr
            }
            // al volver al bosque, corriendo: THOUGHTS.cerca
        },
        // Las moras: siguen corriendo, tropiezan y caen. Silencio… y la risa (la música se abre).
        // Al levantarse, el árbol de moras: el jugador recoge unas cuantas. Nadie tiene prisa por volver.
        moras: {
            width: 2300, kidX: 240, oldX: 330, treeX: 1300,
            kidWalk: 165, runSpeed: 290, walk: 95,
            fallAt: 640,            // aquí tropiezan
            picks: 4,               // moras que se recogen antes de que todo se vuelva luz
            intro: 'Este olor… lo conozco.',
            lines: {
                start: 'No sé quién tropezó primero.',
                fall:  'Esperé el regaño…',
                laugh: '…y llegó su risa. Y después la mía.',
                tree:  'Y ahí estaba.',
                end:   'Ninguno de los dos tuvo prisa por volver.'
            }
            // al volver al bosque: THOUGHTS.moras
        },
        // El tronco: la costumbre. Él sale sin nada en las manos y el bosque le presta una rama;
        // el niño busca la suya, más pequeña, y echan a andar juntos.
        tronco: {
            width: 2100, kidX: 200, oldX: 380, logX: 900,
            walk: 95, kidWalk: 160,
            intro: 'Siempre empezábamos por aquí…',
            lines: {
                start: 'Él salía con las manos libres…',
                pick:  'El bosque siempre le prestaba uno.',
                kid:   'Yo buscaba el mío, más pequeño…',
                sync:  '…para que nuestros pasos sonaran igual.'
            }
            // al volver al bosque: THOUGHTS.tronco
        },
        // Las huellas: la última caminata. Él va delante, cada vez más despacio; por más que el niño avance,
        // la distancia no se acorta, y la niebla (blanca, la del recuerdo) lo va borrando.
        // Al final solo queda, en el suelo, lo que llevaba en la mano.
        huellas: {
            width: 2700, kidX: 240, oldX: 560, kidWalk: 170, fog: true,
            fadeAt: 300, fadeLen: 1250,     // desde dónde y en cuánto camino se lo lleva la niebla
            intro: 'Estas huellas… las conozco.',
            lines: {
                start: 'Ese día, por más que corría,\nno lograba alcanzarlo.',
                near:  'Yo creía que siempre iba a estar ahí,\nunos pasos más adelante.',
                wait:  'Espérame…',
                end:   'Nunca supe cuál había sido\nnuestra última caminata.'
            }
            // al volver al bosque: THOUGHTS.huellas
        },
        // Luego: los días que se llenan. No es en el bosque, sino en su cuarto: algo vibra sobre el escritorio
        // y la única respuesta posible es «luego». Pasan los días por la ventana. Hasta que deja de sonar.
        luego: {
            room: true, width: 1280, kidX: 585, oldX: -400, kidH: 150,
            deskX: 455, buzzes: 4, autoAfter: 7,     // si no se contesta en ese tiempo, se pierde sola
            intro: 'Esa luz… todos los domingos.',
            lines: {
                start: 'Después, los días empezaron a llenarse.',
                l1:    'Siempre había algo urgente,\nalgo que no podía esperar.',
                l2:    'El próximo domingo, seguro.',
                l3:    'Él sí podía esperar.\nEso pensé.',
                end:   'Y un día dejó de sonar.'
            }
            // al volver al bosque: THOUGHTS.luego
        }
    };

    class Recuerdo extends Phaser.Scene {
        constructor() { super('Recuerdo'); }

        init(data) { this.key = data.key; this.isTouch = inputTouch = !!data.isTouch; this.onEnd = data.onEnd; }

        shake(ms, amt) { if (!REDUCED_MOTION) this.cameras.main.shake(ms, amt); }

        toast(msg) {
            this.toastText.setText(msg).setAlpha(1);
            this.tweens.killTweensOf(this.toastText);
            this.tweens.add({ targets: this.toastText, alpha: 0, delay: 1200, duration: 800 });
        }

        setTouchMode(on) {
            if (this.isTouch === on) return;
            this.isTouch = inputTouch = on;
            if (this.touchUI) this.touchUI.forEach(o => o.setVisible(on));
            if (this.skipText) this.skipText.setText(on ? 'salir del recuerdo' : 'Esc  ·  salir del recuerdo');
        }

        preload() {
            const T = this.textures;
            if (!T.exists('memGround')) T.addCanvas('memGround', ART.forestLayer({ w: 2048, h: VIEW_H, shade: '#060606', count: 0, minW: 1, maxW: 1, groundY: MEM_GROUND, seed: 5 }));
            if (!T.exists('memLight')) T.addCanvas('memLight', ART.memoryLight(VIEW_W, VIEW_H));
        }

        create() {
            const V = this.V = VIGNETTES[this.key];
            this.t = 0; this.done = false; this.phase = ''; this.phaseT = 0; this.idleT = 0;
            this.smokes = []; this.said = {}; this.shownAt = {}; this.lineQueue = []; this.curLine = null;
            this.control = true; this.canAct = false; this.actLabel = '';
            const pose = () => ({ rot: 0, sit: 0, bend: 0, torsoA: 0, headTilt: 0, bounce: 0, brace: false, stick: true });
            this.kid = Object.assign(pose(), { x: V.kidX, y: VIEW_H / 2, vx: 0, phase: 0, facing: 1 });   // y fija: la cámara solo lo sigue en horizontal
            this.old = Object.assign(pose(), { x: V.oldX, vx: 0, phase: 0, facing: 1 });
            const cam = this.cameras.main;
            cam.setBounds(0, 0, V.width, VIEW_H);
            cam.startFollow(this.kid, true, 0.06, 0.06, -170, 0);
            cam.setBackgroundColor('#ffffff');
            try { const cm = cam.filters.internal.addColorMatrix().colorMatrix; cm.grayscale(1); cm.brightness(1.12, true); cm.contrast(-0.12, true); }
            catch (e) { /* sin filtros: se ve igual, solo menos luminoso */ }

            if (V.room) {                             // su cuarto, de noche: la misma habitación del principio
                const R = ART.ROOM, sc = 0.6;
                this.add.image(VIEW_W / 2, MEM_GROUND, 'roomBg').setScale(sc).setOrigin(R.ox / R.w, (R.oy + R.floor) / R.h);
                this.add.rectangle(0, MEM_GROUND + 2, VIEW_W, VIEW_H, 0x0a0a0a).setOrigin(0);
                // la ventana: por ella pasan los días
                this.winX = VIEW_W / 2 - 200 * sc * 2; this.winY = MEM_GROUND - 250;
                this.winLight = this.add.image(this.winX, this.winY, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(2.6).setAlpha(0.15);
                this.dayShade = this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x000000).setOrigin(0).setScrollFactor(0).setAlpha(0.18);
                this.layers = [];
            } else {
                // el mismo bosque, pero más claro y lejano
                this.add.image(0, 0, 'sky').setOrigin(0).setScrollFactor(0);
                this.layers = [['forest1', 0.12, 0.7, 0], ['fog1', 0.18, 1, 6], ['forest2', 0.28, 0.75, 0], ['fog2', 0.4, 1, 10],
                               ['forest3', 0.52, 0.8, 0], ['fog3', 0.66, 0.9, 14], ['forest4', 0.78, 0.85, 0]]
                    .map(([k, f, a, d]) => {
                        const ts = this.add.tileSprite(0, 0, VIEW_W, VIEW_H, k).setOrigin(0).setScrollFactor(0).setAlpha(a); ts.f = f; ts.drift = d;
                        if (k.startsWith('fog')) ts.y = cropTileSprite(ts);           // la niebla: solo su franja
                        return ts;
                    });
                this.add.tileSprite(0, 0, V.width, VIEW_H, 'memGround').setOrigin(0);
            }
            if (V.fenceX) this.add.image(V.fenceX, MEM_GROUND + 6, 'fence').setOrigin(0.5, 1).setScale(0.5);
            if (V.treeX) {                            // el árbol de moras: la zarza grande, enorme a ojos de un niño
                this.treeGlow = this.add.image(V.treeX, MEM_GROUND - 140, 'glow').setScale(3.2).setAlpha(0.35);
                // un poco gris, como más al fondo: así las siluetas negras se leen delante de él
                this.add.image(V.treeX, MEM_GROUND + 10, 'brambleBig').setOrigin(0.5, 1).setScale(1.7).setAlpha(0.6);
            }
            if (V.logX) {                             // el tronco caído y, en el suelo, unas ramitas
                this.add.image(V.logX, MEM_GROUND + 8, 'log').setOrigin(0.5, 1).setScale(0.55).setAlpha(0.6);  // gris: más al fondo
                this.twigs = [[140, 46, -0.1], [168, 30, 0.2], [192, 38, -0.25], [214, 26, 0.12]];            // pasado el tronco, donde se detiene el niño
            }
            if (V.fog) {                              // él se dibuja detrás de una niebla blanca; el niño, delante
                this.gOld = this.add.graphics();
                this.fogRect = this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0xf3f3ef).setOrigin(0).setScrollFactor(0).setAlpha(0);
            }
            // luz suave detrás del niño cuando hay algo oscuro detrás (para que no se pierda)
            this.kidLight = this.add.image(0, 0, 'glow').setScale(0.9, 1.15).setAlpha(0);
            this.g = this.add.graphics();
            this.fgLayer = this.add.tileSprite(0, VIEW_H - 300, VIEW_W, 420, 'fg').setOrigin(0).setScrollFactor(0).setAlpha(V.room ? 0 : 0.55);
            this.fgLayer.y += cropTileSprite(this.fgLayer);
            this.add.image(0, 0, 'memLight').setOrigin(0).setScrollFactor(0);
            this.grain = this.add.tileSprite(0, 0, VIEW_W, VIEW_H, 'grain').setOrigin(0).setScrollFactor(0).setAlpha(0.045);
            const serif = '"Cormorant Garamond", Georgia, serif';
            this.hint = this.add.text(0, 0, '→', { fontFamily: serif, fontSize: '34px', color: '#1a1a1a' }).setOrigin(0.5).setAlpha(0);
            this.actPrompt = this.add.text(0, 0, '', { fontFamily: serif, fontStyle: 'italic', fontSize: '22px', color: '#0a0a0a', stroke: 'rgba(255,255,255,0.55)', strokeThickness: 3 }).setOrigin(0.5).setAlpha(0);
            this.berries = [];                        // moras que vuelan del árbol a la mano
            if (V.room) this.phoneGlow = this.add.image(V.deskX - 20, MEM_GROUND - 66, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(0.9, 0.6).setAlpha(0);
            this.white = this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0xf6f6f2).setOrigin(0).setScrollFactor(0).setAlpha(1);
            this.tweens.add({ targets: this.white, alpha: 0, duration: 1400, ease: 'Sine.easeOut' });

            // salir del recuerdo cuando se quiera, sonido y controles adaptables
            const skip = this.skipText = this.add.text(VIEW_W - 76, 26, this.isTouch ? 'salir del recuerdo' : 'Esc  ·  salir del recuerdo', {
                fontFamily: serif, fontStyle: 'italic', fontSize: '18px', color: '#2a2a2a'
            }).setOrigin(1, 0).setScrollFactor(0).setAlpha(0.55).setInteractive({ useHandCursor: true });
            skip.on('pointerdown', () => this.finish(false, 600, false));

            this.toastText = this.add.text(28, VIEW_H - 24, '', {
                fontFamily: serif, fontSize: '20px', fontStyle: 'italic', color: '#1a1a1a',
                stroke: 'rgba(255,255,255,0.65)', strokeThickness: 3
            }).setOrigin(0, 1).setScrollFactor(0).setDepth(52).setAlpha(0);

            this.panel = new VolumePanel(this, { iconX: VIEW_W - 34, iconY: 28 });
            this.panel.icon.setColor('#2a2a2a').setAlpha(0.6);

            const kb = this.input.keyboard;
            this.keys = kb.addKeys({ left: 'LEFT', right: 'RIGHT', a: 'A', d: 'D' });
            kb.on('keydown-ESC', () => {
                if (this.panel.open) this.panel.toggle();
                else this.finish(false, 600, false);
            });
            kb.on('keydown-V', () => this.panel.toggle());
            kb.on('keydown-M', () => this.toast(SFX.toggleMute() ? 'sonido apagado' : 'sonido encendido'));
            kb.on('keydown-F', () => {
                const sc = this.scale;
                if (sc.isFullscreen) sc.stopFullscreen(); else sc.startFullscreen();
            });
            kb.on('keydown-UP', () => this.panel.key(0, -1));
            kb.on('keydown-W', () => this.panel.key(0, -1));
            kb.on('keydown-DOWN', () => this.panel.key(0, 1));
            kb.on('keydown-S', () => this.panel.key(0, 1));
            kb.on('keydown-LEFT', () => this.panel.key(-1, 0));
            kb.on('keydown-A', () => this.panel.key(-1, 0));
            kb.on('keydown-RIGHT', () => this.panel.key(1, 0));
            kb.on('keydown-D', () => this.panel.key(1, 0));
            kb.on('keydown', e => {
                if (!['KeyV', 'KeyF', 'KeyM', 'Escape'].includes(e.code)) this.setTouchMode(false);
            });
            const act = () => { if (!this.panel.open && this.canAct && !this.done) this.act(); };
            ['keydown-E', 'keydown-ENTER', 'keydown-SPACE', 'keydown-UP', 'keydown-W'].forEach(ev => kb.on(ev, act));
            this.input.on('pointerdown', p => {
                if (p.event && p.event.pointerType === 'touch') this.setTouchMode(true);
            });
            this.input.addPointer(2);

            this.touchUI = [];
            const mk = (x, label) => {
                const c = this.add.circle(x, VIEW_H - 100, 58, 0x000000, 0.06).setScrollFactor(0).setStrokeStyle(2, 0x000000, 0.25);
                const t = this.add.text(x, VIEW_H - 100, label, { fontFamily: 'Georgia, serif', fontSize: '34px', color: '#111' }).setOrigin(0.5).setAlpha(0.45).setScrollFactor(0);
                this.touchUI.push(c, t);
            };
            mk(110, '←'); mk(250, '→');
            // «…» para interactuar dentro del recuerdo (recoger moras)
            this.actBtn = this.add.circle(VIEW_W - 120, VIEW_H - 100, 50, 0x000000, 0.06).setScrollFactor(0)
                .setStrokeStyle(2, 0x000000, 0.4).setAlpha(0).setInteractive();
            this.actBtnT = this.add.text(VIEW_W - 120, VIEW_H - 108, '…', { fontFamily: 'Georgia, serif', fontSize: '42px', color: '#111' })
                .setOrigin(0.5).setScrollFactor(0).setAlpha(0);
            this.actBtn.on('pointerdown', act);
            this.touchUI.push(this.actBtn, this.actBtnT);
            this.touchUI.forEach(o => o.setVisible(this.isTouch));

            // la música se abre: el pasado suena más cerca
            SFX.setMusic(0.8, 6000, 1.2);
            this['start_' + this.key]();
        }

        /** Un pensamiento del niño que pasa por la escena: se condensa, espera en cola si hace falta y se va. */
        say(key) {
            const text = this.V.lines && this.V.lines[key];
            if (!text || this.said[key] || this.done) return;
            this.said[key] = true;
            this.lineQueue.push({ key, text });
        }

        updateLines(dt) {
            if (!this.curLine && this.lineQueue.length && !this.done) {
                const { key, text } = this.lineQueue.shift();
                const obj = new SmokeText(this, VIEW_W / 2, 190, text, { fontSize: '30px', dark: true })
                    .setScrollFactor(0).setDepth(20).setAlpha(0);
                const hold = obj.revealTime + Math.max(1.8, 1.0 + text.length * 0.045);
                const c = this.curLine = { key, obj, age: 0, hold, fading: false };
                this.shownAt[key] = this.t;
                this.tweens.add({ targets: obj, alpha: 0.9, duration: 650 });
            }
            const c = this.curLine;
            if (!c) return;
            c.age += dt;
            const minRead = c.obj.revealTime + 1.1;
            const shouldFade = !c.fading && (c.age >= c.hold || (this.lineQueue.length > 0 && c.age >= minRead));
            if (shouldFade) {
                c.fading = true;
                this.tweens.killTweensOf(c.obj);
                this.tweens.add({
                    targets: c.obj, alpha: 0, duration: this.lineQueue.length > 0 ? 380 : 850,
                    onComplete: () => { c.obj.destroy(); if (this.curLine === c) this.curLine = null; }
                });
            }
        }

        readDir() {
            const k = this.keys;
            let l = k.left.isDown || k.a.isDown, r = k.right.isDown || k.d.isDown;
            if (this.isTouch) this.input.manager.pointers.forEach(p => {
                if (!p.isDown || p.y < VIEW_H * 0.45) return;
                if (p.x < 180) l = true; else if (p.x < 360) r = true;
            });
            return (r ? 1 : 0) - (l ? 1 : 0);
        }

        setPhase(p) { this.phase = p; this.phaseT = 0; }
        ease(dt, k) { return 1 - Math.exp(-dt * k); }

        update(time, delta) {
            if (this.panel && this.panel.open) {
                this.grain.tilePositionX = Math.random() * 256; this.grain.tilePositionY = Math.random() * 256;
                return;
            }
            const dt = Math.min(delta / 1000, 1 / 30), kid = this.kid, old = this.old;
            this.t += dt; this.phaseT += dt;

            /* ---- el niño: lo mueve el jugador cuando el guion lo deja (sin saltos ni peligros) ---- */
            const dir = this.done || !this.control ? 0 : this.readDir();
            if (this.control) {
                kid.vx += (dir * this.maxV - kid.vx) * this.ease(dt, 9);
                if (Math.abs(kid.vx) > 8) kid.facing = Math.sign(kid.vx);
            }
            this.idleT = dir || !this.control ? 0 : this.idleT + dt;

            /* ---- el guion de este recuerdo ---- */
            this['script_' + this.key](dt, dir);
            this.updateLines(dt);

            kid.x = clamp(kid.x + kid.vx * dt, 60, this.V.width - 60);
            old.x += old.vx * dt;
            kid.x = Math.min(kid.x, old.x - this.behind);                         // el niño va detrás de él
            this.stepWalker(kid, dt, true);
            this.stepWalker(old, dt, false);

            /* ---- pistas discretas ---- */
            const showHint = !this.done && this.control && !this.canAct && this.idleT > this.hintAfter;
            this.hint.setPosition(kid.x + 70, MEM_GROUND - 120 + Math.sin(this.t * 3) * 4)
                .setAlpha(lerp(this.hint.alpha, showHint ? 0.55 : 0, this.ease(dt, 4)));
            const showAct = this.canAct && !this.done;
            if (showAct) this.actPrompt.setText(this.isTouch ? (this.actTouch || 'toca  …  para ' + this.actLabel) : 'E  ·  ' + this.actLabel);
            this.actPrompt.setPosition(this.actX || kid.x, this.actY || MEM_GROUND - 330)
                .setAlpha(lerp(this.actPrompt.alpha, showAct ? 0.55 + 0.15 * Math.sin(this.t * 2.4) : 0, this.ease(dt, 6)));
            if (this.actBtn) { const a = lerp(this.actBtn.alpha, showAct ? 1 : 0, this.ease(dt, 8)); this.actBtn.setAlpha(a); this.actBtnT.setAlpha(a * 0.8); }

            /* ---- dibujo ---- */
            const dark = this.V.treeX || this.V.logX;              // algo oscuro detrás: el árbol o el tronco
            const nearTree = dark && Math.abs(kid.x - dark) < 260;
            this.kidLight.setPosition(kid.x, MEM_GROUND - 40)
                .setAlpha(lerp(this.kidLight.alpha, nearTree && !this.done ? 0.85 : 0, this.ease(dt, 4)));
            const g = this.g; g.clear();
            const go = this.gOld || g;
            if (go !== g) { go.clear(); go.setAlpha(this.oldAlpha == null ? 1 : this.oldAlpha); }
            if (!old.gone) this.drawWalker(go, old, 136, true);
            if (this.V.room) this.drawDesk(g);
            this.drawWalker(g, kid, this.V.kidH || 74, false);
            if (this.stickX && !this.stickTaken) {                          // lo que llevaba en la mano, en el suelo
                g.lineStyle(4.5, 0x050505, 1); g.lineBetween(this.stickX - 34, MEM_GROUND - 1, this.stickX + 36, MEM_GROUND - 7);
            }
            if (this.twigs) {                                               // las ramitas del suelo
                g.lineStyle(3, 0x070707, 1);
                for (const [dx, len, a] of this.twigs) {
                    const x0 = this.V.logX + dx, y0 = MEM_GROUND + 1;
                    g.lineBetween(x0, y0, x0 + Math.cos(a) * len, y0 - Math.abs(Math.sin(a)) * len * 0.3 - 2);
                }
            }
            for (let i = this.berries.length - 1; i >= 0; i--) {             // moras volando hacia la mano
                const b = this.berries[i]; b.t += dt * 1.8;
                if (b.t >= 1) { this.berries.splice(i, 1); continue; }
                const e = 1 - Math.pow(1 - b.t, 2), x = lerp(b.x, kid.x + 14, e), y = lerp(b.y, MEM_GROUND - 52, e) - Math.sin(b.t * Math.PI) * 60;
                g.fillStyle(0x0b0b0b, 1); g.fillCircle(x, y, 4.5); g.fillStyle(0xdedede, 0.9); g.fillCircle(x - 1.4, y - 1.6, 1.4);
            }
            const sx = this.cameras.main.scrollX;
            for (const l of this.layers) l.tilePositionX = sx * l.f + this.t * l.drift;
            this.fgLayer.tilePositionX = sx * 1.35;
            this.grain.tilePositionX = Math.random() * 256; this.grain.tilePositionY = Math.random() * 256;
            const sm = this.smokes; let live = 0;
            for (let i = 0; i < sm.length; i++) if (!sm[i].dead) sm[live++] = sm[i];
            sm.length = live;
            for (let i = 0; i < live; i++) sm[i].draw(this.t);
        }

        /* ------------------------------------------------------------------
         * Guion: la cerca
         * ------------------------------------------------------------------ */
        start_cerca() {
            this.setPhase('walk'); this.maxV = this.V.kidWalk; this.behind = 36; this.hintAfter = 3;
            this.time.delayedCall(1300, () => this.say('start'));
        }

        script_cerca(dt) {
            const V = this.V, kid = this.kid, old = this.old, gap = old.x - kid.x;
            if (V.fenceX && kid.x > V.fenceX + 20) this.say('fence');
            if (this.phase === 'walk') {
                const wait = gap > 250;                                           // si el niño se queda atrás, lo espera
                old.vx += ((wait ? 0 : V.walk) - old.vx) * this.ease(dt, 4);
                old.facing = wait && this.phaseT > 1 ? -1 : 1;
                if (old.x >= V.voiceAt && kid.x > V.fenceX + 140) this.setPhase('voice');
            } else if (this.phase === 'voice') {
                old.vx *= Math.exp(-dt * 6);
                if (this.phaseT > 0.4 && !this.called1) { this.called1 = true; SFX.distantCall(); }
                if (this.phaseT > 0.5) this.say('voice');
                if (this.phaseT > 1.2) old.facing = -1;                          // se vuelve hacia la voz
                if (this.phaseT > 2.0 && !this.called2) { this.called2 = true; SFX.distantCall(); this.shake(260, 0.003); }
                if (this.phaseT > 2.6) {
                    this.setPhase('run'); this.runFrom = kid.x; old.facing = 1; SFX.memoryPage(); this.say('run');
                    this.maxV = V.kidRun; this.behind = 70; this.hintAfter = 1.2;
                }
            } else if (this.phase === 'run') {
                old.vx += ((gap > 320 ? 120 : V.oldRun) - old.vx) * this.ease(dt, 5);
                SFX.setMusic(0.95, 12000, 0.8);
                const k = clamp((kid.x - this.runFrom) / V.runFor, 0, 1);
                if (!this.done) this.white.setAlpha(Math.max(0, (k - 0.35) / 0.65) ** 2 * 0.85);
                if (k >= 1 && (!this.shownAt.run || this.t - this.shownAt.run > 2.5)) this.finish(true);
            }
        }

        /* ------------------------------------------------------------------
         * Guion: las moras
         * ------------------------------------------------------------------ */
        start_moras() {
            const V = this.V;
            this.setPhase('run'); this.control = false; this.behind = 40; this.hintAfter = 3; this.maxV = V.kidWalk;
            this.kid.vx = V.runSpeed; this.old.vx = V.runSpeed; this.picked = 0;
            SFX.setMusic(0.9, 9000, 0.6);
            this.time.delayedCall(500, () => this.say('start'));
        }

        script_moras(dt) {
            const V = this.V, kid = this.kid, old = this.old, P = this.phase, T = this.phaseT, e = k => this.ease(dt, k);
            if (P === 'run') {                                     // siguen corriendo, como si escaparan todavía
                kid.vx = V.runSpeed; old.vx = V.runSpeed;
                if (kid.x >= V.fallAt) {
                    this.setPhase('fall'); kid.brace = true; old.brace = true;
                    SFX.land(1); this.time.delayedCall(160, () => SFX.land(1)); this.shake(220, 0.006);
                }
            } else if (P === 'fall') {                             // tropiezan: se van de bruces, con las manos por delante
                kid.vx *= Math.exp(-dt * 4); old.vx *= Math.exp(-dt * 4);
                kid.rot = lerp(kid.rot, 1.45, e(10));
                if (T > 0.16) old.rot = lerp(old.rot, 1.36, e(8));
                if (T > 0.9) { this.setPhase('still'); SFX.setMusic(0.3, 800, 0.5); }
            } else if (P === 'still') {                            // silencio, en el suelo
                kid.vx = old.vx = 0;
                if (T > 0.5) this.say('fall');
                if (T > 2.3) { this.setPhase('situp'); kid.brace = false; old.brace = false; }
            } else if (P === 'situp') {                            // se dan la vuelta y se quedan sentados en el suelo
                kid.rot = lerp(kid.rot, 0, e(5)); kid.sit = lerp(kid.sit, 1, e(5));
                if (T > 0.25) { old.rot = lerp(old.rot, 0, e(4)); old.sit = lerp(old.sit, 1, e(4)); }
                old.facing = -1;                                   // se miran
                if (T > 1.1) { kid.rot = old.rot = 0; kid.sit = old.sit = 1; this.setPhase('laugh'); SFX.setMusic(0.98, 15000, 0.7); }
            } else if (P === 'laugh') {                            // la risa: se echan hacia atrás, se sacuden, se agarran la barriga
                const k = clamp(T / 0.6, 0, 1) * (1 - clamp((T - 3.6) / 0.6, 0, 1));
                const a = Math.sin(this.t * 13), b = Math.sin(this.t * 11 + 1.2);
                kid.torsoA = (-0.3 + a * 0.16) * k; kid.headTilt = (0.55 + a * 0.18) * k;
                old.torsoA = (-0.22 + b * 0.12) * k; old.headTilt = (0.45 + b * 0.15) * k;
                kid.bounce = Math.abs(a) * 3 * k; old.bounce = Math.abs(b) * 3.5 * k;
                if (T > 0.4) this.say('laugh');
                if (T > 4.2) this.setPhase('rise');
            } else if (P === 'rise') {                             // se levantan
                for (const w of [kid, old]) { w.sit = lerp(w.sit, 0, e(4)); w.torsoA = lerp(w.torsoA, 0, e(5)); w.headTilt = lerp(w.headTilt, 0, e(5)); w.bounce = 0; }
                if (T > 1.2) { kid.sit = old.sit = kid.torsoA = old.torsoA = kid.headTilt = old.headTilt = 0; old.facing = 1; this.setPhase('walk'); this.control = true; }
            } else if (P === 'walk' || P === 'pick') {             // el árbol de moras: él se adelanta y se queda ahí
                const goal = V.treeX + 70, arrived = old.x >= goal - 2;
                old.vx = arrived ? 0 : (old.x - kid.x > 260 ? 0 : V.walk);
                old.facing = arrived ? -1 : 1;
                if (kid.x > V.treeX - 560) this.say('tree');
                const near = arrived && Math.abs(kid.x - V.treeX) < 140;
                this.canAct = near && this.picked < V.picks; this.actLabel = 'recoger'; this.actX = V.treeX;
                if (this.picked >= V.picks && P !== 'pick') { this.setPhase('pick'); }
                if (P === 'pick') {
                    if (T > 1.0) this.say('end');
                    if (T > 5.5) this.finish(false, 2600);       // todo se vuelve luz, despacio
                }
            }
            if (this.treeGlow) this.treeGlow.setAlpha(lerp(this.treeGlow.alpha, 0.3 + 0.08 * Math.sin(this.t * 1.6), this.ease(dt, 2)));
        }

        /* ------------------------------------------------------------------
         * Guion: el tronco (la costumbre)
         *   Él sale con las manos vacías, se agacha junto a un tronco caído y
         *   recoge una rama del suelo. El niño busca la suya, más pequeña, y
         *   echan a andar juntos: sus pasos y los golpecitos suenan a la vez.
         * ------------------------------------------------------------------ */
        start_tronco() {
            this.setPhase('walk'); this.maxV = this.V.kidWalk; this.behind = 80; this.hintAfter = 3;   // un poco más atrás: así se arrodillan sin taparse
            this.old.stick = false; this.kid.stick = false; this.kidPick = null;
            this.time.delayedCall(1300, () => this.say('start'));
        }

        script_tronco(dt) {
            const V = this.V, kid = this.kid, old = this.old, P = this.phase, T = this.phaseT, gap = old.x - kid.x;
            const spot = V.logX + 180;                             // donde están las ramitas
            const ramp = (v, a, b) => clamp((v - a) / (b - a), 0, 1), sm = v => v * v * (3 - 2 * v);
            if (P === 'walk') {                                    // él va delante, sin nada en las manos
                const goal = V.logX + 330, arrived = old.x >= goal - 2, wait = gap > 360;   // al otro lado del tronco, con espacio para el niño
                if (old.itemX == null) { old.itemX = goal + 136 * 0.2325; old.itemShown = true; }   // su rama, en el suelo, donde llegará su mano
                old.vx += ((arrived || wait ? 0 : V.walk) - old.vx) * this.ease(dt, 4);
                old.facing = wait && this.phaseT > 1 ? -1 : 1;
                if (arrived && !wait) { old.vx = 0; this.setPhase('bend'); }
            } else if (P === 'bend') {                             // hinca una rodilla despacio, recoge la rama, se levanta apoyándose y la prueba
                old.vx = 0;
                old.bend = ramp(T, 0, 0.85) * (1 - ramp(T, 1.55, 2.4));
                old.reach = sm(ramp(T, 0.7, 1.05)) * (1 - sm(ramp(T, 1.15, 1.5)));
                old.push = sm(ramp(T, 1.45, 1.75)) * (1 - sm(ramp(T, 2.1, 2.5)));     // la mano en la rodilla para subir
                if (T > 1.05 && !old.stick) { old.stick = true; SFX.step(); }
                if (T > 1.4) this.say('pick');
                if (T > 2.75 && !this.tap1) { this.tap1 = true; SFX.tick(); }
                if (T > 3.1 && !this.tap2) { this.tap2 = true; SFX.tick(); }
                if (T > 3.55) { old.bend = old.reach = old.push = 0; old.itemX = null; this.setPhase('wait'); }
            } else if (P === 'wait') {                             // lo espera: ahora le toca al niño
                old.vx = 0; old.facing = -1;
                const near = Math.abs(kid.x - spot) < 75 && !kid.stick && this.kidPick === null;
                this.canAct = near; this.actLabel = 'buscar el tuyo'; this.actX = spot;
                if (this.kidPick !== null) {                       // él también hinca una rodilla, más rápido
                    const k = this.kidPick += dt;
                    if (kid.itemX == null && this.twigs.length) {  // la ramita más cercana a donde llegará su mano
                        const want = kid.x + kid.facing * 74 * 0.2325;
                        let best = 0, bd = Infinity;
                        this.twigs.forEach(([dx, len, a], i) => { const d = Math.abs(V.logX + dx + Math.cos(a) * len * 0.25 - want); if (d < bd) { bd = d; best = i; } });
                        const [dx, len, a] = this.twigs[best];
                        this.pickTwig = best;
                        kid.itemX = clamp(V.logX + dx + Math.cos(a) * len * 0.25, want - 12, want + 12);
                    }
                    kid.bend = ramp(k, 0, 0.38) * (1 - ramp(k, 0.75, 1.15));
                    kid.reach = sm(ramp(k, 0.25, 0.45)) * (1 - sm(ramp(k, 0.52, 0.75)));
                    if (k > 0.45 && !kid.stick) { kid.stick = true; if (this.twigs.length) this.twigs.splice(this.pickTwig || 0, 1); SFX.berry(2); }
                    if (k > 1.25) { kid.bend = kid.reach = 0; kid.itemX = null; this.control = true; this.setPhase('together'); this.say('kid'); old.facing = 1; }
                }
            } else if (P === 'together') {                         // echan a andar juntos
                old.vx += ((gap > 200 ? 0 : V.walk) - old.vx) * this.ease(dt, 4);
                old.facing = 1;
                if (kid.x > V.logX + 380) this.say('sync');
                if (this.shownAt.sync && !this.syncAt) this.syncAt = this.t;
                if (this.syncAt && this.t - this.syncAt > 3.6) this.finish(false, 2200);
            }
        }

        /* ------------------------------------------------------------------
         * Guion: las huellas (la última caminata)
         * ------------------------------------------------------------------ */
        start_huellas() {
            this.setPhase('walk'); this.maxV = this.V.kidWalk; this.behind = 150; this.hintAfter = 2.5;
            this.kid.stick = false; this.kidPick = null; this.oldAlpha = 1;
            this.time.delayedCall(1300, () => this.say('start'));
        }

        script_huellas(dt) {
            const V = this.V, kid = this.kid, old = this.old, P = this.phase, T = this.phaseT;
            const ramp = (x, a, b) => clamp((x - a) / (b - a), 0, 1), sm = x => x * x * (3 - 2 * x);
            if (P === 'walk') {
                const k = ramp(kid.x, V.fadeAt, V.fadeAt + V.fadeLen);         // cuanto más avanza, más niebla
                const slow = lerp(80, 36, k);                                  // él, cada vez más despacio
                // por más que el niño avance, la distancia no se acorta: si acelera, él también
                old.vx = old.x - kid.x < 330 ? Math.max(slow, kid.vx) : slow;
                old.facing = 1;
                this.oldAlpha = 1 - sm(k) * 0.97;
                this.fogRect.setAlpha(sm(k) * 0.55);
                SFX.setMusic(lerp(0.8, 0.4, k), lerp(6000, 1300, k), 0.6);
                if (k > 0.22) this.say('near');
                if (k > 0.86) this.say('wait');
                if (k >= 1) {                                                  // ya no está
                    this.setPhase('gone'); old.gone = true; old.vx = 0;
                    this.stickX = kid.x + 250;
                    this.leftGlow = this.add.image(this.stickX, MEM_GROUND - 8, 'glow').setScale(1.6, 0.55).setAlpha(0);
                }
            } else if (P === 'gone') {                                         // en el suelo, brillando, lo que llevaba
                this.fogRect.setAlpha(lerp(this.fogRect.alpha, 0.3, this.ease(dt, 1.5)));
                this.leftGlow.setAlpha(lerp(this.leftGlow.alpha, 0.8 + 0.15 * Math.sin(this.t * 2.2), this.ease(dt, 2)));
                const near = Math.abs(kid.x - this.stickX) < 80 && !kid.stick && this.kidPick === null;
                this.canAct = near; this.actLabel = 'recogerlo'; this.actX = this.stickX;
                if (this.kidPick !== null) {                                   // se arrodilla y lo recoge
                    const k = this.kidPick += dt;
                    kid.bend = ramp(k, 0, 0.5) * (1 - ramp(k, 1.2, 1.7));
                    kid.reach = sm(ramp(k, 0.35, 0.6)) * (1 - sm(ramp(k, 0.72, 1.0)));
                    if (k > 0.62 && !kid.stick) { kid.stick = true; this.stickTaken = true; SFX.checkpoint(); }
                    if (k > 1.8) { kid.bend = kid.reach = 0; kid.itemX = null; this.control = true; this.setPhase('end'); this.say('end'); }
                }
            } else if (P === 'end') {
                this.leftGlow.setAlpha(lerp(this.leftGlow.alpha, 0, this.ease(dt, 1.5)));
                if (this.shownAt.end && this.t - this.shownAt.end > 4.2 && T > 4.4) this.finish(false, 2600);
            }
        }

        /* ------------------------------------------------------------------
         * Guion: luego (los días que se llenan)
         *   El niño, ya más grande, inclinado sobre el escritorio. Algo vibra.
         *   La única respuesta es «luego». Pasan los días por la ventana.
         *   Después del último «luego», ya no vuelve a sonar.
         * ------------------------------------------------------------------ */
        start_luego() {
            const kid = this.kid;
            this.setPhase('work'); this.control = false; this.behind = -9999; this.hintAfter = 99;
            kid.stick = false; kid.facing = -1; kid.torsoA = 0.32; this.old.gone = true;
            this.buzzN = 0; this.cameras.main.stopFollow(); this.cameras.main.setScroll(0, 0);
            this.time.delayedCall(1000, () => this.say('start'));
        }

        script_luego(dt) {
            const V = this.V, kid = this.kid, P = this.phase, T = this.phaseT;
            kid.vx = 0; kid.bounce = Math.abs(Math.sin(this.t * 2.2)) * 0.8;     // escribe, inclinado
            this.phoneOn = P === 'buzz';
            if (P === 'work') {
                if (T > (this.buzzN === 0 ? 3.2 : 1.6)) { this.setPhase('buzz'); this.buzzN++; this.nextBuzz = 0; }
            } else if (P === 'buzz') {                                         // vibra: la única respuesta es «luego»
                this.nextBuzz -= dt;
                if (this.nextBuzz <= 0) { SFX.buzz(); this.nextBuzz = 1.1; }
                this.canAct = T > 0.5; this.actLabel = 'luego'; this.actTouch = 'toca  …  ·  luego'; this.actX = kid.x + 150; this.actY = MEM_GROUND - 230;   // sobre la pared clara
                if (T > V.autoAfter) this.act();                               // si no se contesta, también se pierde
            } else if (P === 'days') {                                         // pasan los días por la ventana
                const day = 0.5 + 0.5 * Math.sin(T * 7.5);
                this.winLight.setAlpha(0.1 + day * 0.55); this.dayShade.setAlpha(0.32 - day * 0.24);
                if (Math.floor(T * 2.4) !== this.lastTick) { this.lastTick = Math.floor(T * 2.4); SFX.clock(this.lastTick % 2 === 1); }
                if (T > 2.3) { this.winLight.setAlpha(0.15); this.dayShade.setAlpha(0.18); this.setPhase('work'); }
            } else if (P === 'silence') {                                      // ya no vuelve a sonar
                this.dayShade.setAlpha(lerp(this.dayShade.alpha, 0.4, this.ease(dt, 0.6)));
                kid.torsoA = lerp(kid.torsoA, 0, this.ease(dt, 1.2)); kid.facing = -1;
                if (T > 2.6) this.say('end');
                if (this.shownAt.end && this.t - this.shownAt.end > 3.8 && T > 7) this.finish(false, 2800);
            }
            this.phoneGlow.setAlpha(lerp(this.phoneGlow.alpha, this.phoneOn ? 0.65 + 0.25 * Math.sin(this.t * 18) : 0, this.ease(dt, 8)));
        }

        /** El escritorio bajo la ventana, papeles y lo que vibra encima. */
        drawDesk(g) {
            const x = this.V.deskX, y = MEM_GROUND + 2, C = 0x080808;
            g.fillStyle(C, 1);
            g.fillRect(x - 90, y - 62, 190, 9);                                // tablero
            g.fillRect(x - 84, y - 54, 7, 54); g.fillRect(x + 86, y - 54, 7, 54);   // patas
            g.fillRect(x + 20, y - 76, 46, 14); g.fillRect(x + 26, y - 84, 36, 8);  // libros apilados
            g.lineStyle(2, C, 1); g.lineBetween(x - 70, y - 64, x - 40, y - 66); g.lineBetween(x - 66, y - 67, x - 34, y - 68);   // papeles
            const j = this.phoneOn ? Math.sin(this.t * 70) * 1.6 : 0;          // tiembla al vibrar
            g.fillStyle(0x050505, 1); g.fillRect(x - 32 + j, y - 70, 24, 8);
            if (this.phoneOn) { g.fillStyle(0xf2f2ee, 0.9); g.fillRect(x - 30 + j, y - 69, 20, 5); }
        }

        /** Interactuar dentro del recuerdo: recoger una mora, o buscar el palo propio. */
        act() {
            if (this.key === 'moras') {
                if (this.picked >= this.V.picks) return;
                this.picked++;
                SFX.berry(this.picked);
                this.berries.push({ x: this.V.treeX + (Math.random() - 0.5) * 120, y: MEM_GROUND - 120 - Math.random() * 90, t: 0 });
                if (this.treeGlow) this.treeGlow.setAlpha(0.6);
                this.kid.facing = Math.sign(this.V.treeX - this.kid.x) || 1;
            } else if (this.key === 'luego') {
                if (this.phase !== 'buzz') return;
                this.canAct = false;
                const n = this.buzzN;
                if (n >= this.V.buzzes) { this.setPhase('silence'); return; }
                this.say('l' + n);
                this.setPhase('days'); this.lastTick = -1;
            } else if (this.key === 'huellas') {
                if (this.kid.stick || this.kidPick !== null || !this.stickX) return;
                this.kidPick = 0; this.control = false; this.kid.vx = 0; this.canAct = false;
                this.kid.facing = Math.sign(this.stickX - this.kid.x) || 1;
                this.kid.itemX = this.stickX;
            } else if (this.key === 'tronco') {
                if (this.kid.stick || this.kidPick !== null) return;
                this.kidPick = 0; this.control = false; this.kid.vx = 0; this.canAct = false;
                this.kid.facing = Math.sign(this.V.logX + 180 - this.kid.x) || 1;
            }
        }

        /** Avanza el ciclo del paso; el niño hace sonar sus pasos (y, junto a él, los golpecitos de los dos palos). */
        stepWalker(w, dt, steps) {
            const before = Math.floor(w.phase / Math.PI);
            w.phase += Math.abs(w.vx) * dt * (steps ? 0.075 : 0.05);
            if (steps && w.rot < 0.2 && !w.sit && Math.abs(w.vx) > 30 && Math.floor(w.phase / Math.PI) !== before) {
                SFX.step();
                if (this.phase === 'together') SFX.tick();
            }
        }

        /**
         * Una silueta: piernas y brazos que se balancean, el torso inclinado y lo que lleva en la mano.
         *   rot: se inclina desde los pies (caerse de bruces) · brace: las manos por delante al caer
         *   sit: sentado en el suelo · torsoA / headTilt / bounce: la risa
         *   bend: rodilla en tierra para recoger algo (0..1) · reach: la mano baja hasta el suelo (0..1)
         *   push: se apoya en la rodilla para levantarse (0..1) · itemX: dónde está lo que va a recoger (itemShown: dibujarlo)
         *   stick: false si no lleva nada en la mano
         */
        drawWalker(g, w, H, old) {
            const C = 0x050505, f = w.facing, y = MEM_GROUND + 2, px0 = w.x;
            const sit = w.sit || 0, bend = clamp(w.bend || 0, 0, 1), reach = clamp(w.reach || 0, 0, 1), push = clamp(w.push || 0, 0, 1);
            const sm = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
            const cr = Math.cos(w.rot * f), sr = Math.sin(w.rot * f);
            const R = (x, yy) => { const dx = x - px0, dy = yy - y; return [px0 + dx * cr - dy * sr, y + dx * sr + dy * cr]; };
            const line = (a, b, wdt) => { const p = R(a[0], a[1]), q = R(b[0], b[1]); g.lineStyle(wdt, C, 1); g.lineBetween(p[0], p[1], q[0], q[1]); };
            const up = w.rot < 0.3 ? 1 : 0, free = up * (1 - Math.max(sit, bend));
            const run = clamp(Math.abs(w.vx) / (old ? 315 : 300), 0, 1) * up, moving = clamp(Math.abs(w.vx) / 40, 0, 1) * free;
            const amp = (0.22 + 0.42 * run) * moving, s = Math.sin(w.phase) * amp;
            const legL = H * 0.46, bodyL = H * 0.32, headR = H * (old ? 0.08 : 0.1), lw = H * (old ? 0.075 : 0.085);
            const bob = Math.abs(Math.sin(w.phase)) * H * 0.02 * moving + (w.bounce || 0);
            const stickL = H * 0.5, sw = old ? 4.5 : 3.2;
            // lo que espera en el suelo (la rama de él, antes de recogerla)
            if (w.stick === false && w.itemShown && w.itemX != null && w.rot < 0.3) line([w.itemX - stickL * 0.25, y - 3], [w.itemX + stickL * 0.75, y - 3 - stickL * 0.3], sw);   // una punta asoma sobre la hierba
            // la cadera: de pie o sentado en el suelo
            const hyStand = y - legL * Math.cos(amp * 0.6) - bob;
            let hx = lerp(w.x, w.x - f * legL * 0.3, sit), hy = lerp(hyStand, y - lw * 0.7 - (w.bounce || 0), sit);
            let lean = ((old ? 0.22 : 0.04) + run * 0.22) * (1 - sit) + (w.torsoA || 0);
            // rodilla en tierra: primero adelanta un pie, luego baja la cadera (al levantarse, al revés)
            const kneel = bend > 0.001, kh = sm(bend), kf = sm(bend * 1.6), thigh = legL * 0.5;
            let frontKnee = null, footF = null, footB = null;
            if (kneel) {
                const khx = w.x - f * thigh * 0.3, khy = y - thigh - lw * 0.1 + reach * thigh * 0.2;   // al alcanzar el suelo, baja un poco más
                const sx = hx, sy = hy;
                hx = lerp(sx, khx, kh); hy = lerp(sy, khy, kh);
                const lift = Math.sin(Math.PI * clamp(bend * 1.6, 0, 1)) * legL * 0.1 * (1 - kh);     // el pie que se adelanta se levanta un poco
                footF = [lerp(sx, khx + f * thigh * 1.05, kf), y - lift];
                footB = [lerp(sx, khx - f * thigh * 0.9, kh), y - lw * 0.3 * kh];
                lean = lerp(lean, old ? 0.36 : 0.28, kh) + reach * 0.5 + push * (old ? 0.22 : 0.1);
            }
            const nx = hx + Math.sin(lean) * bodyL * f, ny = hy - Math.cos(lean) * bodyL;
            // piernas (con rodilla cuando se arrodilla o se sienta)
            if (kneel) {                                         // las rodillas salen de la distancia cadera-pie (sin estirar huesos)
                const ik = ft => {
                    const dx = ft[0] - hx, dy = ft[1] - hy, d = Math.hypot(dx, dy) || 1, mx = (hx + ft[0]) / 2, my = (hy + ft[1]) / 2;
                    const e = d >= thigh * 2 ? 0 : Math.sqrt(thigh * thigh - d * d / 4);
                    let px = -dy / d, py = dx / d; if (px * f < 0) { px = -px; py = -py; }          // la rodilla siempre hacia delante
                    return [mx + px * e, Math.min(y - lw * 0.4, my + py * e)];
                };
                const kb = ik(footB); frontKnee = ik(footF);
                line([hx, hy], kb, lw); line(kb, footB, lw);
                line([hx, hy], frontKnee, lw); line(frontKnee, footF, lw);
            } else [s, -s].forEach((a, i) => {
                const fx0 = hx + Math.sin(a) * legL * f, fy0 = Math.min(y, hy + Math.cos(a) * legL);
                if (sit < 0.02) { line([hx, hy], [fx0, fy0], lw); return; }
                const kx = lerp((hx + fx0) / 2, hx + f * legL * (0.42 + i * 0.07), sit);
                const ky = lerp((hy + fy0) / 2, hy - legL * (0.22 - i * 0.08), sit);
                const fx = lerp(fx0, hx + f * legL * (0.86 + i * 0.08), sit);
                line([hx, hy], [kx, ky], lw); line([kx, ky], [fx, lerp(fy0, y, sit)], lw);
            });
            line([hx, hy], [nx, ny], lw * 1.5);                                                                  // torso
            // la cabeza (al reír se echa hacia atrás; arrodillado mira al suelo) y la gorra
            const th = -((w.headTilt || 0) - (kneel ? 0.35 * kh + 0.2 * reach : 0)) * f, ct = Math.cos(th), st = Math.sin(th);
            const off = (ox, oy) => [nx + ox * ct - oy * st, ny + ox * st + oy * ct];
            const hc = R(...off(f * headR * 0.5, -headR * 1.05));
            g.fillStyle(C, 1); g.fillCircle(hc[0], hc[1], headR);
            if (old) line(off(f * headR * 0.5 - headR * 1.3, -headR * 1.65), off(f * headR * 0.5 + headR * 1.3, -headR * 1.65), headR * 0.55);
            // brazos
            const armL = H * 0.27, sh = [nx, ny + 3];
            let back, front;
            if (w.brace) { back = [nx + f * armL * 0.8, ny + armL * 0.55]; front = [nx + f * armL * 0.95, ny + armL * 0.3]; }      // las manos por delante
            else if (sit > 0.4) {                                                                                         // agarrándose la barriga
                const mx = (hx + nx) / 2 + f * armL * 0.4, my = (hy + ny) / 2 + armL * 0.05;
                back = [mx - f * 5, my + 3]; front = [mx + f * 5, my - 2];
            } else { back = [nx - Math.sin(s * 1.2) * armL * f, ny + 3 + Math.cos(s * 1.2) * armL]; front = [nx + f * armL * (0.55 + run * 0.15), ny + armL * 0.75]; }
            const standFront = front;
            if (kneel && !w.brace && sit <= 0.4) {               // una mano en la rodilla; la otra baja al suelo, delante del pie
                const onKnee = [lerp(hx, frontKnee[0], 0.8), lerp(hy, frontKnee[1], 0.8) - lw * 0.55];
                const rest = [frontKnee[0] + f * armL * 0.18, frontKnee[1] + armL * 0.2];
                const ground = [w.itemX != null ? w.itemX : footF[0] + f * H * 0.06, y - 3];
                back = [lerp(back[0], onKnee[0], kh), lerp(back[1], onKnee[1], kh)];
                const fk = [lerp(rest[0], ground[0], reach), lerp(rest[1], ground[1], reach)];
                front = [lerp(front[0], fk[0], kh), lerp(front[1], fk[1], kh)];
            }
            line(sh, back, lw * 0.85); line(sh, front, lw * 0.85);
            // lo que lleva en la mano (en el suelo, a su lado, si se cayó o está sentado)
            if (w.stick !== false) {
                if (sit > 0.4 || w.brace || w.rot > 0.3) line([hx - f * H * 0.1, y - 1], [hx + f * H * 0.5, y - 4], sw);
                else {
                    let a = [standFront[0] - f * 2, standFront[1] - H * 0.08], b = [standFront[0] + f * H * (0.05 + Math.sin(w.phase) * 0.04 * moving), y];
                    if (kneel) {                                 // recién recogido: tumbado en el suelo y, al subir la mano, corto y en diagonal
                        // se interpola el ángulo, el largo y dónde lo agarra (no los extremos), para que gire sin encogerse
                        const L = stickL, hd = front;
                        const st = (hi, lo) => {                 // hi: extremo de arriba/delante · lo: el de abajo/atrás
                            const dx = (lo[0] - hi[0]) * f, dy = lo[1] - hi[1], len = Math.hypot(dx, dy);
                            return { ang: Math.atan2(dy, dx), len, gp: Math.hypot(hd[0] - hi[0], hd[1] - hi[1]) };
                        };
                        const stand = st([hd[0] - f * 2, hd[1] - H * 0.08], [hd[0] + f * H * 0.05, y]);
                        const held = st([hd[0] + f * L * 0.4, hd[1] - L * 0.55], [hd[0] - f * L * 0.15, hd[1] + L * 0.2]);
                        const lying = st([hd[0] + f * L * 0.75, y - 3 - L * 0.3], [hd[0] - f * L * 0.25, y - 3]);   // tal como estaba en el suelo
                        const mix = k => lerp(lerp(held[k], lying[k], reach), stand[k], 1 - kh);
                        const ang = mix('ang'), len = mix('len'), gp = mix('gp'), ux = Math.cos(ang) * f, uy = Math.sin(ang);
                        a = [hd[0] - ux * gp, Math.min(y - 1, hd[1] - uy * gp)];
                        b = [a[0] + ux * len, Math.min(y, a[1] + uy * len)];
                    }
                    line(a, b, sw);
                }
            }
        }

        /** Todo se funde en blanco y se vuelve al bosque. ran: salió corriendo; completed: vivió el recuerdo entero. */
        finish(ran, dur, completed = true) {
            if (this.done) return;
            this.done = true; this.canAct = false;
            this.tweens.killTweensOf(this.white);
            this.tweens.add({
                targets: this.white, alpha: 1, duration: dur || (ran ? 350 : 900), ease: 'Sine.easeIn',
                onComplete: () => { const cb = this.onEnd; this.scene.stop(); if (cb) cb(!!ran, !!completed); }
            });
        }
    }

    /* =====================================================================
     * ARRANQUE
     * ===================================================================== */
    function start() {
        const loading = document.getElementById('cargando');
        if (loading) { loading.style.opacity = 0; setTimeout(() => loading.remove(), 1000); }
        window.game = new Phaser.Game({
            type: Phaser.WEBGL,
            parent: 'juego',
            width: VIEW_W, height: VIEW_H,
            backgroundColor: '#000000',
            scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
            physics: { default: 'arcade', arcade: { gravity: { y: P.gravity }, debug: DEBUG, tileBias: 32 } },
            audio: { noAudio: true },           // usamos nuestro propio sintetizador (audio.js)
            input: { activePointers: 3 },
            fps: { target: 60 },
            // Rendimiento: la escena ya se dibuja en una textura intermedia (el filtro de color de la cámara),
            // así que el MSAA del lienzo no suaviza nada y solo cuesta (mucho en gráficas integradas).
            // 'antialias' (suavizado de texturas) sigue activo: el aspecto no cambia.
            render: { antialiasGL: false, powerPreference: 'high-performance' },
            scene: [Umbral, Recuerdo]
        });
    }

    // Espera a la fuente del título (máx. 2.5 s) para que no aparezca con la de respaldo
    const fontReady = document.fonts && document.fonts.load
        ? Promise.race([Promise.all([document.fonts.load('300 120px "Cormorant Garamond"'), document.fonts.load('italic 500 30px "Cormorant Garamond"'),
                                     document.fonts.load('500 30px "Cormorant Garamond"')]), new Promise(r => setTimeout(r, 2500))])
        : Promise.resolve();
    fontReady.catch(() => {}).then(start);
})();
