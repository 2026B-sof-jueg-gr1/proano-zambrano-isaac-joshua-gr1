/* =========================================================================
 *  UMBRAL — art.js
 *  Todo el arte se genera por código con Canvas 2D al arrancar:
 *  cielo, capas de bosque en parallax, niebla, rayos de luz, suelo,
 *  utilería (caja, trampa, maza, roca) y el grano de película.
 * ========================================================================= */
(function () {
    'use strict';

    /* ---------- utilidades ---------- */
    function rng(seed) {                         // mulberry32: aleatorio determinista
        let a = seed >>> 0;
        return function () {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    function canvas(w, h) {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        return [c, c.getContext('2d')];
    }
    const blurOK = (() => { const [, g] = canvas(1, 1); g.filter = 'blur(2px)'; return g.filter === 'blur(2px)'; })();
    function withBlur(src, px) {
        if (!px || !blurOK) return src;
        const [c, g] = canvas(src.width, src.height);
        g.filter = `blur(${px}px)`; g.drawImage(src, 0, 0);
        return c;
    }
    const lerpN = (a, b, t) => a + (b - a) * t;
    function gray(v, a = 1) { return `rgba(${v},${v},${v},${a})`; }

    /* ---------- cielo ---------- */
    function sky(w, h) {
        const [c, g] = canvas(w, h);
        const lg = g.createLinearGradient(0, 0, 0, h);
        lg.addColorStop(0, gray(78)); lg.addColorStop(0.35, gray(150));
        lg.addColorStop(0.62, gray(168)); lg.addColorStop(1, gray(70));
        g.fillStyle = lg; g.fillRect(0, 0, w, h);
        const rg = g.createRadialGradient(w * 0.62, h * 0.32, 10, w * 0.62, h * 0.32, w * 0.55);
        rg.addColorStop(0, gray(255, 0.32)); rg.addColorStop(1, gray(255, 0));
        g.fillStyle = rg; g.fillRect(0, 0, w, h);
        return c;
    }

    /* ---------- tronco con ramas (silueta) ---------- */
    function trunk(g, r, x, baseY, topY, width, branchy) {
        const lean = (r() - 0.5) * 0.08;
        const segs = 24, left = [], right = [];
        for (let i = 0; i <= segs; i++) {
            const t = i / segs, y = baseY + (topY - baseY) * t;
            const wob = Math.sin(t * 9 + x) * width * 0.06;
            const ww = width * (1 - t * 0.35) * (i === 0 ? 1.6 : 1);
            const cx = x + (baseY - y) * lean + wob;
            left.push([cx - ww / 2, y]); right.push([cx + ww / 2, y]);
        }
        g.beginPath();
        // raíces
        g.moveTo(x - width * 1.4, baseY + 6);
        g.quadraticCurveTo(x - width * 0.6, baseY - 4, left[1][0], left[1][1]);
        left.slice(1).forEach(p => g.lineTo(p[0], p[1]));
        right.slice(1).reverse().forEach(p => g.lineTo(p[0], p[1]));
        g.quadraticCurveTo(x + width * 0.6, baseY - 4, x + width * 1.4, baseY + 6);
        g.closePath(); g.fill();

        // ramas
        const nb = branchy ? 3 + (r() * 5 | 0) : (r() * 2 | 0);
        g.lineCap = 'round';
        for (let b = 0; b < nb; b++) {
            const t = 0.25 + r() * 0.7;
            const p = left[Math.floor(t * segs)];
            const dir = r() < 0.5 ? -1 : 1;
            const sx = dir < 0 ? p[0] : right[Math.floor(t * segs)][0];
            branch(g, r, sx, p[1], dir, width * (0.18 + r() * 0.2), 40 + r() * 140, 3);
        }
    }
    function branch(g, r, x, y, dir, w, len, depth) {
        if (depth <= 0 || w < 0.6) return;
        const ang = -Math.PI / 2 + dir * (0.5 + r() * 0.8);
        const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len * 0.8;
        const mx = (x + ex) / 2 + (r() - 0.5) * len * 0.3, my = (y + ey) / 2 + (r() - 0.5) * len * 0.2;
        g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
        const kids = 1 + (r() * 2 | 0);
        for (let k = 0; k < kids; k++)
            branch(g, r, ex, ey, r() < 0.6 ? dir : -dir, w * 0.55, len * (0.4 + r() * 0.3), depth - 1);
    }

    /* ---------- capa de bosque que se repite horizontalmente ---------- */
    function forestLayer({ w = 2048, h = 720, shade, count, minW, maxW, groundY, blur = 0, seed, branchy = true, grass = true }) {
        const r = rng(seed);
        const [c, g] = canvas(w, h);
        g.fillStyle = shade; g.strokeStyle = shade;
        for (let i = 0; i < count; i++) {
            const x = (i + r() * 0.8) * (w / count);
            const tw = minW + r() * (maxW - minW);
            [x - w, x, x + w].forEach(xx => trunk(g, r, xx, groundY, -40, tw, branchy));
        }
        // suelo con hierba
        g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 6) {
            const y = groundY + Math.sin(x / w * Math.PI * 2 * 3) * 10 + Math.sin(x / w * Math.PI * 2 * 7) * 4;
            g.lineTo(x, y);
        }
        g.lineTo(w, h); g.closePath(); g.fill();
        if (grass) for (let x = 0; x < w; x += 3) {
            const y = groundY + Math.sin(x / w * Math.PI * 2 * 3) * 10 + Math.sin(x / w * Math.PI * 2 * 7) * 4;
            const bh = 4 + r() * 12;
            g.beginPath(); g.moveTo(x - 1.5, y + 2); g.lineTo(x + (r() - 0.5) * 6, y - bh); g.lineTo(x + 1.5, y + 2); g.fill();
        }
        return withBlur(c, blur);
    }

    /* ---------- niebla ---------- */
    function fog(w, h, seed, alpha) {
        const r = rng(seed);
        const [c, g] = canvas(w, h);
        for (let i = 0; i < 60; i++) {
            const x = r() * w, y = h * (0.3 + r() * 0.5), rx = 120 + r() * 320, ry = 30 + r() * 70;
            [x - w, x, x + w].forEach(xx => {
                g.save(); g.translate(xx, y); g.scale(1, ry / rx);
                const rg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
                rg.addColorStop(0, gray(235, alpha)); rg.addColorStop(1, gray(235, 0));
                g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
            });
        }
        return c;
    }

    /* ---------- rayo de luz ---------- */
    function lightRay(w, h) {
        const [c, g] = canvas(w, h);
        const lg = g.createLinearGradient(0, 0, 0, h);
        lg.addColorStop(0, gray(255, 0.55)); lg.addColorStop(1, gray(255, 0));
        g.fillStyle = lg;
        g.beginPath(); g.moveTo(w * 0.42, 0); g.lineTo(w * 0.58, 0); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
        return withBlur(c, 14);
    }

    /* ---------- resplandor radial ---------- */
    function glow(size, a = 1) {
        const [c, g] = canvas(size, size);
        const rg = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        rg.addColorStop(0, gray(255, a)); rg.addColorStop(0.35, gray(255, a * 0.35)); rg.addColorStop(1, gray(255, 0));
        g.fillStyle = rg; g.fillRect(0, 0, size, size);
        return c;
    }

    /* ---------- grano de película ---------- */
    function grain(size) {
        const [c, g] = canvas(size, size);
        const img = g.createImageData(size, size), d = img.data;
        for (let i = 0; i < d.length; i += 4) {
            const v = Math.random() < 0.5 ? 0 : 255;
            d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = Math.random() * 255;
        }
        g.putImageData(img, 0, 0);
        // rayas y polvo de proyector
        g.strokeStyle = gray(255, 0.5);
        for (let i = 0; i < 3; i++) { g.lineWidth = 1; const x = Math.random() * size; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 2, size); g.stroke(); }
        return c;
    }

    /* ---------- primer plano desenfocado ---------- */
    function foreground(w, h, seed) {
        const r = rng(seed);
        const [c, g] = canvas(w, h);
        g.fillStyle = '#000'; g.strokeStyle = '#000';
        for (let i = 0; i < 5; i++) {
            const x = r() * w;
            // matas de hierba alta
            for (let k = 0; k < 40; k++) {
                const bx = x + (r() - 0.5) * 220, bh = 60 + r() * 160;
                [bx - w, bx, bx + w].forEach(xx => {
                    g.beginPath(); g.moveTo(xx - 6, h); g.quadraticCurveTo(xx + (r() - 0.5) * 30, h - bh * 0.6, xx + (r() - 0.5) * 70, h - bh);
                    g.lineTo(xx + 6, h); g.fill();
                });
            }
        }
        return withBlur(c, 7);
    }

    /* ---------- viñeta (oscurece bordes, deja el centro limpio) ---------- */
    function vignette(w, h) {
        const [c, g] = canvas(w, h);
        g.translate(w / 2, h * 0.47); g.scale(1, h / w * 1.25);
        const R = w * 0.62;
        const rg = g.createRadialGradient(0, 0, R * 0.38, 0, 0, R);
        rg.addColorStop(0, 'rgba(0,0,0,0)');
        rg.addColorStop(0.55, 'rgba(0,0,0,0.38)');
        rg.addColorStop(1, 'rgba(0,0,0,0.92)');
        g.fillStyle = rg; g.fillRect(-w, -h * 2, w * 2, h * 4);
        return c;
    }

    /* ---------- utilería ---------- */
    function crate() {
        const [c, g] = canvas(80, 80);
        g.fillStyle = '#050505'; g.fillRect(0, 0, 80, 80);
        g.strokeStyle = '#1e1e1e'; g.lineWidth = 2;
        for (let y = 20; y < 80; y += 20) { g.beginPath(); g.moveTo(3, y); g.lineTo(77, y); g.stroke(); }
        g.lineWidth = 5; g.strokeStyle = '#141414';
        g.beginPath(); g.moveTo(6, 6); g.lineTo(74, 74); g.stroke();
        g.lineWidth = 3; g.strokeRect(4, 4, 72, 72);
        return c;
    }
    function trap(closed) {
        // Trampa para osos legible: mandíbulas de sierra que sobresalen de la hierba,
        // con brillos metálicos grises para que se distinga sobre el suelo negro.
        const W = 104, H = 58, cx = W / 2, by = H - 8;
        const [c, g] = canvas(W, H);
        const dark = '#050505', steel = 'rgba(150,150,150,0.85)', steel2 = 'rgba(95,95,95,0.9)';
        g.lineCap = 'round'; g.lineJoin = 'round';
        // muelles laterales y cadena
        g.strokeStyle = dark; g.lineWidth = 4;
        g.beginPath(); g.moveTo(4, by); g.lineTo(cx - 14, by); g.moveTo(W - 4, by); g.lineTo(cx + 14, by); g.stroke();
        g.fillStyle = dark; g.beginPath(); g.ellipse(6, by, 5, 7, 0, 0, Math.PI * 2); g.ellipse(W - 6, by, 5, 7, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = steel2; g.lineWidth = 1;
        g.beginPath(); g.moveTo(10, by - 2); g.lineTo(cx - 16, by - 2); g.moveTo(W - 10, by - 2); g.lineTo(cx + 16, by - 2); g.stroke();
        // base y plato
        g.fillStyle = dark; g.fillRect(cx - 16, by - 2, 32, 8);
        const jaw = (a0, a1, r, teethIn) => {
            g.strokeStyle = dark; g.lineWidth = 5;
            g.beginPath(); g.arc(cx, by, r, a0, a1); g.stroke();
            const n = 6;
            g.fillStyle = dark;
            for (let i = 0; i <= n; i++) {
                const a = a0 + (a1 - a0) * (i / n);
                const ox = cx + Math.cos(a) * r, oy = by + Math.sin(a) * r;
                const ix = cx + Math.cos(a) * (r - 11), iy = by + Math.sin(a) * (r - 11);
                const px = -Math.sin(a) * 3.2, py = Math.cos(a) * 3.2;
                g.beginPath(); g.moveTo(ox + px, oy + py); g.lineTo(teethIn ? ix : ox, teethIn ? iy : oy - 10); g.lineTo(ox - px, oy - py); g.fill();
            }
            // brillo metálico en el borde exterior
            g.strokeStyle = steel; g.lineWidth = 1.3;
            g.beginPath(); g.arc(cx, by, r + 2, a0 + 0.08, a1 - 0.08); g.stroke();
        };
        if (!closed) {
            jaw(Math.PI * 1.02, Math.PI * 1.46, 34, true);   // mandíbula izquierda
            jaw(Math.PI * 1.54, Math.PI * 1.98, 34, true);   // mandíbula derecha
            g.fillStyle = dark; g.beginPath(); g.ellipse(cx, by - 4, 9, 4, 0, 0, Math.PI * 2); g.fill();
            g.strokeStyle = steel2; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, by - 5, 8, 3, 0, Math.PI, 0); g.stroke();
        } else {
            // cerrada: las dos mandíbulas juntas, dientes entrelazados
            g.strokeStyle = dark; g.lineWidth = 5;
            g.beginPath(); g.ellipse(cx, by - 18, 11, 22, 0, 0, Math.PI * 2); g.stroke();
            g.fillStyle = dark;
            for (let i = 0; i < 6; i++) {
                const y = by - 34 + i * 6, d = i % 2 ? 1 : -1;
                g.beginPath(); g.moveTo(cx - 2 * d, y - 3); g.lineTo(cx + 9 * d, y); g.lineTo(cx - 2 * d, y + 3); g.fill();
            }
            g.strokeStyle = steel; g.lineWidth = 1.3;
            g.beginPath(); g.ellipse(cx, by - 18, 13, 24, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        }
        return c;
    }
    function mace() {
        const [c, g] = canvas(110, 110);
        g.fillStyle = '#030303';
        g.translate(55, 55);
        for (let i = 0; i < 14; i++) {
            g.save(); g.rotate(i / 14 * Math.PI * 2);
            g.beginPath(); g.moveTo(-6, -26); g.lineTo(0, -52); g.lineTo(6, -26); g.fill(); g.restore();
        }
        g.beginPath(); g.arc(0, 0, 32, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#1b1b1b'; g.lineWidth = 2; g.beginPath(); g.arc(-4, -4, 24, Math.PI * 1.1, Math.PI * 1.6); g.stroke();
        return c;
    }
    function boulder(rad) {
        const s = rad * 2 + 8, [c, g] = canvas(s, s), r = rng(77);
        g.translate(s / 2, s / 2);
        g.fillStyle = '#040404';
        g.beginPath();
        for (let i = 0; i <= 40; i++) {
            const a = i / 40 * Math.PI * 2, rr = rad * (0.95 + Math.sin(a * 3 + 1) * 0.025 + r() * 0.025);
            i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        g.closePath(); g.fill();
        g.strokeStyle = '#1c1c1c'; g.lineWidth = 3;
        for (let i = 0; i < 6; i++) {
            const a = r() * Math.PI * 2, l = rad * (0.3 + r() * 0.5);
            g.beginPath(); g.moveTo(Math.cos(a) * rad * 0.2, Math.sin(a) * rad * 0.2);
            g.lineTo(Math.cos(a + 0.3) * l, Math.sin(a + 0.3) * l); g.stroke();
        }
        return c;
    }
    function dot(size, v) {
        const [c, g] = canvas(size, size);
        const rg = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        rg.addColorStop(0, gray(v, 1)); rg.addColorStop(1, gray(v, 0));
        g.fillStyle = rg; g.fillRect(0, 0, size, size);
        return c;
    }
    function shard() {
        const [c, g] = canvas(10, 10);
        g.fillStyle = '#000'; g.beginPath(); g.moveTo(1, 3); g.lineTo(8, 0); g.lineTo(10, 7); g.lineTo(3, 10); g.fill();
        return c;
    }

    /* ---------- nivel: siluetas del suelo, estacas y árboles cercanos ---------- */
    function levelChunks(level, chunkW) {
        const r = rng(1234);
        const W = level.width, H = level.height;
        // Pre-calcula los contornos para que todos los trozos coincidan
        const shapes = level.solids.filter(s => !s.invisible).map(s => {
            const top = [];
            for (let x = s.x; x <= s.x + s.w; x += 7) {
                const e = Math.min(x - s.x, s.x + s.w - x);              // hombros redondeados
                const round = e < 16 ? Math.pow(1 - e / 16, 2) * 9 : 0;
                top.push([x, s.y + (r() - 0.5) * 3 - 1 + round]);
            }
            top.push([s.x + s.w, s.y]);
            const blades = [];
            for (let x = s.x + 2; x < s.x + s.w - 2; x += 2.5)
                blades.push([x, s.y, 3 + r() * (s.wood ? 0 : 13), (r() - 0.5) * 8]);
            const lEdge = [], rEdge = [];
            for (let y = s.y + 8; y <= s.y + s.h + 20; y += 12) {
                const k = Math.sin((y - s.y) * 0.05) * 4;
                lEdge.push([s.x + (r() - 0.5) * 7 + k, y]); rEdge.push([s.x + s.w + (r() - 0.5) * 7 - k, y]);
            }
            return { s, top, blades, lEdge, rEdge };
        });
        const trees = level.bgTrees.map(t => ({ ...t, seed: (r() * 1e9) | 0 }));

        const chunks = [];
        for (let cx = 0; cx < W; cx += chunkW) {
            const [c, g] = canvas(Math.min(chunkW, W - cx), H);
            g.translate(-cx, 0);
            g.fillStyle = '#040404'; g.strokeStyle = '#040404';

            // árboles negros del plano de juego (detrás del personaje)
            trees.forEach(t => {
                if (t.x + 300 < cx || t.x - 300 > cx + chunkW) return;
                trunk(g, rng(t.seed), t.x, t.y, -60, t.w, true);
            });
            // enredaderas colgando
            level.vines.forEach(v => {
                if (v.x + 50 < cx || v.x - 50 > cx + chunkW) return;
                g.lineWidth = 2; g.beginPath(); g.moveTo(v.x, 0);
                g.quadraticCurveTo(v.x + 12, v.len * 0.5, v.x - 4, v.len); g.stroke();
                g.beginPath(); g.ellipse(v.x - 4, v.len, 4, 9, 0, 0, Math.PI * 2); g.fill();
            });

            // vigas / ramas horizontales de las que cuelgan los péndulos
            (level.beams || []).forEach(bm => {
                if (bm.x2 < cx || bm.x1 > cx + chunkW) return;
                const rr = rng(bm.x1);
                g.beginPath(); g.moveTo(bm.x1, bm.y1 - bm.w / 2);
                for (let t = 0; t <= 1.0001; t += 0.05) g.lineTo(lerpN(bm.x1, bm.x2, t), lerpN(bm.y1, bm.y2, t) - bm.w / 2 * (1 - t * 0.4) + Math.sin(t * 17) * 2);
                for (let t = 1; t >= -0.0001; t -= 0.05) g.lineTo(lerpN(bm.x1, bm.x2, t), lerpN(bm.y1, bm.y2, t) + bm.w / 2 * (1 - t * 0.4) + Math.sin(t * 13) * 2);
                g.closePath(); g.fill();
                g.strokeStyle = '#040404';
                for (let k = 0; k < 5; k++) branch(g, rr, lerpN(bm.x1, bm.x2, 0.1 + k * 0.2), lerpN(bm.y1, bm.y2, 0.1 + k * 0.2), k % 2 ? 1 : -1, 4, 50 + rr() * 50, 2);
            });

            // telarañas entre árboles
            (level.webs || []).forEach(wb => {
                if (wb.x2 + 50 < cx || wb.x1 - 50 > cx + chunkW) return;
                const rr = rng(wb.x1 + wb.y), mx = (wb.x1 + wb.x2) / 2, R = wb.r;
                g.save();
                g.strokeStyle = 'rgba(205,205,205,0.38)'; g.lineWidth = 1;
                const spokes = 12, ends = [];
                for (let i = 0; i < spokes; i++) {
                    const a = i / spokes * Math.PI * 2 + rr() * 0.2, rl = R * (0.85 + rr() * 0.3);
                    ends.push([a, rl]);
                    g.beginPath(); g.moveTo(mx, wb.y); g.lineTo(mx + Math.cos(a) * rl, wb.y + Math.sin(a) * rl); g.stroke();
                }
                for (let k = 1; k <= 7; k++) {
                    g.beginPath();
                    ends.concat([ends[0]]).forEach(([a, rl], i) => {
                        const rad = Math.min(rl, R) * k / 8, sag = 0.92;
                        const x = mx + Math.cos(a) * rad, y = wb.y + Math.sin(a) * rad;
                        if (!i) g.moveTo(x, y);
                        else {
                            const [pa] = ends[(i - 1) % spokes];
                            const ma = (pa + a) / 2 + (a < pa ? Math.PI : 0);
                            g.quadraticCurveTo(mx + Math.cos(ma) * rad * sag, wb.y + Math.sin(ma) * rad * sag, x, y);
                        }
                    });
                    g.stroke();
                }
                // hilos de anclaje a los troncos
                g.beginPath();
                g.moveTo(mx - R, wb.y - 10); g.lineTo(wb.x1, wb.y - 40);
                g.moveTo(mx - R * 0.8, wb.y + R * 0.6); g.lineTo(wb.x1, wb.y + 30);
                g.moveTo(mx + R, wb.y - 8); g.lineTo(wb.x2, wb.y - 50);
                g.moveTo(mx + R * 0.8, wb.y + R * 0.6); g.lineTo(wb.x2, wb.y + 20);
                g.moveTo(mx, wb.y - R); g.lineTo(mx + 20, wb.y - R - 80);
                g.stroke();
                g.restore();
            });
            // capullos colgando (víctimas anteriores de la araña)
            (level.cocoons || []).forEach(co => {
                if (co.x + 40 < cx || co.x - 40 > cx + chunkW) return;
                const rr = rng(co.x);
                g.save();
                g.strokeStyle = 'rgba(190,190,190,0.45)'; g.lineWidth = 1;
                g.beginPath(); g.moveTo(co.x, 0); g.lineTo(co.x + 3, co.len); g.stroke();
                const sc = co.s || 1;
                g.translate(co.x + 3, co.len + 30 * sc); g.rotate((rr() - 0.5) * 0.15); g.scale(sc, sc);
                g.fillStyle = '#1a1a1a';
                g.beginPath(); g.ellipse(0, 0, 13, 32, 0, 0, Math.PI * 2); g.fill();
                g.strokeStyle = 'rgba(170,170,170,0.55)';
                for (let i = 0; i < 9; i++) {
                    const y = -28 + i * 7;
                    g.beginPath(); g.moveTo(-12, y + rr() * 4); g.quadraticCurveTo(0, y + 6, 12, y - 2 + rr() * 4); g.stroke();
                }
                g.restore();
            });

            // estacas en los fosos
            level.spikes.forEach(sp => {
                if (sp.x + sp.w < cx || sp.x > cx + chunkW) return;
                const rr = rng(sp.x);
                for (let x = sp.x + 6; x < sp.x + sp.w; x += 13) {
                    const h = 34 + rr() * 26, lean = (rr() - 0.5) * 14;
                    g.beginPath(); g.moveTo(x - 5, sp.y + 30); g.lineTo(x + lean, sp.y - h + 30); g.lineTo(x + 5, sp.y + 30); g.fill();
                }
            });

            // suelos
            shapes.forEach(({ s, top, blades, lEdge, rEdge }) => {
                if (s.x + s.w + 20 < cx || s.x - 20 > cx + chunkW) return;
                g.beginPath();
                g.moveTo(lEdge[lEdge.length - 1][0], H + 20);
                for (let i = lEdge.length - 1; i >= 0; i--) g.lineTo(lEdge[i][0], lEdge[i][1]);
                top.forEach(p => g.lineTo(p[0], p[1]));
                rEdge.forEach(p => g.lineTo(p[0], p[1]));
                g.lineTo(rEdge[rEdge.length - 1][0], H + 20);
                g.closePath(); g.fill();
                // hierba: solo las briznas que caen en este trozo (cada una ocupa ±6 px); antes se
                // dibujaban todas las del suelo en cada trozo que tocaba, y el lienzo las recortaba
                const bx0 = cx - 8, bx1 = cx + chunkW + 8;
                for (const [x, y, h, l] of blades) {
                    if (x < bx0 || x > bx1) continue;
                    g.beginPath(); g.moveTo(x - 1.4, y + 2); g.lineTo(x + l, y - h); g.lineTo(x + 1.4, y + 2); g.fill();
                }
            });
            chunks.push({ x: cx, canvas: c });
        }
        return chunks;
    }

    /* =====================================================================
     *  LA HABITACIÓN (inicio del juego)
     *  Coordenadas locales: (0,0) es el borde de la cama donde se sienta el
     *  niño; el suelo está en y = 28. Se dibuja al doble de resolución porque
     *  en el juego se ve ampliada.
     * ===================================================================== */
    const ROOM = { ox: 470, oy: 380, w: 1060, h: 600, floor: 28 };

    /** day = true: la misma habitación por la mañana (para el epílogo), sin cortinas pintadas. */
    function roomBg(day = false) {
        const S = 2, { ox: OX, oy: OY, w: W, h: H, floor: F } = ROOM;
        const [c, g] = canvas(W * S, H * S);
        g.scale(S, S); g.translate(OX, OY);
        const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
        const black = '#070707';

        // pared, luz de luna y papel pintado
        const wg = g.createLinearGradient(0, -OY, 0, F);
        wg.addColorStop(0, gray(day ? 108 : 50)); wg.addColorStop(1, gray(day ? 142 : 84));
        g.fillStyle = wg; g.fillRect(-OX, -OY, W, OY + F);
        const mg = g.createRadialGradient(-200, -160, 10, -200, -160, 360);
        mg.addColorStop(0, gray(day ? 255 : 220, day ? 0.3 : 0.22)); mg.addColorStop(1, gray(220, 0));
        g.fillStyle = mg; g.fillRect(-OX, -OY, W, OY + F);
        g.fillStyle = gray(0, 0.045);
        for (let x = -OX; x < W - OX; x += 24) g.fillRect(x, -OY, 9, OY + F);

        // suelo de madera
        const fl = g.createLinearGradient(0, F, 0, H - OY);
        fl.addColorStop(0, gray(day ? 46 : 22)); fl.addColorStop(1, gray(day ? 14 : 4));
        g.fillStyle = fl; g.fillRect(-OX, F, W, H - OY - F);
        g.strokeStyle = gray(32); g.lineWidth = 1;
        [36, 47, 62, 82, 108, 140].forEach(y => line(-OX, y, W - OX, y));

        // luz de la ventana sobre el suelo
        g.fillStyle = gray(230, 0.045);
        g.beginPath(); g.moveTo(-260, -90); g.lineTo(-140, -90); g.lineTo(-60, 80); g.lineTo(-200, 80); g.closePath(); g.fill();
        g.fillStyle = gray(210, 0.1);
        g.beginPath(); g.moveTo(-235, F); g.lineTo(-120, F); g.lineTo(-60, 80); g.lineTo(-200, 80); g.closePath(); g.fill();
        g.fillStyle = '#080808'; g.fillRect(-OX, F - 7, W, 8);                      // rodapié

        // ventana con la luna y ramas fuera (anticipan el bosque)
        const wx = -260, wy = -230, ww = 120, wh = 140;
        const gl = g.createLinearGradient(0, wy, 0, wy + wh);
        gl.addColorStop(0, gray(day ? 250 : 205)); gl.addColorStop(1, gray(day ? 228 : 160));
        g.fillStyle = gl; g.fillRect(wx, wy, ww, wh);
        if (!day) { g.fillStyle = gray(248); g.beginPath(); g.arc(wx + 84, wy + 32, 11, 0, Math.PI * 2); g.fill(); }
        g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
        g.fillStyle = gray(day ? 170 : 72); g.strokeStyle = gray(day ? 170 : 72); g.lineCap = 'round';
        const r = rng(321);
        trunk(g, r, wx + 20, wy + wh + 20, wy - 40, 10, true);
        branch(g, r, wx + ww, wy + 60, -1, 3, 70, 3);
        g.restore();
        g.strokeStyle = black; g.lineWidth = 8; g.strokeRect(wx, wy, ww, wh);
        g.lineWidth = 4; line(wx + ww / 2, wy, wx + ww / 2, wy + wh); line(wx, wy + wh * 0.45, wx + ww, wy + wh * 0.45);
        g.fillStyle = black; g.fillRect(wx - 14, wy + wh + 2, ww + 28, 7);

        // cortinas
        g.lineWidth = 3; line(-294, -246, -106, -246);
        const curtain = m => {                       // m = 1 izquierda, -1 derecha (espejo sobre x = -200)
            const X = x => m > 0 ? x : -400 - x;
            g.beginPath(); g.moveTo(X(-294), -246); g.lineTo(X(-258), -246);
            g.quadraticCurveTo(X(-248), -160, X(-266), -120);
            g.quadraticCurveTo(X(-274), -90, X(-262), -52);
            g.lineTo(X(-298), -52); g.closePath(); g.fill();
            g.strokeStyle = gray(20); g.lineWidth = 1;
            line(X(-284), -244, X(-286), -56); line(X(-274), -244, X(-280), -56);
            g.strokeStyle = black;
        };
        if (!day) { curtain(1); curtain(-1); }

        // armario (a la izquierda, medio fuera de cuadro)
        g.fillStyle = black; g.fillRect(-345, -215, 62, 215 + F);
        g.strokeStyle = gray(22); g.lineWidth = 1.2; line(-314, -205, -314, F - 6);
        g.fillStyle = gray(55); g.fillRect(-320, -100, 3, 10); g.fillRect(-310, -100, 3, 10);

        // baúl de juguetes y una pelota
        g.fillStyle = black; g.fillRect(-255, 2, 72, F - 2);
        g.strokeStyle = gray(24); line(-253, 9, -185, 9);
        g.fillStyle = '#0b0b0b'; g.beginPath(); g.arc(-118, F - 7, 7, 0, Math.PI * 2); g.fill();

        // foto del abuelo con el niño, sobre la cama
        g.fillStyle = black; g.fillRect(38, -102, 44, 50);
        g.fillStyle = gray(140); g.fillRect(42, -98, 36, 42);
        g.strokeStyle = '#030303'; g.fillStyle = '#030303'; g.lineCap = 'round';
        g.beginPath(); g.arc(64, -86, 3.6, 0, Math.PI * 2); g.fill();          // abuelo
        g.lineWidth = 5; line(64, -81, 62, -68);
        g.lineWidth = 2.6; line(62, -68, 60, -60); line(62, -68, 65, -60);
        g.lineWidth = 1.6; line(63, -79, 70, -74); line(70, -76, 71, -60);      // brazo y bastón
        g.lineWidth = 1.4; line(62, -78, 56, -70);                              // le da la mano al niño
        g.beginPath(); g.arc(51, -75, 2.9, 0, Math.PI * 2); g.fill();          // niño
        g.lineWidth = 4; line(51, -71, 51, -65);
        g.lineWidth = 2.2; line(51, -65, 49, -60); line(51, -65, 53, -60);
        g.lineWidth = 1.2; line(50, -71, 46, -68); line(46, -71, 45, -60);     // el niño también lleva su palito
        g.lineCap = 'butt';

        // mesita de noche con lámpara apagada
        g.fillStyle = black; g.fillRect(118, -2, 42, F + 2);
        g.strokeStyle = gray(24); g.lineWidth = 1; line(121, 10, 157, 10);
        g.lineWidth = 2; g.strokeStyle = black; line(139, -2, 139, -22);
        g.beginPath(); g.moveTo(126, -22); g.lineTo(152, -22); g.lineTo(147, -38); g.lineTo(131, -38); g.closePath(); g.fill();

        // puerta, con la luz del pasillo colándose por debajo
        g.fillStyle = black; g.fillRect(298, -174, 76, 174 + F);
        g.strokeStyle = gray(22); g.lineWidth = 1.5;
        g.strokeRect(309, -162, 54, 78); g.strokeRect(309, -72, 54, 86);
        g.fillStyle = gray(60); g.beginPath(); g.arc(364, -58, 3, 0, Math.PI * 2); g.fill();
        g.fillStyle = gray(170, 0.75); g.fillRect(301, F - 2, 70, 2.5);
        const dl = g.createLinearGradient(0, F, 0, F + 26);
        dl.addColorStop(0, gray(150, 0.16)); dl.addColorStop(1, gray(150, 0));
        g.fillStyle = dl; g.fillRect(285, F, 102, 26);

        // bordes difuminados: al alejarse, la habitación se funde con el bosque en vez de verse como un rectángulo
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'destination-in';
        const fx = g.createLinearGradient(0, 0, W * S, 0);
        fx.addColorStop(0, 'rgba(0,0,0,0)'); fx.addColorStop(0.12, 'rgba(0,0,0,1)');
        fx.addColorStop(0.88, 'rgba(0,0,0,1)'); fx.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = fx; g.fillRect(0, 0, W * S, H * S);
        const fy = g.createLinearGradient(0, 0, 0, H * S);
        fy.addColorStop(0, 'rgba(0,0,0,0)'); fy.addColorStop(0.12, 'rgba(0,0,0,1)');
        fy.addColorStop(0.88, 'rgba(0,0,0,1)'); fy.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = fy; g.fillRect(0, 0, W * S, H * S);
        g.globalCompositeOperation = 'source-over';
        return c;
    }

    const BED = { ox: 14, oy: 48, w: 130, h: 80 };
    function roomBed() {
        const S = 2, { ox: OX, oy: OY, w: W, h: H } = BED;
        const [c, g] = canvas(W * S, H * S);
        g.scale(S, S); g.translate(OX, OY);
        g.fillStyle = '#060606';
        g.fillRect(-8, 8, 5, 22); g.fillRect(95, 8, 5, 22);                    // patas
        g.fillRect(-12, 6, 116, 6);                                             // somier
        g.fillStyle = gray(30); g.fillRect(-10, -2, 112, 9);                    // colchón
        g.strokeStyle = gray(70); g.lineWidth = 1;
        g.beginPath(); g.moveTo(-10, -2); g.lineTo(14, -2); g.stroke();
        // manta arrugada
        g.fillStyle = gray(42);
        g.beginPath(); g.moveTo(14, 12);
        g.quadraticCurveTo(10, 2, 16, -3);
        for (let x = 16; x <= 100; x += 7) g.lineTo(x, -4 - Math.sin(x * 0.21) * 1.8);
        g.lineTo(101, 12); g.closePath(); g.fill();
        g.strokeStyle = gray(88); g.beginPath(); g.moveTo(16, -3);
        for (let x = 16; x <= 100; x += 7) g.lineTo(x, -4 - Math.sin(x * 0.21) * 1.8);
        g.stroke();
        g.fillStyle = gray(56); g.beginPath(); g.ellipse(84, -7, 15, 6, -0.05, 0, Math.PI * 2); g.fill();   // almohada
        g.fillStyle = '#070707';                                                // cabecero
        g.beginPath(); g.moveTo(100, 30); g.lineTo(100, -34);
        g.quadraticCurveTo(106, -44, 112, -34); g.lineTo(112, 30); g.closePath(); g.fill();
        return c;
    }

    /* ---------- el palo del abuelo ----------
     * No es un bastón comprado: es un palo que encontró en el bosque, un poco
     * torcido, con un nudo y el muñón de una ramita. Silueta oscura con un
     * hilo de luz dentro, para que brille también sobre la niebla clara.
     * `lit = false` dibuja la versión apagada (solo la silueta).
     */
    const CANE = { ox: 12, oy: 98, w: 26, h: 100 };
    const STICK_PTS = [[12, 97], [11, 80], [13, 63], [11.5, 46], [12.5, 29], [10.5, 12], [11.5, 4]];
    function stickPath(g) {
        g.beginPath(); g.moveTo(STICK_PTS[0][0], STICK_PTS[0][1]);
        for (let i = 1; i < STICK_PTS.length - 1; i++) {
            const [x, y] = STICK_PTS[i], [nx, ny] = STICK_PTS[i + 1];
            g.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
        }
        const last = STICK_PTS[STICK_PTS.length - 1]; g.lineTo(last[0], last[1]);
        g.moveTo(12, 30); g.quadraticCurveTo(16, 26, 20, 19);                 // ramita cortada
    }
    function cane(lit = true) {
        const S = 2, [c, g] = canvas(CANE.w * S, CANE.h * S);
        g.scale(S, S); g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = '#050505'; g.lineWidth = 4.6; stickPath(g); g.stroke();
        g.fillStyle = '#050505'; g.beginPath(); g.ellipse(12.5, 55, 3.4, 2.4, 0, 0, Math.PI * 2); g.fill();   // nudo
        if (lit) {
            g.strokeStyle = gray(236); g.lineWidth = 1.7; stickPath(g); g.stroke();
            g.fillStyle = gray(236); g.beginPath(); g.arc(12.5, 55, 1.2, 0, Math.PI * 2); g.fill();
        }
        return c;
    }

    /* ---------- zarza con moras (los recuerdos) ---------- */
    function bramble(w, h, seed, berries = 14) {
        const r = rng(seed), [c, g] = canvas(w, h);
        g.strokeStyle = '#040404'; g.fillStyle = '#040404'; g.lineCap = 'round';
        // tallos arqueados con espinas
        for (let i = 0; i < 9; i++) {
            const x0 = w * (0.2 + r() * 0.6), dir = r() < 0.5 ? -1 : 1;
            const x1 = x0 + dir * w * (0.2 + r() * 0.3), top = h * (0.05 + r() * 0.35);
            g.lineWidth = 2 + r() * 1.5;
            g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo((x0 + x1) / 2, top - h * 0.2, x1, top + h * 0.35); g.stroke();
            for (let k = 0; k < 6; k++) {
                const t = 0.2 + k * 0.13, it = 1 - t;
                const px = it * it * x0 + 2 * it * t * (x0 + x1) / 2 + t * t * x1;
                const py = it * it * h + 2 * it * t * (top - h * 0.2) + t * t * (top + h * 0.35);
                g.beginPath(); g.moveTo(px - 2, py); g.lineTo(px + dir * 3, py - 5); g.lineTo(px + 2, py); g.fill();
                if (r() < 0.6) { g.beginPath(); g.ellipse(px + dir * 6, py - 3, 5, 2.6, dir * 0.6, 0, Math.PI * 2); g.fill(); }
            }
        }
        // mata densa en la base
        g.beginPath(); g.ellipse(w / 2, h, w * 0.42, h * 0.32, 0, Math.PI, 0); g.fill();
        // moras: racimos de bolitas con un brillo
        for (let i = 0; i < berries; i++) {
            const bx = w * (0.15 + r() * 0.7), by = h * (0.25 + r() * 0.5);
            for (let k = 0; k < 5; k++) {
                const ox = (k % 3 - 1) * 2.6, oy = (k / 3 | 0) * 2.6 - 1.3;
                g.fillStyle = '#0e0e0e'; g.beginPath(); g.arc(bx + ox, by + oy, 2.3, 0, Math.PI * 2); g.fill();
            }
            g.fillStyle = gray(200, 0.9); g.beginPath(); g.arc(bx - 1, by - 1.5, 0.9, 0, Math.PI * 2); g.fill();
        }
        return c;
    }

    /* ---------- oscuridad de la niebla: negro con un hueco de luz en el centro ---------- */
    function darkness(w, h, r) {
        const [c, g] = canvas(w, h);
        g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'destination-out';
        const rg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, r);
        rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.3, 'rgba(0,0,0,0.9)');
        rg.addColorStop(0.6, 'rgba(0,0,0,0.5)'); rg.addColorStop(0.85, 'rgba(0,0,0,0.15)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'source-over';
        return c;
    }

    /* ---------- mancha oscura suave (humo, sombra en el suelo, fondo de textos) ---------- */
    function shade(size) {
        const [c, g] = canvas(size, size);
        const rg = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        rg.addColorStop(0, 'rgba(0,0,0,0.8)'); rg.addColorStop(0.5, 'rgba(0,0,0,0.45)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(0, 0, size, size);
        return c;
    }

    /* ---------- la sombra del niño: su misma forma, más alta, con borde de luz y pies de humo ---------- */
    function shadowKid() {
        const W = 110, H = 190, [c, g] = canvas(W, H);
        const cx = W / 2, by = H - 12;
        g.save();
        g.shadowColor = 'rgba(215,215,215,0.75)'; g.shadowBlur = 10;      // borde de luz: se ve sobre la oscuridad
        g.fillStyle = '#000';
        g.beginPath();                                                      // cuerpo y abrigo
        g.moveTo(cx - 13, by - 52); g.lineTo(cx + 13, by - 52); g.lineTo(cx + 9, by - 108); g.lineTo(cx - 9, by - 108); g.closePath(); g.fill();
        g.lineCap = 'round'; g.strokeStyle = '#000';
        g.lineWidth = 9; g.beginPath(); g.moveTo(cx - 5, by - 54); g.lineTo(cx - 7, by); g.moveTo(cx + 5, by - 54); g.lineTo(cx + 7, by); g.stroke();
        g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 9, by - 104); g.lineTo(cx - 15, by - 62); g.moveTo(cx + 9, by - 104); g.lineTo(cx + 15, by - 62); g.stroke();
        g.beginPath(); g.arc(cx + 2, by - 126, 20, 0, Math.PI * 2); g.fill();                         // cabeza
        g.beginPath(); g.moveTo(cx - 8, by - 143); g.lineTo(cx - 34, by - 118); g.lineTo(cx - 4, by - 108); g.closePath(); g.fill();  // capucha
        g.restore();
        // los pies se deshacen en humo
        g.globalCompositeOperation = 'destination-out';
        const fade = g.createLinearGradient(0, by - 40, 0, H);
        fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
        g.fillStyle = fade; g.fillRect(0, by - 40, W, H);
        g.globalCompositeOperation = 'source-over';
        return c;
    }

    /* ---------- cortina suelta (epílogo): se abre deslizándose ---------- */
    const CURTAIN = { w: 70, h: 200 };
    function curtainPanel() {
        const S = 2, [c, g] = canvas(CURTAIN.w * S, CURTAIN.h * S);
        g.scale(S, S); g.fillStyle = '#070707';
        g.beginPath(); g.moveTo(2, 0); g.lineTo(68, 0);
        g.quadraticCurveTo(64, 90, 68, 196); g.lineTo(2, 196); g.quadraticCurveTo(6, 100, 2, 0); g.fill();
        g.strokeStyle = 'rgba(40,40,40,1)'; g.lineWidth = 1;
        [16, 30, 46, 58].forEach(x => { g.beginPath(); g.moveTo(x, 2); g.quadraticCurveTo(x + 3, 100, x - 1, 194); g.stroke(); });
        // un hilo de sol se cuela por el borde
        g.strokeStyle = 'rgba(235,235,235,0.55)'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(67, 4); g.quadraticCurveTo(63, 90, 67, 192); g.stroke();
        return c;
    }

    /* ---------- la mamá: silueta en la puerta, con la mano tendida ---------- */
    const MOTHER = { w: 80, h: 150 };
    function mother() {
        const S = 2, [c, g] = canvas(MOTHER.w * S, MOTHER.h * S);
        g.scale(S, S); g.fillStyle = '#050505'; g.strokeStyle = '#050505'; g.lineCap = 'round';
        const cx = 40, by = 148;
        g.beginPath(); g.arc(cx, 22, 10, 0, Math.PI * 2); g.fill();                         // cabeza
        g.beginPath(); g.moveTo(cx - 9, 18); g.quadraticCurveTo(cx - 16, 40, cx - 8, 46); g.lineTo(cx + 2, 30); g.fill();   // pelo
        g.beginPath(); g.moveTo(cx - 8, 34); g.lineTo(cx + 8, 34); g.lineTo(cx + 22, 112); g.lineTo(cx - 22, 112); g.closePath(); g.fill();  // vestido
        g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 7, by - 36); g.lineTo(cx - 8, by); g.moveTo(cx + 7, by - 36); g.lineTo(cx + 8, by); g.stroke();
        g.lineWidth = 5; g.beginPath(); g.moveTo(cx + 6, 40); g.lineTo(cx + 2, 78); g.stroke();      // brazo
        g.beginPath(); g.moveTo(cx - 6, 40); g.lineTo(cx - 22, 66); g.lineTo(cx - 34, 70); g.stroke();  // mano tendida hacia el niño
        return c;
    }

    /* ---------- la cerca rota (recuerdo vivido): postes torcidos y un travesaño caído ---------- */
    const FENCE = { w: 280, h: 140 };
    function fence() {
        const S = 2, [c, g] = canvas(FENCE.w * S, FENCE.h * S), r = rng(31);
        g.scale(S, S); g.fillStyle = '#050505'; g.strokeStyle = '#050505'; g.lineCap = 'round';
        const by = FENCE.h - 4, posts = [30, 105, 182, 252];
        const tops = posts.map((x, i) => {
            const lean = (r() - 0.5) * 0.16 + (i === 2 ? 0.14 : 0), hgt = 92 + r() * 26;
            const tx = x + Math.sin(lean) * hgt, ty = by - Math.cos(lean) * hgt;
            g.lineWidth = 8 + r() * 3; g.beginPath(); g.moveTo(x, by + 2); g.lineTo(tx, ty); g.stroke();
            g.beginPath(); g.moveTo(tx - 5, ty + 2); g.lineTo(tx, ty - 6); g.lineTo(tx + 5, ty + 2); g.fill();   // punta astillada
            return [tx, ty];
        });
        const at = (i, k) => [lerpN(posts[i], tops[i][0], k), lerpN(by, tops[i][1], k)];
        g.lineWidth = 6;
        const rail = (a, b) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
        rail(at(0, 0.78), at(1, 0.8)); rail(at(0, 0.4), at(1, 0.42));            // tramo entero
        rail(at(1, 0.8), [148, by - 46]);                                         // travesaño roto que cuelga
        rail(at(2, 0.36), at(3, 0.4)); rail(at(2, 0.8), [214, by - 70]);         // el otro lado, medio caído
        rail([120, by - 3], [176, by - 12]);                                      // un tablón en el suelo
        // hierba alrededor de los postes
        for (let x = 0; x < FENCE.w; x += 3) {
            const bh = 3 + r() * 10;
            g.beginPath(); g.moveTo(x - 1.5, by + 4); g.lineTo(x + (r() - 0.5) * 5, by - bh); g.lineTo(x + 1.5, by + 4); g.fill();
        }
        return c;
    }

    /* ---------- el tronco caído (recuerdo de la costumbre) ---------- */
    function log() {
        const S = 2, W = 300, H = 90, [c, g] = canvas(W * S, H * S), r = rng(57);
        g.scale(S, S); g.fillStyle = '#050505'; g.strokeStyle = '#050505'; g.lineCap = 'round';
        const by = H - 4;
        g.beginPath();                                                    // el tronco, tumbado y un poco torcido
        g.moveTo(22, by); g.quadraticCurveTo(18, by - 40, 40, by - 44);
        g.quadraticCurveTo(150, by - 54, 268, by - 36); g.quadraticCurveTo(286, by - 20, 276, by); g.closePath(); g.fill();
        g.lineWidth = 5; g.beginPath(); g.moveTo(120, by - 48); g.lineTo(104, by - 74); g.stroke();   // muñón de una rama
        g.lineWidth = 3; g.beginPath(); g.moveTo(200, by - 44); g.lineTo(214, by - 62); g.stroke();
        g.strokeStyle = 'rgba(70,70,70,0.9)'; g.lineWidth = 1.2;           // la corteza, apenas
        for (let i = 0; i < 7; i++) { const x = 50 + i * 30 + r() * 10; g.beginPath(); g.moveTo(x, by - 40); g.quadraticCurveTo(x + 8, by - 24, x + 2, by - 6); g.stroke(); }
        g.fillStyle = '#050505';
        for (let x = 0; x < W; x += 3) {                                   // hierba
            const bh = 3 + r() * 12;
            g.beginPath(); g.moveTo(x - 1.5, by + 4); g.lineTo(x + (r() - 0.5) * 5, by - bh); g.lineTo(x + 1.5, by + 4); g.fill();
        }
        return c;
    }

    /* ---------- huellas claras en el suelo (recuerdo de la última caminata): brillan en la niebla ---------- */
    function prints() {
        const S = 2, W = 300, H = 40, [c, g] = canvas(W * S, H * S);
        g.scale(S, S);
        const foot = (x, y, a, k) => {
            g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 0.45);
            const rg = g.createRadialGradient(0, 0, 0, 0, 0, 11);
            rg.addColorStop(0, `rgba(235,235,228,${0.9 * k})`); rg.addColorStop(1, 'rgba(235,235,228,0)');
            g.fillStyle = rg; g.beginPath(); g.ellipse(0, 0, 11, 7, 0, 0, Math.PI * 2); g.fill();
            g.beginPath(); g.ellipse(-12, 0, 6, 5, 0, 0, Math.PI * 2); g.fill();          // talón
            g.restore();
        };
        // un paso tras otro, cada vez más tenues, hacia la derecha
        for (let i = 0; i < 6; i++) foot(28 + i * 48, H - 10 - (i % 2) * 8, -0.05, 1 - i * 0.13);
        return withBlur(c, 0.8);
    }

    /* ---------- algo que vibra en el suelo, con la pantalla encendida (recuerdo de «luego») ---------- */
    function phone() {
        const S = 2, W = 60, H = 22, [c, g] = canvas(W * S, H * S);
        g.scale(S, S);
        g.fillStyle = '#060606'; g.beginPath(); g.moveTo(10, H - 2); g.lineTo(50, H - 6); g.lineTo(52, H - 12); g.lineTo(12, H - 8); g.closePath(); g.fill();
        g.fillStyle = 'rgba(236,236,230,0.95)'; g.beginPath(); g.moveTo(14, H - 5); g.lineTo(47, H - 8.5); g.lineTo(48.5, H - 10.5); g.lineTo(15.5, H - 7.5); g.closePath(); g.fill();
        g.fillStyle = '#050505';
        for (let x = 0; x < W; x += 3) { g.beginPath(); g.moveTo(x - 1.5, H + 2); g.lineTo(x + 1, H - 3 - (x * 7 % 5)); g.lineTo(x + 1.5, H + 2); g.fill(); }
        return c;
    }

    /* ---------- la luz del pasado: bordes blancos y suaves, como una foto sobreexpuesta ---------- */
    function memoryLight(w, h) {
        const [c, g] = canvas(w, h);
        g.translate(w / 2, h * 0.46); g.scale(1, h / w * 1.3);
        const R = w * 0.62;
        const rg = g.createRadialGradient(0, 0, R * 0.3, 0, 0, R);
        rg.addColorStop(0, 'rgba(250,250,246,0)');
        rg.addColorStop(0.55, 'rgba(250,250,246,0.32)');
        rg.addColorStop(1, 'rgba(250,250,246,0.92)');
        g.fillStyle = rg; g.fillRect(-w, -h * 2, w * 2, h * 4);
        return c;
    }

    window.ART = {
        rng, sky, forestLayer, fog, lightRay, glow, grain, foreground, vignette, crate, trap, mace, boulder, dot, shard, levelChunks,
        ROOM, BED, CANE, roomBg, roomBed, cane, bramble, darkness, shade, shadowKid, CURTAIN, curtainPanel, MOTHER, mother,
        FENCE, fence, memoryLight, log, prints, phone
    };
})();
