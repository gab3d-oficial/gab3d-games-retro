/* =========================================================
   MOTORS & DINOS — sprites 16 bits gerados por código
   Cada personagem é montado por partes num esqueleto, com
   sombra em 3 tons, contorno escuro e linhas internas.
   Quando as sprites do PixelLab chegarem, basta registrar os
   PNGs em MDSprites.externos (ver o fim do arquivo).
   ========================================================= */
(function () {
  'use strict';
  var FW = 120, FH = 96, CHAO = 90, OX = 50;
  var OUT = [26, 16, 34];

  function hexrgb(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function cl(v) { return v < 0 ? 0 : v > 255 ? 255 : v | 0; }
  function ramp(h) {
    var c = hexrgb(h);
    return [[cl(c[0] * .6 - 6), cl(c[1] * .6 - 4), cl(c[2] * .6 + 10)], c, [cl(c[0] * 1.22 + 14), cl(c[1] * 1.22 + 8), cl(c[2] * 1.22 - 4)]];
  }

  var scratch = document.createElement('canvas'); scratch.width = FW; scratch.height = FH;
  var sx = scratch.getContext('2d', { willReadFrequently: true });

  function Quadro() { this.partes = []; }
  Quadro.prototype.add = function (desenho, cor, z, k) {
    this.partes.push({ d: desenho, r: typeof cor === 'string' ? ramp(cor) : cor, z: z, k: k === undefined ? 2 : k, n: this.partes.length });
  };
  Quadro.prototype.capsula = function (a, b, w, cor, z, k) {
    this.add(function (g) { g.lineWidth = Math.max(1, w); g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] + 0.01, b[1]); g.stroke(); }, cor, z, k);
  };
  Quadro.prototype.poli = function (pts, cor, z, k) {
    this.add(function (g) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fill(); }, cor, z, k);
  };
  Quadro.prototype.elipse = function (c, rx, ry, cor, z, k) {
    this.add(function (g) { g.beginPath(); g.ellipse(c[0], c[1], Math.max(.5, rx), Math.max(.5, ry), 0, 0, Math.PI * 2); g.fill(); }, cor, z, k);
  };
  Quadro.prototype.pixels = function (pts, cor, z) {
    var c = hexrgb(cor);
    this.add(function (g) { pts.forEach(function (p) { g.fillRect(Math.round(p[0]), Math.round(p[1]), 1, 1); }); }, [c, c, c], z, 0);
  };
  Quadro.prototype.render = function () {
    var N = FW * FH, rgba = new Uint8ClampedArray(N * 4), ids = new Int16Array(N).fill(-1), zs = [];
    var ordem = this.partes.slice().sort(function (a, b) { return a.z - b.z || a.n - b.n; });
    var m = new Uint8Array(N);
    ordem.forEach(function (p, n) {
      zs.push(p.z);
      sx.clearRect(0, 0, FW, FH); sx.fillStyle = '#fff'; sx.strokeStyle = '#fff';
      p.d(sx);
      var dados = sx.getImageData(0, 0, FW, FH).data, i, x, y;
      for (i = 0; i < N; i++) m[i] = dados[i * 4 + 3] >= 128 ? 1 : 0;
      var k = p.k;
      for (y = 0; y < FH; y++) for (x = 0; x < FW; x++) {
        i = y * FW + x;
        if (!m[i]) continue;
        var cor = p.r[1];
        if (k) {
          var xs = x + k, ys = y + k;
          var sombra = !(xs < FW && ys < FH && m[ys * FW + xs]);
          var luz = !sombra && !(x > 0 && y > 0 && m[(y - 1) * FW + x - 1]);
          cor = sombra ? p.r[0] : luz ? p.r[2] : p.r[1];
        }
        rgba[i * 4] = cor[0]; rgba[i * 4 + 1] = cor[1]; rgba[i * 4 + 2] = cor[2]; rgba[i * 4 + 3] = 255;
        ids[i] = n;
      }
    });
    var res = new Uint8ClampedArray(rgba), dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    for (var y = 0; y < FH; y++) for (var x = 0; x < FW; x++) {
      var i = y * FW + x, id = ids[i];
      if (id >= 0) {
        for (var d = 0; d < 4; d++) {
          var nx = x + dirs[d][0], ny = y + dirs[d][1];
          if (nx < 0 || ny < 0 || nx >= FW || ny >= FH) continue;
          var v = ids[ny * FW + nx];
          if (v > id && zs[v] - zs[id] >= 1) { res[i * 4] = rgba[i * 4] >> 1; res[i * 4 + 1] = rgba[i * 4 + 1] >> 1; res[i * 4 + 2] = rgba[i * 4 + 2] >> 1; break; }
        }
      } else {
        for (var d2 = 0; d2 < 4; d2++) {
          var mx = x + dirs[d2][0], my = y + dirs[d2][1];
          if (mx < 0 || my < 0 || mx >= FW || my >= FH) continue;
          if (ids[my * FW + mx] >= 0) { res[i * 4] = OUT[0]; res[i * 4 + 1] = OUT[1]; res[i * 4 + 2] = OUT[2]; res[i * 4 + 3] = 255; break; }
        }
      }
    }
    var cv = document.createElement('canvas'); cv.width = FW; cv.height = FH;
    cv.getContext('2d').putImageData(new ImageData(res, FW, FH), 0, 0);
    return cv;
  };

  // ---------------- poses dos humanos (pés em y=84, centro em x=40) ----------------
  function P(q, jt, tt, jf, tf, ot, ct, pt, of, cf, pf, cab) { return { q: q, jt: jt, tt: tt, jf: jf, tf: tf, ot: ot, ct: ct, pt: pt, of: of, cf: cf, pf: pf, cab: cab }; }
  var POSES = {
    base:     P([38, 54], [33, 67], [31, 80], [44, 67], [47, 80], [33, 35], [33, 45], [40, 42], [44, 35], [49, 44], [51, 37], [40, 26]),
    base2:    P([38, 55], [33, 68], [31, 80], [44, 68], [47, 80], [33, 36], [33, 46], [40, 43], [44, 36], [49, 45], [51, 38], [40, 27]),
    anda1:    P([38, 54], [32, 66], [27, 79], [45, 66], [51, 79], [33, 35], [31, 45], [35, 52], [44, 35], [47, 45], [49, 53], [40, 26]),
    anda2:    P([38, 53], [36, 66], [34, 80], [44, 64], [42, 77], [33, 34], [35, 44], [39, 51], [44, 34], [45, 44], [43, 52], [40, 25]),
    anda3:    P([38, 54], [44, 66], [50, 79], [33, 66], [28, 79], [33, 35], [36, 45], [41, 52], [44, 35], [42, 45], [38, 52], [40, 26]),
    anda4:    P([38, 53], [42, 64], [40, 77], [37, 66], [36, 80], [33, 34], [34, 44], [37, 51], [44, 34], [46, 44], [46, 52], [40, 25]),
    corre1:   P([40, 53], [30, 62], [23, 71], [48, 64], [53, 79], [37, 34], [31, 40], [30, 47], [48, 34], [53, 41], [58, 37], [47, 25]),
    corre2:   P([40, 52], [44, 64], [46, 79], [37, 61], [29, 69], [37, 33], [42, 40], [47, 37], [48, 33], [46, 41], [42, 47], [47, 24]),
    soco:     P([39, 54], [32, 67], [28, 80], [47, 67], [51, 80], [35, 35], [34, 45], [40, 41], [46, 35], [56, 35], [66, 35], [43, 26]),
    soco2:    P([40, 54], [32, 67], [28, 80], [47, 67], [51, 80], [36, 35], [46, 36], [57, 35], [46, 35], [48, 44], [50, 38], [44, 26]),
    final:    P([40, 53], [33, 67], [30, 80], [46, 66], [50, 80], [35, 34], [33, 44], [38, 40], [46, 34], [53, 29], [55, 17], [43, 25]),
    chute:    P([36, 54], [33, 67], [31, 80], [47, 50], [60, 47], [30, 35], [25, 41], [22, 36], [41, 35], [44, 44], [48, 39], [36, 26]),
    golpe:    P([39, 55], [32, 68], [28, 80], [48, 66], [52, 80], [35, 36], [40, 30], [47, 24], [46, 36], [52, 29], [57, 22], [43, 27]),
    prepara:  P([37, 54], [33, 67], [31, 80], [43, 67], [46, 80], [32, 35], [31, 45], [37, 42], [43, 35], [38, 40], [33, 35], [38, 26]),
    dor:      P([36, 54], [34, 67], [31, 80], [40, 67], [44, 80], [30, 36], [26, 40], [24, 33], [40, 36], [43, 30], [42, 24], [33, 28]),
    pulo:     P([38, 50], [33, 58], [30, 68], [46, 56], [46, 66], [33, 32], [29, 26], [31, 20], [44, 32], [50, 28], [52, 22], [40, 23]),
    voadora:  P([36, 52], [30, 60], [28, 70], [48, 52], [62, 52], [31, 35], [26, 41], [22, 38], [42, 35], [46, 42], [50, 38], [36, 27]),
    agarra:   P([39, 54], [33, 67], [30, 80], [45, 67], [48, 80], [35, 35], [42, 40], [50, 37], [46, 35], [51, 40], [56, 36], [42, 26]),
    joelhada: P([39, 54], [34, 67], [32, 80], [49, 50], [46, 60], [35, 35], [42, 40], [50, 37], [46, 35], [51, 40], [56, 36], [42, 26]),
    arremessa:P([37, 54], [31, 67], [28, 80], [45, 67], [49, 80], [33, 35], [30, 27], [34, 20], [43, 35], [40, 26], [44, 19], [37, 26]),
    especial: P([38, 54], [32, 67], [29, 80], [45, 67], [48, 80], [33, 35], [24, 35], [15, 35], [45, 35], [54, 35], [63, 35], [40, 26]),
    vitoria:  P([38, 54], [33, 67], [31, 80], [44, 67], [47, 80], [33, 35], [30, 44], [33, 50], [44, 35], [48, 26], [48, 17], [40, 26]),
    reto:     P([40, 54], [39, 67], [39, 80], [42, 67], [42, 80], [35, 35], [34, 45], [34, 54], [45, 35], [46, 45], [46, 54], [40, 26])
  };

  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

  function humano(C, pose) {
    var src = POSES[pose] || POSES.base, Pp = {};
    for (var k in src) Pp[k] = [OX + (src[k][0] - 40) * C.sx, CHAO - (84 - src[k][1]) * C.sy];
    var f = new Quadro(), b = C.sx;
    function w(v) { return v * b; }
    var pele = C.pele, roupa = C.camisa, calca = C.calca, bota = C.bota, luva = C.luva || pele;
    function pe(t, z, cor, frente) {
      if ((pose === 'chute' || pose === 'voadora') && frente)
        f.poli([[t[0] - 2, t[1] - 4], [t[0] + 5, t[1] - 3], [t[0] + 6, t[1] + 2], [t[0] - 2, t[1] + 3]], cor, z);
      else
        f.poli([[t[0] - 3, t[1] - 5], [t[0] + 2, t[1] - 5], [t[0] + 6, t[1] - 1], [t[0] + 6, t[1] + 1], [t[0] - 4, t[1] + 1]], cor, z);
    }
    var qt = [Pp.q[0] - w(3), Pp.q[1]], qf = [Pp.q[0] + w(3), Pp.q[1]];
    f.capsula(qt, Pp.jt, w(7), calca, 1); f.capsula(Pp.jt, Pp.tt, w(6), calca, 1); pe(Pp.tt, 2, bota, false);
    function braco(o, c, p, z) {
      if (C.manga === 'longa') { f.capsula(o, c, w(5.5), roupa, z); f.capsula(c, p, w(4.5), roupa, z); }
      else {
        f.capsula(o, c, w(5.5), pele, z);
        if (C.manga === 'curta') f.capsula(o, lerp(o, c, .45), w(6.5), roupa, z + .1);
        f.capsula(c, p, w(5), pele, z);
        if (C.bracadeira) f.capsula(lerp(c, p, .55), p, w(5.5), C.bracadeira, z + .1);
      }
      f.elipse(p, w(3.2), w(3), luva, z + .2);
    }
    braco(Pp.ot, Pp.ct, Pp.pt, 3);
    f.capsula(qf, Pp.jf, w(7.5), calca, 6); f.capsula(Pp.jf, Pp.tf, w(6.5), calca, 6); pe(Pp.tf, 7, bota, true);
    if (C.joelheira) f.elipse(Pp.jf, w(3.5), 3, C.joelheira, 6.5);
    var ot = Pp.ot, of = Pp.of, q = Pp.q, sy = C.sy;
    f.poli([[ot[0] - w(4), ot[1]], [ot[0] - w(2), ot[1] - 2], [of[0] + w(2), of[1] - 2], [of[0] + w(4.5), of[1]], [of[0] + w(4), of[1] + 7 * sy],
            [q[0] + w(4), q[1] - 3], [q[0] - w(5), q[1] - 3], [ot[0] - w(4.5), ot[1] + 7 * sy]], roupa, 8);
    if (C.colete) {
      f.poli([[ot[0] - w(3), ot[1]], [ot[0] + w(2), ot[1]], [q[0] - w(1), q[1] - 3], [q[0] - w(6), q[1] - 3]], C.colete, 8.3);
      f.poli([[of[0] - w(1), of[1]], [of[0] + w(3), of[1]], [q[0] + w(5), q[1] - 3], [q[0] + w(1), q[1] - 3]], C.colete, 8.3);
    }
    if (C.jardineira) {
      f.poli([[q[0] - w(5), q[1] - 14], [q[0] + w(5), q[1] - 14], [q[0] + w(5), q[1] - 1], [q[0] - w(6), q[1] - 1]], calca, 8.4);
      f.capsula([q[0] + w(3), q[1] - 13], [of[0], of[1] + 1], w(2.5), calca, 8.5);
      f.pixels([[q[0] + w(3), q[1] - 12]], '#FFD23F', 8.6);
    }
    if (C.listra) f.poli([[ot[0] - w(2), ot[1] + 6], [of[0] + w(3), of[1] + 6], [of[0] + w(3), of[1] + 9], [ot[0] - w(3), ot[1] + 9]], C.listra, 8.4);
    f.poli([[q[0] - w(6), q[1] - 3], [q[0] + w(5), q[1] - 3], [q[0] + w(5), q[1]], [q[0] - w(6), q[1]]], C.cinto || '#3A2414', 8.6, 1);
    f.pixels([[q[0], q[1] - 2]], '#FFD23F', 8.7);
    var cab = Pp.cab, s = (C.cab || 1) * 1.1;
    f.capsula([(ot[0] + of[0]) / 2, ot[1]], [cab[0], cab[1] + 5], w(4.5), pele, 8.8);
    f.elipse(cab, 6 * s, 7 * s, pele, 9);
    f.elipse([cab[0] - 1.5 * s, cab[1] + 1], 1.6, 2.2, pele, 9.05, 1);
    f.poli([[cab[0] + 5 * s, cab[1]], [cab[0] + 6.6 * s, cab[1] + 1.8], [cab[0] + 5 * s, cab[1] + 2.6]], pele, 9.05, 0);
    var ex = Math.round(cab[0] + 3 * s), ey = Math.round(cab[1] - .5), hc = C.cabelo, est = C.estilo;
    if (est === 'curto') f.poli([[cab[0] - 6 * s, cab[1] - 1], [cab[0] - 5 * s, cab[1] - 7 * s], [cab[0] + 1, cab[1] - 9 * s], [cab[0] + 6 * s, cab[1] - 5 * s], [cab[0] + 5 * s, cab[1] - 3], [cab[0] - 2, cab[1] - 4], [cab[0] - 3, cab[1] + 1]], hc, 9.2);
    else if (est === 'rabo') {
      f.poli([[cab[0] - 6, cab[1] + 1], [cab[0] - 5, cab[1] - 7], [cab[0] + 2, cab[1] - 9], [cab[0] + 7, cab[1] - 4], [cab[0] + 6, cab[1] - 2], [cab[0] + 1, cab[1] - 5], [cab[0] - 2, cab[1] + 2]], hc, 9.2);
      var bal = /anda1|anda3|chute|corre|voadora|pulo/.test(pose) ? 3 : 0;
      f.capsula([cab[0] - 6, cab[1] - 3], [cab[0] - 12 - bal, cab[1] + 6 - bal], 4.5, hc, 8.9);
      f.elipse([cab[0] - 6, cab[1] - 4], 2, 2, C.prendedor || '#39FF88', 9.3);
    } else if (est === 'bone') {
      f.poli([[cab[0] - 6, cab[1] - 1], [cab[0] - 5, cab[1] - 4], [cab[0] + 5, cab[1] - 4], [cab[0] + 5, cab[1] - 2], [cab[0] - 3, cab[1] + 1]], hc, 9.1);
      f.elipse([cab[0] - .5, cab[1] - 5], 6.5, 4, C.bone, 9.3);
      f.poli([[cab[0] - 6, cab[1] - 4], [cab[0] - 12, cab[1] - 3], [cab[0] - 12, cab[1] - 1], [cab[0] - 5, cab[1] - 2]], C.bone, 9.2);
    } else if (est === 'careca') f.pixels([[cab[0] - 1, cab[1] - 6 * s], [cab[0], cab[1] - 6 * s]], '#FFFFFF', 9.5);
    else if (est === 'moicano') f.poli([[cab[0] - 4, cab[1] - 5], [cab[0] - 1, cab[1] - 12], [cab[0] + 2, cab[1] - 12], [cab[0] + 4, cab[1] - 6]], hc, 9.2);
    else if (est === 'chapeu') {
      f.poli([[cab[0] - 11 * s, cab[1] - 4], [cab[0] + 11 * s, cab[1] - 4], [cab[0] + 9 * s, cab[1] - 2], [cab[0] - 9 * s, cab[1] - 2]], C.chapeu, 9.4);
      f.poli([[cab[0] - 6 * s, cab[1] - 4], [cab[0] - 5 * s, cab[1] - 11 * s], [cab[0] + 5 * s, cab[1] - 11 * s], [cab[0] + 6 * s, cab[1] - 4]], C.chapeu, 9.3);
      f.poli([[cab[0] - 6 * s, cab[1] - 6], [cab[0] + 6 * s, cab[1] - 6], [cab[0] + 6 * s, cab[1] - 4], [cab[0] - 6 * s, cab[1] - 4]], '#3A2414', 9.45, 1);
    }
    if (C.mascara) f.poli([[cab[0] - 2, cab[1] + 1], [cab[0] + 7 * s, cab[1] + 1], [cab[0] + 6 * s, cab[1] + 5], [cab[0] + 1, cab[1] + 6]], C.mascara, 9.6);
    if (C.barba) f.poli([[cab[0] - 3, cab[1] + 1], [cab[0] + 6 * s, cab[1] + 2], [cab[0] + 5 * s, cab[1] + 6 * s], [cab[0] + 1, cab[1] + 8 * s], [cab[0] - 3, cab[1] + 5]], C.barba, 9.6);
    if (pose === 'dor') f.pixels([[ex, ey], [ex - 1, ey + 1], [ex + 1, ey + 1]], '#1A1020', 9.8);
    else f.pixels([[ex, ey], [ex, ey + 1]], '#1A1020', 9.8);
    f.pixels([[ex - 1, ey - 2], [ex, ey - 2], [ex + 1, ey - 2]], C.sobrancelha || '#2A1A10', 9.8);
    if (!C.barba && !C.mascara) f.pixels([[ex - 1, ey + 4], [ex, ey + 4]], '#7A3A2A', 9.8);
    if (C.oculos) f.poli([[ex - 2, ey - 1], [ex + 3, ey - 1], [ex + 3, ey + 1], [ex - 2, ey + 1]], C.oculos, 9.9, 0);
    if (C.manga === 'regata') f.elipse(Pp.of, w(3.5), w(3), pele, 9.95);
    braco(Pp.of, Pp.cf, Pp.pf, 10);
    var arma = C.arma;
    if (arma) {
      var pf = Pp.pf, cf = Pp.cf, dx = pf[0] - cf[0], dy = pf[1] - cf[1], n = Math.max(1, Math.hypot(dx, dy)), ux = dx / n, uy = dy / n;
      var parado = /^(base|base2|anda|dor|reto|corre)/.test(pose);
      if (arma === 'chave') {
        if (parado) { ux = .15; uy = -1; }
        var fim = [pf[0] + ux * 16, pf[1] + uy * 16];
        f.capsula(pf, fim, 3, '#C9D2E0', 10.5); f.elipse(fim, 3.5, 3.5, '#C9D2E0', 10.6);
        f.pixels([[fim[0] + ux * 2, fim[1] + uy * 2], [fim[0] + ux * 2 - uy, fim[1] + uy * 2 + ux]], '#5A6378', 10.7);
      } else if (arma === 'cassetete') {
        if (parado) { ux = .35; uy = -.95; }
        f.capsula(pf, [pf[0] + ux * 18, pf[1] + uy * 18], 4.5, '#4A3A2E', 10.5);
        f.capsula([pf[0] + ux * 10, pf[1] + uy * 10], [pf[0] + ux * 13, pf[1] + uy * 13], 5.5, '#8A8F9E', 10.6);
      } else if (arma === 'chicote') {
        if (pose === 'golpe' || pose === 'soco') {
          var pts = [];
          for (var i = 1; i < 16; i++) { var t = i / 15; pts.push([pf[0] + t * 40, pf[1] - 7 * Math.sin(t * 3.1) + t * 10]); pts.push([pf[0] + t * 40, pf[1] - 7 * Math.sin(t * 3.1) + t * 10 + 1]); }
          f.pixels(pts, C.corArma || '#6B4A2A', 10.6);
        } else { f.capsula(pf, [pf[0] + 2, pf[1] + 8], 2.5, C.corArma || '#6B4A2A', 10.5); f.elipse([pf[0] + 2, pf[1] + 10], 3, 2, C.corArma || '#6B4A2A', 10.5); }
      } else if (arma === 'rede' && parado) f.capsula(pf, [pf[0] + 2, pf[1] + 10], 2, '#8A8F9E', 10.5);
    }
    var cv = f.render();
    cv.mao = Pp.pf.slice(); cv.cotovelo = Pp.cf.slice();
    return cv;
  }

  // ---------------- raptor ----------------
  function raptor(C, pose) {
    var f = new Quadro(), s = C.s || 1;
    function E(p) { return [22 + p[0] * s, CHAO - (84 - p[1]) * s]; }
    var corpo = C.corpo, barriga = C.barriga, listra = C.listra;
    var ab = pose === 'ataca' || pose === 'ruge', agacha = pose === 'prepara' ? 3 : 0, inc = ab ? -3 : 0;
    function Ey(p) { return E([p[0], p[1] + agacha]); }
    f.poli([Ey([28, 52]), Ey([4, 44 + inc / 2]), Ey([-6, 42 + inc / 2]), Ey([4, 48]), Ey([26, 58])], corpo, 1);
    var PA = { base: [[34, 60], [30, 70], [34, 80]], anda: [[34, 60], [24, 69], [26, 80]], anda2: [[34, 60], [38, 70], [42, 80]], ataca: [[34, 60], [36, 70], [40, 80]], prepara: [[34, 62], [26, 72], [30, 80]], ruge: [[34, 60], [30, 70], [34, 80]] }[pose] || [[34, 60], [30, 70], [34, 80]];
    f.capsula(E(PA[0]), E(PA[1]), 7 * s, listra, 2); f.capsula(E(PA[1]), E(PA[2]), 4 * s, listra, 2);
    f.poli([E([PA[2][0] - 3, 79]), E([PA[2][0] + 6, 79]), E([PA[2][0] + 7, 81]), E([PA[2][0] - 3, 81])], listra, 2.1, 1);
    f.elipse(Ey([38, 54 + inc / 2]), 13 * s, 8 * s, corpo, 4);
    f.elipse(Ey([40, 59 + inc / 2]), 9 * s, 3.5 * s, barriga, 4.2);
    [28, 34, 40].forEach(function (x0) { f.poli([Ey([x0, 47 + inc / 2]), Ey([x0 + 3, 47 + inc / 2]), Ey([x0 + 1, 53 + inc / 2]), Ey([x0 - 1, 53 + inc / 2])], listra, 4.4, 1); });
    var PF = { base: [[40, 60], [44, 70], [40, 80]], anda: [[40, 60], [50, 69], [52, 80]], anda2: [[40, 60], [36, 70], [30, 80]], ataca: [[40, 60], [38, 70], [34, 80]], prepara: [[40, 62], [48, 72], [44, 80]], ruge: [[40, 60], [44, 70], [40, 80]] }[pose] || [[40, 60], [44, 70], [40, 80]];
    f.capsula(E(PF[0]), E(PF[1]), 8 * s, corpo, 5); f.capsula(E(PF[1]), E(PF[2]), 4.5 * s, corpo, 5);
    f.poli([E([PF[2][0] - 3, 79]), E([PF[2][0] + 6, 79]), E([PF[2][0] + 7, 81]), E([PF[2][0] - 3, 81])], corpo, 5.1, 1);
    f.pixels([E([PF[2][0] + 7, 79])], '#F4EED8', 5.2);
    var nx = 54, ny = 38;
    if (ab) { nx = 58; ny = 44; }
    if (pose === 'prepara') { nx = 52; ny = 46; }
    if (pose === 'ruge') { nx = 52; ny = 32; }
    f.capsula(Ey([46, 50 + inc / 2]), E([nx, ny + 4]), 8 * s, corpo, 6);
    var hx = nx, hy = ny;
    f.poli([E([hx - 4, hy - 4]), E([hx + 4, hy - 6]), E([hx + 14, hy - 3]), E([hx + 15, hy]), E([hx + 4, hy + 2]), E([hx - 4, hy + 3])], corpo, 7);
    var boca = ab ? 5 : 1;
    f.poli([E([hx - 2, hy + 2]), E([hx + 12, hy + 1 + boca * .6]), E([hx + 11, hy + 3 + boca]), E([hx - 2, hy + 5])], barriga, 6.9);
    if (ab) {
      var dt = [], db = [];
      for (var i = 2; i < 12; i += 2) dt.push(E([hx + i, hy + 1 + (i % 4 ? 1 : 0)]));
      for (var j = 2; j < 11; j += 2) db.push(E([hx + j, hy + 3 + boca - (j % 4 ? 1 : 0)]));
      f.pixels(dt.concat(db), '#FFFFFF', 7.1);
    }
    f.pixels([E([hx + 5, hy - 3]), E([hx + 6, hy - 3])], C.olho, 7.2);
    f.pixels([E([hx + 4, hy - 5]), E([hx + 7, hy - 5])], '#1A1020', 7.2);
    for (var c = 0; c < 3; c++) f.poli([E([hx - 4 + c * 3, hy - 4 - c * .6]), E([hx - 2 + c * 3, hy - 8 - c * .6]), E([hx + c * 3, hy - 4 - c * .6])], listra, 6.8, 1);
    var bm = ab ? 50 : 57;
    f.capsula(Ey([48, 52]), Ey([54, bm]), 3.5 * s, corpo, 8);
    f.pixels([Ey([55, bm + 1]), Ey([56, bm + 2])], '#F4EED8', 8.1);
    return f.render();
  }

  // ---------------- elenco ----------------
  var ELENCO = {
    rex: { tipo: 'humano', nome: 'REX', sx: 1.22, sy: 1.04, cab: 1.05, pele: '#E3A57A', cabelo: '#B4451E', estilo: 'curto', barba: '#B4451E', camisa: '#2F6B4F', manga: 'regata', listra: '#FF8A1A', calca: '#6B4E34', bota: '#3A2414', luva: '#5A3A22', bracadeira: '#5A3A22', cinto: '#2A1A10' },
    lia: { tipo: 'humano', nome: 'LIA', sx: .95, sy: 1, pele: '#F2C29B', cabelo: '#FF7A1A', estilo: 'rabo', prendedor: '#39FF88', camisa: '#1E7BFF', manga: 'curta', calca: '#2B2F45', bota: '#F4F7FC', luva: '#1A1A28', listra: '#F4F7FC', sobrancelha: '#C85A10' },
    teo: { tipo: 'humano', nome: 'TEO', sx: 1.05, sy: 1, pele: '#8D5A3B', cabelo: '#1A1A1A', estilo: 'bone', bone: '#FF8A1A', camisa: '#FFD23F', manga: 'curta', calca: '#2F7A6B', jardineira: true, bota: '#3A2414', luva: '#4A4E5E', arma: 'chave' },
    capanga: { tipo: 'humano', nome: 'CAPANGA', sx: 1, sy: .98, pele: '#C9905F', cabelo: '#2A1A10', estilo: 'curto', mascara: '#7A2E3A', camisa: '#3A3A3A', manga: 'regata', colete: '#6B6B3A', calca: '#4E5A3A', bota: '#1A1A1A', luva: '#1A1A1A', arma: 'rede' },
    punk: { tipo: 'humano', nome: 'PUNK', sx: 1, sy: 1, pele: '#E0B08A', cabelo: '#39FF88', estilo: 'moicano', camisa: '#5A2E6B', manga: 'longa', calca: '#2B2F45', bota: '#111111', oculos: '#111111', joelheira: '#8A8F9E' },
    brutao: { tipo: 'humano', nome: 'BRUTAO', sx: 1.45, sy: 1.12, pele: '#B87A55', cabelo: '#111111', estilo: 'careca', camisa: '#4A4E5E', manga: 'regata', calca: '#3A3F55', bota: '#111111', luva: '#2A2A2A', bracadeira: '#8A8F9E', cinto: '#111111', arma: 'cassetete', joelheira: '#8A8F9E' },
    bronco: { tipo: 'humano', nome: 'CACADOR BRONCO', sx: 1.5, sy: 1.18, cab: 1.1, pele: '#C98B63', cabelo: '#5A3A1A', estilo: 'chapeu', chapeu: '#7A5A2A', barba: '#5A3A1A', camisa: '#8A6A3A', manga: 'longa', colete: '#5A4224', calca: '#3A3A3A', bota: '#2A1A10', luva: '#3A2414', arma: 'chicote' },
    motoqueiro: { tipo: 'humano', nome: 'MOTOQUEIRO', sx: 1.05, sy: 1, pele: '#D49A70', cabelo: '#1A1A1A', estilo: 'bone', bone: '#22252E', camisa: '#2A2A34', manga: 'longa', colete: '#7A1E2E', calca: '#1E2230', bota: '#111111', luva: '#111111', oculos: '#111111', joelheira: '#5A5F6E', arma: 'cassetete' },
    furia: { tipo: 'humano', nome: 'MOTOQUEIRA FURIA', sx: 1.25, sy: 1.12, cab: 1.05, pele: '#E8B48C', cabelo: '#D21E3C', estilo: 'rabo', prendedor: '#FFD23F', camisa: '#1A1A22', manga: 'longa', colete: '#8A1E2E', listra: '#FFD23F', calca: '#1A1A28', bota: '#2A2A2A', luva: '#111111', oculos: '#111111', sobrancelha: '#8A1020', arma: 'chicote', corArma: '#A8AEBE' },
    barao: { tipo: 'humano', nome: 'BARAO DOS DINOS', sx: 1.55, sy: 1.2, cab: 1.1, pele: '#D7A07A', cabelo: '#D8D8E0', estilo: 'chapeu', chapeu: '#1A1A28', barba: '#D8D8E0', camisa: '#5A1E6B', manga: 'longa', colete: '#2A1A3A', calca: '#1A1A28', bota: '#111111', luva: '#E6ECF7', cinto: '#FFD23F', arma: 'chicote', corArma: '#FFD23F' },
    raptor: { tipo: 'raptor', nome: 'RAPTOR', corpo: '#4E9A3A', barriga: '#D9E39A', listra: '#2E6B24', olho: '#FFD23F' },
    alfa: { tipo: 'raptor', nome: 'RAPTOR ALFA', corpo: '#9A3A2E', barriga: '#EAC08A', listra: '#5A1E16', olho: '#39FF88', s: 1.15 }
  };
  var POSES_H = ['base', 'base2', 'anda1', 'anda2', 'anda3', 'anda4', 'corre1', 'corre2', 'soco', 'soco2', 'final', 'chute', 'golpe', 'prepara', 'dor', 'pulo', 'voadora', 'agarra', 'joelhada', 'arremessa', 'especial', 'vitoria', 'reto'];
  var POSES_R = ['base', 'anda', 'anda2', 'ataca', 'prepara', 'ruge'];

  var cache = {};
  function quadro(id, pose) {
    var k = id + ':' + pose;
    if (cache[k]) return cache[k];
    var C = ELENCO[id];
    cache[k] = C.tipo === 'raptor' ? raptor(C, pose) : humano(C, pose);
    return cache[k];
  }

  // gera tudo aos poucos (para não travar o celular)
  function preparar(ids, aoProgresso, aoTerminar) {
    var fila = [];
    ids.forEach(function (id) { (ELENCO[id].tipo === 'raptor' ? POSES_R : POSES_H).forEach(function (p) { fila.push([id, p]); }); });
    var total = fila.length, feitos = 0;
    function passo() {
      var t0 = performance.now();
      while (fila.length && performance.now() - t0 < 12) { var it = fila.shift(); quadro(it[0], it[1]); feitos++; }
      aoProgresso && aoProgresso(feitos / total);
      if (fila.length) setTimeout(passo, 0); else aoTerminar && aoTerminar();
    }
    passo();
  }

  window.MDSprites = {
    FW: FW, FH: FH, CHAO: CHAO, OX: OX, ELENCO: ELENCO, quadro: quadro, preparar: preparar,
    // Sprites do PixelLab: quando chegarem, cada animação vira { id: { pose: [canvas, canvas, ...] } }
    externos: {}
  };
})();
