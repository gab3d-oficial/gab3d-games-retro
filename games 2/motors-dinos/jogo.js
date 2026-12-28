/* =========================================================
   MOTORS & DINOS — beat 'em up 16 bits original Gab 3D
   Tela 256x224 · 4 botões
   ← → ↑ ↓  anda · dois toques para frente = corre
   A  golpe (combo) · correndo + A = golpe de corrida
   B  pula · A no ar = voadora
   A + B  especial (gasta um pouco de vida)
   Encostou andando no inimigo = agarra · A joelhada · B ou trás+A arremessa
   X  arremessa a arma que estiver segurando · START pausa
   ========================================================= */
(function () {
  'use strict';
  var W = 256, H = 224, HUD = 28;
  var CHAO_MIN = 146, CHAO_MAX = 214;
  var tela = document.getElementById('tela');
  tela.width = W; tela.height = H;
  var g = tela.getContext('2d'); g.imageSmoothingEnabled = false;
  var IN = window.GabInput, SOM = window.GabAudio, F = window.GabFont, SP = window.MDSprites;

  var COR = { branco: '#F4F7FC', texto: '#E6ECF7', apagado: '#7A86A8', navy: '#0A0F1C', painel: 'rgba(8,10,22,.9)',
    azul: '#1E7BFF', laranja: '#FF8A1A', amarelo: '#FFD23F', vermelho: '#FF4D6D', verde: '#39FF88', sombra: 'rgba(10,6,20,.38)' };
  var CHAVE = 'gab3d.motorsdinos.recorde', recorde = 0;
  try { recorde = parseInt(localStorage.getItem(CHAVE) || '0', 10) || 0; } catch (e) {}

  // ---------------- heróis ----------------
  var HEROIS = [
    { id: 'rex', nome: 'REX', desc: 'FORTE E PESADO', forca: 3, veloc: 1, alcance: 2,
      vel: 50, dano: 1.3, alc: 24, combo: ['soco', 'soco2', 'final'], especial: 'terremoto' },
    { id: 'lia', nome: 'LIA', desc: 'RAPIDA NOS CHUTES', forca: 1, veloc: 3, alcance: 2,
      vel: 70, dano: 0.85, alc: 24, combo: ['soco', 'soco2', 'chute', 'chute'], especial: 'giro' },
    { id: 'teo', nome: 'TEO', desc: 'MECANICO DA CHAVE', forca: 2, veloc: 2, alcance: 3,
      vel: 60, dano: 1.0, alc: 30, combo: ['soco', 'golpe', 'final'], especial: 'chave' }
  ];

  // ---------------- inimigos ----------------
  var TIPOS = {
    capanga: { sprite: 'capanga', nome: 'CAPANGA', hp: 40, vel: 34, dano: 8, alc: 24, pontos: 100, agarravel: true },
    punk:    { sprite: 'punk', nome: 'PUNK', hp: 36, vel: 50, dano: 7, alc: 22, pontos: 150, agarravel: true, agil: true },
    brutao:  { sprite: 'brutao', nome: 'BRUTAO', hp: 95, vel: 24, dano: 16, alc: 30, pontos: 350, pesado: true },
    raptor:  { sprite: 'raptor', nome: 'RAPTOR', hp: 50, vel: 56, dano: 12, alc: 26, pontos: 250, dino: true, agarravel: true },
    bronco:  { sprite: 'bronco', nome: 'CACADOR BRONCO', hp: 330, vel: 30, dano: 15, alc: 58, pontos: 5000, pesado: true, chefe: true, chicote: true },
    motoqueiro: { sprite: 'motoqueiro', nome: 'MOTOQUEIRO', hp: 55, vel: 44, dano: 10, alc: 26, pontos: 200, agarravel: true },
    alfa:    { sprite: 'alfa', nome: 'RAPTOR ALFA', hp: 140, vel: 62, dano: 16, alc: 28, pontos: 1500, dino: true },
    furia:   { sprite: 'furia', nome: 'MOTOQUEIRA FURIA', hp: 380, vel: 42, dano: 15, alc: 58, pontos: 6000, chefe: true, chicote: true },
    barao:   { sprite: 'barao', nome: 'BARAO DOS DINOS', hp: 460, vel: 30, dano: 18, alc: 58, pontos: 8000, pesado: true, chefe: true, chicote: true }
  };

  // ---------------- fase ----------------
  var FASES = [
    { nome: 'FASE 1 - A SELVA', sub: 'RESGATE OS DINOS DA GANGUE', comprimento: 1520,
      itens: [{ x: 300, y: 170, tipo: 'barril', dentro: 'carne' }, { x: 560, y: 200, tipo: 'caixa', dentro: 'cano' },
              { x: 830, y: 160, tipo: 'barril', dentro: 'faca' }, { x: 1060, y: 196, tipo: 'caixa', dentro: 'fruta' },
              { x: 1180, y: 165, tipo: 'barril', dentro: 'carne' }, { x: 1300, y: 205, tipo: 'caixa', dentro: 'osso' }],
      ondas: [
        { x: 140,  inimigos: ['capanga', 'capanga'] },
        { x: 400,  inimigos: ['capanga', 'punk', 'capanga'] },
        { x: 660,  inimigos: ['raptor', 'capanga', 'punk'] },
        { x: 920,  inimigos: ['brutao', 'capanga', 'capanga', 'punk'] },
        { x: 1100, inimigos: ['raptor', 'raptor', 'punk', 'capanga'] },
        { x: 1264, inimigos: ['bronco'], chefe: true }
      ], tema: 'selva', reforco: ['capanga', 'punk'] },
    { nome: 'FASE 2 - A CIDADE', sub: 'A GANGUE FUGIU DE MOTO', comprimento: 1600, tema: 'cidade', reforco: ['motoqueiro', 'punk'],
      itens: [{ x: 280, y: 196, tipo: 'caixa', dentro: 'cano' }, { x: 520, y: 166, tipo: 'barril', dentro: 'fruta' },
              { x: 790, y: 204, tipo: 'caixa', dentro: 'faca' }, { x: 1010, y: 170, tipo: 'barril', dentro: 'carne' },
              { x: 1230, y: 198, tipo: 'caixa', dentro: 'cano' }, { x: 1380, y: 168, tipo: 'barril', dentro: 'carne' }],
      ondas: [
        { x: 140,  inimigos: ['motoqueiro', 'punk'] },
        { x: 400,  inimigos: ['motoqueiro', 'capanga', 'punk'] },
        { x: 660,  inimigos: ['brutao', 'motoqueiro', 'punk'] },
        { x: 900,  inimigos: ['raptor', 'motoqueiro', 'motoqueiro', 'capanga'] },
        { x: 1140, inimigos: ['brutao', 'brutao', 'punk', 'motoqueiro'] },
        { x: 1344, inimigos: ['furia'], chefe: true }
      ] },
    { nome: 'FASE 3 - A FABRICA', sub: 'LIBERTE TODOS OS DINOS', comprimento: 1700, tema: 'fabrica', reforco: ['raptor', 'motoqueiro'],
      itens: [{ x: 300, y: 172, tipo: 'barril', dentro: 'carne' }, { x: 560, y: 202, tipo: 'caixa', dentro: 'osso' },
              { x: 820, y: 168, tipo: 'barril', dentro: 'faca' }, { x: 1080, y: 200, tipo: 'caixa', dentro: 'fruta' },
              { x: 1300, y: 170, tipo: 'barril', dentro: 'carne' }, { x: 1460, y: 204, tipo: 'caixa', dentro: 'cano' }],
      ondas: [
        { x: 140,  inimigos: ['capanga', 'motoqueiro', 'punk'] },
        { x: 420,  inimigos: ['raptor', 'raptor', 'capanga'] },
        { x: 700,  inimigos: ['brutao', 'motoqueiro', 'punk', 'capanga'] },
        { x: 980,  inimigos: ['alfa', 'raptor'] },
        { x: 1220, inimigos: ['brutao', 'motoqueiro', 'motoqueiro', 'punk', 'raptor'] },
        { x: 1444, inimigos: ['barao'], chefe: true }
      ] }
  ];
  var ITENS = {
    carne: { cura: 50, pontos: 300 }, fruta: { cura: 20, pontos: 150 },
    cano: { arma: 'cano', usos: 12, pontos: 50 }, osso: { arma: 'osso', usos: 12, pontos: 50 },
    faca: { arma: 'faca', usos: 1, arremesso: true, pontos: 50 }
  };

  // ---------------- estado ----------------
  var estado = 'carregando', tEstado = 0, relogio = 0, ultimo = 0, carga = 0;
  var escolha = 0, faseN = 0, fase = null, cam = 0, travaCam = null, ondaN = 0;
  var heroi = null, ents = [], objetos = [], itens = [], tiros = [], efeitos = [], textos = [];
  var vidas = 3, pontos = 0, alvoHud = null, alvoHudT = 0, tremor = 0, parada = 0, goT = 0, novoRecorde = false, reforcoT = 0;
  var ultToque = { left: -1, right: -1 };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(n) { n = (n << 13) ^ n; return ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 0x7fffffff; }
  function baseCam() { return travaCam !== null ? travaCam : cam; }

  // =========================================================
  //  CENÁRIO (camadas pré-desenhadas com parallax)
  // =========================================================
  var camadas = {};
  function novaCamada(w, h, desenha) { var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.imageSmoothingEnabled = false; desenha(x, w, h); return c; }
  function bola(x, cx, cy, r, cor) { x.fillStyle = cor; for (var yy = -r; yy <= r; yy++) { var dx = Math.round(Math.sqrt(Math.max(0, r * r - yy * yy))); x.fillRect(Math.round(cx - dx), Math.round(cy + yy), dx * 2 + 1, 1); } }

  function preparaCenario() {
    preparaCidade(); preparaFabrica();
    camadas.longe = novaCamada(512, 120, function (x) {
      x.fillStyle = '#6A4E7E';
      for (var i = 0; i < 52; i++) { var w = 18 + i * 3.4; x.fillRect(Math.round(150 - w / 2), 38 + i, Math.round(w), 1); }
      x.fillStyle = '#4E3A60'; for (var j = 0; j < 52; j++) { var w2 = 18 + j * 3.4; x.fillRect(150, 38 + j, Math.round(w2 / 2), 1); }
      x.fillStyle = '#FF8A1A'; x.fillRect(142, 37, 17, 2); x.fillStyle = '#FFD23F'; x.fillRect(146, 37, 8, 1);
      for (var k = 0; k < 6; k++) { x.fillStyle = '#C8323C'; x.fillRect(146 + (k % 3) * 3, 39 + k * 2, 1, 3); }
      for (var m = 0; m < 9; m++) {
        var mx = m * 64 - 20, alt = 30 + hash(m + 3) * 24;
        for (var yy = 0; yy < alt; yy++) {
          var ww = (yy / alt) * 90; x.fillStyle = yy % 7 < 1 ? '#2F6A58' : '#3B7E66';
          x.fillRect(Math.round(mx + 45 - ww / 2), Math.round(92 - alt + yy), Math.round(ww), 1);
        }
      }
      x.fillStyle = '#2C6450'; x.fillRect(0, 90, 512, 30);
    });
    camadas.meio = novaCamada(512, 120, function (x) {
      for (var t = 0; t < 26; t++) {
        var cx = hash(t) * 512, cy = 60 + hash(t + 7) * 26, r = 14 + hash(t + 13) * 12;
        [0, 512, -512].forEach(function (o) {
          bola(x, cx + o, cy, r, '#1F6B3E'); bola(x, cx + o - r * .25, cy - r * .3, r * .7, '#2A8A4E'); bola(x, cx + o - r * .4, cy - r * .45, r * .35, '#3FA862');
        });
      }
      x.fillStyle = '#18583A'; x.fillRect(0, 84, 512, 36);
      for (var u = 0; u < 40; u++) { x.fillStyle = '#2A8A4E'; x.fillRect(Math.round(hash(u + 50) * 512), 82 + Math.round(hash(u + 90) * 4), 6, 3); }
    });
    camadas.perto = novaCamada(512, 150, function (x) {
      for (var p = 0; p < 4; p++) {
        var px = 40 + p * 128 + hash(p + 21) * 40, alto = 70 + hash(p + 31) * 40;
        for (var t = 0; t < alto; t += 4) {
          var ox = Math.round(px + Math.sin(t / 22) * 6);
          x.fillStyle = (t / 4) % 2 ? '#7A4E2A' : '#8E5E34'; x.fillRect(ox, 150 - t - 4, 8, 4);
          x.fillStyle = '#5A3418'; x.fillRect(ox + 6, 150 - t - 4, 2, 4);
        }
        var tx = Math.round(px + Math.sin(alto / 22) * 6) + 4, ty = 150 - alto - 4;
        [[-1, -.2], [1, -.25], [-1, .35], [1, .4], [-.4, -.9], [.5, -.85]].forEach(function (d) {
          for (var s = 0; s < 22; s++) { var lx = tx + d[0] * s * 1.3, ly = ty + d[1] * s * 1.3 + (s * s) / 30;
            x.fillStyle = s % 3 ? '#2FA84F' : '#1F7A3A'; x.fillRect(Math.round(lx), Math.round(ly), 3, 3); }
        });
        bola(x, tx, ty, 3, '#5A3418');
      }
      for (var f = 0; f < 18; f++) {
        var fx = hash(f + 70) * 512, fy = 146;
        for (var a = -3; a <= 3; a++) for (var s2 = 0; s2 < 10; s2++) { x.fillStyle = (s2 + a) % 2 ? '#2A8A4E' : '#3FA862'; x.fillRect(Math.round(fx + a * s2 * .9), Math.round(fy - s2 * 1.4 + Math.abs(a) * s2 * .25), 2, 2); }
      }
    });
    camadas.chao = novaCamada(256, H - 130, function (x, w, h) {
      x.fillStyle = '#9A6A3A'; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 260; i++) { var cx = hash(i + 200) * w, cy = hash(i + 400) * h; x.fillStyle = hash(i + 600) > .5 ? '#8A5C30' : '#A8784A'; x.fillRect(Math.round(cx), Math.round(cy), 2 + Math.round(hash(i) * 3), 1); }
      for (var r = 0; r < 14; r++) { var rx = hash(r + 900) * w, ry = 20 + hash(r + 950) * (h - 24); x.fillStyle = '#7A7A80'; x.fillRect(Math.round(rx), Math.round(ry), 5, 3); x.fillStyle = '#9A9AA2'; x.fillRect(Math.round(rx), Math.round(ry), 3, 1); x.fillStyle = '#4E4E56'; x.fillRect(Math.round(rx + 1), Math.round(ry + 3), 5, 1); }
      x.fillStyle = '#87592F';
      for (var s = 0; s < w; s += 12) { x.fillRect(s, 50, 8, 1); x.fillRect(s + 5, 58, 8, 1); }
      x.fillStyle = '#3FA862'; x.fillRect(0, 0, w, 6); x.fillStyle = '#2F8F4E'; x.fillRect(0, 6, w, 3);
      for (var gg = 0; gg < w; gg += 3) { x.fillStyle = gg % 2 ? '#3FA862' : '#56C278'; x.fillRect(gg, 9 + (hash(gg) * 4 | 0), 1, 3); }
    });
  }

  // ---------- FASE 2: cidade à noite ----------
  var cidade = {}, fabrica = {};
  function janelas(x, bx, by, bw, bh, semente, acesas) {
    for (var jy = by + 4; jy < by + bh - 4; jy += 7) for (var jx = bx + 3; jx < bx + bw - 4; jx += 6) {
      var h = hash(semente + jx * 7 + jy * 13);
      x.fillStyle = h < acesas ? (h < acesas * .35 ? '#FFE9A8' : '#FFD23F') : '#1C2240';
      x.fillRect(jx, jy, 3, 4);
    }
  }
  function preparaCidade() {
    cidade.longe = novaCamada(512, 120, function (x) {
      for (var i = 0; i < 16; i++) {
        var bw = 22 + hash(i + 5) * 22, bh = 40 + hash(i + 11) * 60, bx = i * 32 + hash(i) * 8, by = 110 - bh;
        x.fillStyle = '#1A1F3E'; x.fillRect(Math.round(bx), Math.round(by), Math.round(bw), Math.round(bh) + 10);
        janelas(x, Math.round(bx), Math.round(by), Math.round(bw), Math.round(bh), i * 31, .28);
        if (hash(i + 40) > .7) { x.fillStyle = '#FF4D6D'; x.fillRect(Math.round(bx + bw / 2), Math.round(by) - 8, 1, 8); x.fillRect(Math.round(bx + bw / 2) - 1, Math.round(by) - 9, 3, 2); }
      }
    });
    cidade.meio = novaCamada(512, 120, function (x) {
      var cores = ['#2B2F55', '#33285A', '#283C5A'];
      for (var i = 0; i < 8; i++) {
        var bw = 46 + hash(i + 70) * 24, bh = 60 + hash(i + 80) * 40, bx = i * 64 + 4, by = 120 - bh;
        x.fillStyle = cores[i % 3]; x.fillRect(Math.round(bx), Math.round(by), Math.round(bw), Math.round(bh));
        x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(Math.round(bx + bw - 6), Math.round(by), 6, Math.round(bh));
        janelas(x, Math.round(bx), Math.round(by), Math.round(bw) - 6, Math.round(bh), i * 57 + 300, .42);
        if (i % 3 === 1) {             // letreiro de neon (sem marca)
          var nx = Math.round(bx + 8), ny = Math.round(by + 10), cor = i % 2 ? '#39FF88' : '#FF4DD8';
          x.fillStyle = '#0A0F1C'; x.fillRect(nx - 2, ny - 2, 30, 12);
          x.fillStyle = cor; x.fillRect(nx, ny, 26, 1); x.fillRect(nx, ny + 7, 26, 1); x.fillRect(nx, ny, 1, 8); x.fillRect(nx + 25, ny, 1, 8);
          x.fillRect(nx + 4, ny + 3, 4, 2); x.fillRect(nx + 11, ny + 3, 4, 2); x.fillRect(nx + 18, ny + 3, 4, 2);
        }
      }
    });
    cidade.perto = novaCamada(512, 150, function (x) {
      for (var p = 0; p < 4; p++) {          // postes de luz
        var px = 30 + p * 128;
        x.fillStyle = '#3A3F55'; x.fillRect(px, 46, 4, 104); x.fillRect(px, 46, 22, 3);
        x.fillStyle = '#5A6378'; x.fillRect(px + 1, 46, 1, 104);
        x.fillStyle = '#FFE9A8'; x.fillRect(px + 16, 49, 8, 3);
        x.fillStyle = 'rgba(255,233,168,.12)';
        for (var k = 0; k < 40; k++) x.fillRect(px + 20 - k * .45, 52 + k * 2.4, k * .9 + 2, 2);
      }
      for (var c = 0; c < 6; c++) {           // grades e lixeiras
        var cx = 70 + c * 86;
        x.fillStyle = '#2A2F45'; for (var gx = 0; gx < 30; gx += 4) x.fillRect(cx + gx, 128, 2, 22); x.fillRect(cx, 128, 30, 2);
      }
    });
    cidade.chao = novaCamada(256, H - 130, function (x, w, h) {
      x.fillStyle = '#5A5F72'; x.fillRect(0, 0, w, 14);                 // calçada
      for (var i = 0; i < w; i += 16) { x.fillStyle = '#4A4E5E'; x.fillRect(i, 0, 1, 14); }
      x.fillStyle = '#8A8F9E'; x.fillRect(0, 13, w, 2);                // meio-fio
      x.fillStyle = '#2E3140'; x.fillRect(0, 15, w, h - 15);            // asfalto
      for (var j = 0; j < 220; j++) { x.fillStyle = hash(j + 1300) > .5 ? '#272A38' : '#363A4C'; x.fillRect(Math.round(hash(j + 1400) * w), 15 + Math.round(hash(j + 1500) * (h - 16)), 2, 1); }
      x.fillStyle = '#FFD23F'; for (var f = 0; f < w; f += 32) x.fillRect(f + 4, 52, 18, 3);   // faixa
    });
  }
  // ---------- FASE 3: fábrica da gangue ----------
  function preparaFabrica() {
    fabrica.longe = novaCamada(512, 120, function (x) {
      for (var i = 0; i < 5; i++) {                       // chaminés
        var cx = 30 + i * 104, ch = 60 + hash(i + 900) * 30;
        x.fillStyle = '#4A2A3A'; x.fillRect(cx, 110 - ch, 12, ch);
        x.fillStyle = '#FF4D6D'; x.fillRect(cx, 110 - ch + 6, 12, 2); x.fillRect(cx, 110 - ch + 14, 12, 2);
      }
      for (var b = 0; b < 10; b++) { var bw = 50 + hash(b + 950) * 30, bh = 30 + hash(b + 960) * 26; x.fillStyle = '#3A2238'; x.fillRect(b * 52, 110 - bh, bw, bh + 10); }
      x.fillStyle = '#2E1A2E'; x.fillRect(0, 104, 512, 16);
    });
    fabrica.meio = novaCamada(512, 120, function (x) {
      for (var i = 0; i < 4; i++) {                        // galpões com telhado serrilhado
        var gx = i * 128, gy = 50;
        x.fillStyle = '#5A3A4A'; x.fillRect(gx, gy + 14, 120, 70);
        for (var t = 0; t < 120; t += 20) { x.fillStyle = '#6E4A5A'; for (var k = 0; k < 14; k++) x.fillRect(gx + t, gy + 14 - k, 20 - Math.round(k * 20 / 14), 1); }
        x.fillStyle = '#2A1A24'; x.fillRect(gx + 40, gy + 44, 40, 40);                  // portão
        for (var r = 0; r < 40; r += 4) { x.fillStyle = '#3A2430'; x.fillRect(gx + 40, gy + 44 + r, 40, 1); }
        x.fillStyle = '#FFD23F'; x.fillRect(gx + 12, gy + 26, 14, 8); x.fillRect(gx + 94, gy + 26, 14, 8);   // janelas acesas
      }
      x.fillStyle = '#4A2E3C'; x.fillRect(0, 112, 512, 8);
    });
    fabrica.perto = novaCamada(512, 150, function (x) {
      x.fillStyle = '#6F7EA3'; x.fillRect(0, 30, 512, 6); x.fillStyle = '#8A97B8'; x.fillRect(0, 30, 512, 2);   // cano no alto
      for (var p = 0; p < 6; p++) { var px = 40 + p * 90; x.fillStyle = '#5A6378'; x.fillRect(px, 36, 5, 114); x.fillStyle = '#8A97B8'; x.fillRect(px, 36, 1, 114); }
      for (var j = 0; j < 4; j++) {                         // jaulas vazias de dinos
        var jx = 80 + j * 128;
        x.fillStyle = '#2A2F45'; x.fillRect(jx, 112, 40, 38);
        x.fillStyle = '#8A8F9E'; for (var b = 0; b <= 40; b += 6) x.fillRect(jx + b, 112, 2, 38); x.fillRect(jx, 112, 42, 2);
      }
    });
    fabrica.chao = novaCamada(256, H - 130, function (x, w, h) {
      x.fillStyle = '#6A6E7A'; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 240; i++) { x.fillStyle = hash(i + 2000) > .5 ? '#5E626E' : '#767A86'; x.fillRect(Math.round(hash(i + 2100) * w), Math.round(hash(i + 2200) * h), 3, 1); }
      for (var k = 0; k < w; k += 64) { x.fillStyle = '#4E525E'; x.fillRect(k, 0, 1, h); }
      for (var f = 0; f < w; f += 12) { x.fillStyle = '#FFD23F'; x.fillRect(f, 0, 6, 5); x.fillStyle = '#1A1A1A'; x.fillRect(f + 6, 0, 6, 5); }  // faixa de perigo
      x.fillStyle = '#3A3E4A'; x.fillRect(0, 5, w, 2);
    });
  }

  function tile(c, off, y) { var w = c.width, o = -((off % w) + w) % w; for (var x = o; x < W; x += w) g.drawImage(c, Math.round(x), y); }
  function desenhaCenario() {
    var tema = fase && fase.tema;
    if (tema === 'cidade') {
      var gc = g.createLinearGradient(0, HUD, 0, 140); gc.addColorStop(0, '#0B0F2E'); gc.addColorStop(1, '#4A2E6B');
      g.fillStyle = gc; g.fillRect(0, HUD, W, 140 - HUD);
      for (var e = 0; e < 30; e++) { if ((hash(e + 7000) * 10 + relogio * 2) % 10 > 1.5) { g.fillStyle = '#E6ECF7'; g.fillRect(Math.round(hash(e + 7100) * W), Math.round(HUD + 2 + hash(e + 7200) * 40), 1, 1); } }
      g.fillStyle = '#FFF1C8'; bola(g, 210, 52, 9, '#FFF1C8'); bola(g, 206, 49, 8, '#0E1236');
      tile(cidade.longe, cam * 0.12, 30); tile(cidade.meio, cam * 0.35, 40); tile(cidade.perto, cam * 0.65, 0); tile(cidade.chao, cam, 130);
      return;
    }
    if (tema === 'fabrica') {
      var gf = g.createLinearGradient(0, HUD, 0, 140); gf.addColorStop(0, '#5A1E3A'); gf.addColorStop(1, '#FF8A4A');
      g.fillStyle = gf; g.fillRect(0, HUD, W, 140 - HUD);
      bola(g, 60, 104, 18, '#FFD7A0');
      for (var n = 0; n < 6; n++) { var sx = ((n * 89 - cam * 0.12) % 512 + 512) % 512, sy = 40 - ((relogio * 8 + n * 13) % 30); g.fillStyle = 'rgba(70,50,70,.55)'; g.fillRect(Math.round(sx % W), Math.round(sy), 10, 5); }
      tile(fabrica.longe, cam * 0.12, 30); tile(fabrica.meio, cam * 0.35, 40); tile(fabrica.perto, cam * 0.65, 0); tile(fabrica.chao, cam, 130);
      return;
    }
    var grd = g.createLinearGradient(0, HUD, 0, 140);
    grd.addColorStop(0, '#3E7FD9'); grd.addColorStop(1, '#BDE3FF');
    g.fillStyle = grd; g.fillRect(0, HUD, W, 140 - HUD);
    for (var n = 0; n < 4; n++) {
      var nx = ((n * 97 - cam * 0.05 - relogio * 3) % 330 + 330) % 330 - 40, ny = 40 + n * 9;
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(Math.round(nx), ny, 34, 5); g.fillRect(Math.round(nx + 6), ny - 3, 20, 3);
    }
    tile(camadas.longe, cam * 0.12, 28);
    var fx = Math.round(150 - ((cam * 0.12) % 512));
    for (var i = 0; i < 3; i++) { var fy = 60 - i * 7 - ((relogio * 6) % 7); g.fillStyle = 'rgba(220,220,235,.6)'; g.fillRect(fx - 4 + i * 3, Math.round(fy), 8 + i * 2, 4); }
    tile(camadas.meio, cam * 0.35, 46);
    tile(camadas.perto, cam * 0.65, 0);
    tile(camadas.chao, cam, 130);
  }

  // =========================================================
  //  DESENHO DE PERSONAGENS
  // =========================================================
  function sombra(x, y, larg) {
    g.fillStyle = COR.sombra;
    for (var i = -2; i <= 2; i++) { var w = Math.round(larg * Math.sqrt(1 - (i * i) / 6.5)); g.fillRect(Math.round(x - w), Math.round(y + i), w * 2, 1); }
  }
  function ehDino(id) { return SP.ELENCO[id].tipo === 'raptor'; }

  // Sprites do PixelLab, quando existirem, substituem os de código
  function pegaQuadro(id, pose) {
    var ext = SP.externos[id] && SP.externos[id][pose];
    if (ext && ext.length) return ext[Math.floor(relogio * 8) % ext.length];
    return SP.quadro(id, pose);
  }
  function desenhaFrame(id, pose, x, y, f, escala) {
    var q = pegaQuadro(id, pose), ox = q.ox !== undefined ? q.ox : (ehDino(id) ? 60 : SP.OX), oy = q.oy !== undefined ? q.oy : SP.CHAO;
    g.save();
    g.translate(Math.round(x), Math.round(y));
    if (f < 0) g.scale(-1, 1);
    if (escala) g.scale(escala, escala);
    g.drawImage(q, -ox, -oy);
    g.restore();
    return q;
  }
  function desenhaCaido(id, x, y, f) {
    g.save(); g.translate(Math.round(x), Math.round(y));
    if (f < 0) g.scale(-1, 1);
    if (ehDino(id)) { g.translate(0, -6); g.rotate(Math.PI * 0.5 * 0.18); g.drawImage(SP.quadro(id, 'ruge'), -60, -SP.CHAO + 6); }
    else { g.translate(-4, -6); g.rotate(-Math.PI / 2); g.drawImage(SP.quadro(id, 'reto'), -SP.OX, -SP.CHAO); }
    g.restore();
  }
  function desenhaArmaNaMao(q, x, y, f, arma, horizontal) {
    if (!arma || !q.mao) return;
    var mx = x + f * (q.mao[0] - SP.OX), my = y - (SP.CHAO - q.mao[1]);
    g.save(); g.translate(Math.round(mx), Math.round(my)); if (f < 0) g.scale(-1, 1);
    if (!horizontal) g.rotate(-1.35);
    if (arma === 'cano') { g.fillStyle = '#1A1020'; g.fillRect(-1, -3, 22, 5); g.fillStyle = '#AEB9CF'; g.fillRect(0, -2, 20, 3); g.fillStyle = '#E6ECF7'; g.fillRect(0, -2, 20, 1); g.fillStyle = '#6F7EA3'; g.fillRect(18, -3, 3, 5); }
    else if (arma === 'osso') { g.fillStyle = '#1A1020'; g.fillRect(-1, -3, 20, 5); g.fillStyle = '#F4EED8'; g.fillRect(0, -2, 18, 3); g.fillRect(15, -4, 4, 3); g.fillRect(15, 0, 4, 3); }
    else if (arma === 'faca') { g.fillStyle = '#1A1020'; g.fillRect(-1, -2, 12, 4); g.fillStyle = '#5A3A22'; g.fillRect(0, -1, 4, 2); g.fillStyle = '#E6ECF7'; g.fillRect(4, -1, 7, 2); }
    g.restore();
  }

  // =========================================================
  //  ENTIDADES
  // =========================================================
  function novoHeroi(h) {
    return { time: 'heroi', h: h, sprite: h.id, x: baseCam() + 50, y: 180, z: 0, vx: 0, vy: 0, vz: 0, f: 1,
      hp: 100, max: 100, st: 'idle', t: 0, passo: 0, combo: 0, comboT: 0, inv: 1.5, arma: null, usos: 0, corre: false };
  }
  function novoInimigo(tipo, lado, atraso) {
    var T = TIPOS[tipo], base = baseCam();
    var e = { time: 'mal', tipo: tipo, T: T, sprite: T.sprite, x: lado > 0 ? base + W + 24 : base - 24, y: rnd(CHAO_MIN + 6, CHAO_MAX - 6), z: 0,
      vx: 0, vy: 0, vz: 0, f: -lado, hp: T.hp, max: T.hp, st: 'entra', t: atraso || 0, cool: rnd(0.6, 1.5), inv: 0, golpes: 0, flash: 0, passo: 0 };
    if (T.chefe) { e.x = base + W - 50; e.y = 184; e.st = 'apresenta'; e.t = 1.8; alvoHud = e; alvoHudT = 999; rugido(); }
    return e;
  }
  function vivos() { return ents.filter(function (e) { return e.st !== 'morto'; }); }

  // ---------------- golpes ----------------
  function golpe(atq, alcance, prof, dano, derruba, opc) {
    opc = opc || {};
    var acertou = false;
    var alvos = atq.time === 'heroi' ? ents : [heroi];
    alvos.forEach(function (a) {
      if (!a || a === atq.agarrado) return;
      if (a.st === 'morto' || a.st === 'caido' || a.st === 'levanta' || a.st === 'voando' || a.inv > 0) return;
      if (a.time === 'mal' && a.st === 'agarrado') return;
      var dx = (a.x - atq.x) * atq.f, dy = Math.abs(a.y - atq.y), dz = Math.abs(a.z - atq.z);
      var ok = opc.todos ? Math.abs(a.x - atq.x) <= alcance : (dx >= -6 && dx <= alcance);
      if (!ok || dy > prof || dz > 26) return;
      acertou = true;
      var dir = opc.todos ? (a.x >= atq.x ? 1 : -1) : atq.f;
      aplicaDano(a, dano, derruba, dir, opc.forca);
    });
    if (atq.time === 'heroi') {
      objetos.forEach(function (o) {
        if (o.quebrado) return;
        var dx = (o.x - atq.x) * atq.f;
        if ((opc.todos ? Math.abs(o.x - atq.x) <= alcance : dx >= -6 && dx <= alcance + 6) && Math.abs(o.y - atq.y) <= prof + 4) { quebraObjeto(o); acertou = true; }
      });
      if (acertou && atq.arma && !ITENS[atq.arma].arremesso) {
        atq.usos--;
        if (atq.usos <= 0) { faisca(atq.x + atq.f * 16, atq.y - 36, '#AEB9CF', 10); textoFlutua(atq.x, atq.y - 70, 'QUEBROU!', COR.apagado); atq.arma = null; }
      }
    }
    if (acertou) parada = Math.max(parada, derruba ? 0.09 : 0.05);
    return acertou;
  }

  function aplicaDano(a, dano, derruba, dir, forca) {
    dano = Math.round(dano);
    a.hp -= dano;
    tremor = Math.max(tremor, derruba ? 0.2 : 0.08);
    faisca(a.x - dir * 4, a.y - 40 - a.z, derruba ? COR.amarelo : COR.branco, derruba ? 14 : 8);
    estrela(a.x - dir * 6, a.y - 42 - a.z, derruba);
    somGolpe(derruba);
    if (a.time === 'mal') {
      pontos += 10; alvoHud = a; alvoHudT = a.T.chefe ? 999 : 3;
      a.golpes++;
      if (heroi && a === heroi.agarrado) return;
      if (a.T.pesado && !derruba && a.hp > 0 && a.golpes % 4 !== 0) { a.flash = 0.12; return; }
    } else {
      if (a.agarrado) soltaAgarrado(true);
      a.combo = 0; a.corre = false;
    }
    if (a.hp <= 0 || derruba) {
      a.st = 'cai'; a.vz = 110; a.z = Math.max(a.z, 1); a.vx = dir * (forca || (a.T && a.T.chefe ? 50 : 90)); a.t = 0;
    } else { a.st = 'dor'; a.t = 0.3; a.vx = dir * 40; }
  }

  function morre(e) {
    e.st = 'morto'; e.t = 1.0;
    pontos += e.T.pontos; textoFlutua(e.x, e.y - 66, '+' + e.T.pontos, COR.amarelo);
    if (e.T.chefe) {
      vivos().forEach(function (o) { if (o !== e) { o.hp = 0; o.st = 'cai'; o.vz = 90; o.z = 1; o.vx = (o.x > e.x ? 1 : -1) * 70; } });
      SOM.melodia([392, 523, 659, 784, 1046], 110);
    }
  }

  function quebraObjeto(o) {
    o.quebrado = true;
    faisca(o.x, o.y - 14, o.tipo === 'caixa' ? '#C8964A' : '#A8682E', 16);
    for (var i = 0; i < 6; i++) efeitos.push({ x: o.x, y: o.y - 10, vx: rnd(-60, 60), vy: rnd(-90, -30), t: rnd(.4, .7), cor: o.tipo === 'caixa' ? '#B8823A' : '#7A4A1E', tam: 3 });
    SOM.beep(150, 0.12, 'square', 0.28, -60);
    itens.push({ tipo: o.dentro, x: o.x, y: o.y, z: 14, vz: 60, t: 0 });
    pontos += 20;
  }

  // ---------------- efeitos ----------------
  function faisca(x, y, cor, n) { for (var i = 0; i < n; i++) efeitos.push({ x: x, y: y, vx: rnd(-80, 80), vy: rnd(-100, 20), t: rnd(.2, .45), cor: cor, tam: 2 }); }
  function estrela(x, y, grande) { efeitos.push({ estrela: true, x: x, y: y, t: .14, r: grande ? 10 : 6 }); }
  function poeira(x, y) { for (var i = 0; i < 4; i++) efeitos.push({ x: x + rnd(-6, 6), y: y - 2, vx: rnd(-20, 20), vy: rnd(-20, -5), t: rnd(.25, .4), cor: '#C8A070', tam: 2, poeira: true }); }
  function onda(x, y, raio) { efeitos.push({ onda: true, x: x, y: y, r: 4, max: raio, t: .4 }); }
  function textoFlutua(x, y, txt, cor) { textos.push({ x: x, y: y, txt: txt, cor: cor, t: 1.1 }); }
  function somGolpe(forte) { if (forte) { SOM.beep(140, 0.12, 'square', 0.34, -70); SOM.beep(70, 0.16, 'sawtooth', 0.22, -30); } else SOM.beep(230, 0.06, 'square', 0.26, -100); }
  function somVento() { SOM.beep(560, 0.05, 'triangle', 0.1, -260); }
  function rugido() { SOM.beep(110, 0.45, 'sawtooth', 0.28, 60); setTimeout(function () { SOM.beep(78, 0.35, 'sawtooth', 0.22, -30); }, 180); }

  // =========================================================
  //  HERÓI
  // =========================================================
  var LIVRE = ['idle', 'anda', 'corre'];
  function livre(p) { return LIVRE.indexOf(p.st) >= 0 && p.z <= 0; }

  function limitaHeroi() {
    var p = heroi, base = baseCam();
    var maxX = travaCam !== null ? base + W - 10 : Math.min(fase.comprimento + W - 14, base + W - 10);
    p.x = clamp(p.x, base + 10, maxX); p.y = clamp(p.y, CHAO_MIN, CHAO_MAX);
  }

  function atualizaHeroi(dt) {
    var p = heroi, h = p.h;
    if (p.inv > 0) p.inv -= dt;
    p.t -= dt;
    if (p.comboT > 0) { p.comboT -= dt; if (p.comboT <= 0) p.combo = 0; }

    switch (p.st) {
      case 'cai': fisicaQueda(p, dt); return;
      case 'caido': if (p.t <= 0) { if (p.hp <= 0) { perdeVida(); return; } p.st = 'levanta'; p.t = 0.35; } return;
      case 'levanta': if (p.t <= 0) { p.st = 'idle'; p.inv = 1.0; } return;
      case 'dor': p.x += p.vx * dt; p.vx *= 0.85; limitaHeroi(); if (p.t <= 0) p.st = 'idle'; return;
      case 'agacha': if (p.t <= 0) { p.st = 'pulo'; p.vz = 210; p.z = 0.1; SOM.beep(330, 0.08, 'triangle', 0.18, 300); } return;
      case 'agarra': atualizaAgarrao(p, dt); return;
      case 'arremessa': if (p.t <= 0) p.st = 'idle'; return;
      case 'vitoria': return;
    }
    if (p.st === 'pulo' || p.st === 'voadora') {
      p.vz -= 560 * dt; p.z += p.vz * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.st === 'voadora' && !p.acertou && golpe(p, h.alc + 4, 12, 14 * h.dano + (p.arma ? 4 : 0), true)) p.acertou = true;
      limitaHeroi();
      if (p.z <= 0) { p.z = 0; p.vz = 0; p.st = 'idle'; poeira(p.x, p.y); }
      return;
    }
    if (p.st === 'ataque' || p.st === 'corrida_golpe' || p.st === 'especial' || p.st === 'pega' || p.st === 'joga') {
      if (p.st === 'ataque' && !p.acertou && p.t <= p.ativo) {
        p.acertou = true;
        var ult = p.ehFinal, alc = h.alc + (p.arma ? 8 : 0);
        golpe(p, alc, 10, (ult ? 14 : 7) * h.dano + (p.arma ? 6 : 0), ult);
      }
      if (p.st === 'corrida_golpe') {
        p.x += p.f * 130 * dt * Math.max(0, p.t / 0.32); limitaHeroi();
        if (!p.acertou && golpe(p, h.alc, 11, 14 * h.dano, true)) p.acertou = true;
        if (Math.random() < .4) poeira(p.x - p.f * 8, p.y);
      }
      if (p.st === 'especial') especialFrame(p, dt);
      if (p.t <= 0) p.st = 'idle';
      return;
    }
    // andar / correr
    var mx = (IN.down.right ? 1 : 0) - (IN.down.left ? 1 : 0);
    var my = (IN.down.down ? 1 : 0) - (IN.down.up ? 1 : 0);
    if (p.corre && mx !== p.f) p.corre = false;
    var vel = h.vel * (p.corre ? 2.0 : 1);
    if (mx) p.f = mx;
    p.x += mx * vel * dt; p.y += my * vel * (p.corre ? 0.35 : 0.6) * dt;
    limitaHeroi();
    p.st = p.corre ? 'corre' : (mx || my ? 'anda' : 'idle');
    if (mx || my) p.passo += dt * (p.corre ? 12 : 8);
    if (p.corre && Math.random() < 0.15) poeira(p.x - p.f * 6, p.y);
    // agarrão: encostou andando num inimigo
    if (p.st === 'anda' && mx && !p.arma) {
      for (var i = 0; i < ents.length; i++) {
        var e = ents[i];
        if (!e.T.agarravel || ['anda', 'entra'].indexOf(e.st) < 0 || e.z > 0) continue;
        if (Math.abs(e.y - p.y) < 6 && (e.x - p.x) * p.f > 0 && Math.abs(e.x - p.x) < 18) { agarra(p, e); break; }
      }
    }
  }

  function agarra(p, e) {
    p.st = 'agarra'; p.t = 1.8; p.agarrado = e; p.joelhadas = 0; p.joelhaT = 0; p.corre = false;
    e.st = 'agarrado'; e.f = -p.f; e.x = p.x + p.f * 18; e.y = p.y + 0.5;
    SOM.beep(300, 0.06, 'square', 0.18);
  }
  function soltaAgarrado(empurra) {
    var p = heroi, e = p.agarrado; if (!e) return;
    p.agarrado = null;
    if (e.st === 'agarrado') { e.st = 'anda'; e.cool = 0.6; if (empurra) e.x += p.f * 10; }
  }
  function atualizaAgarrao(p, dt) {
    var e = p.agarrado;
    if (!e || e.st !== 'agarrado') { p.agarrado = null; p.st = 'idle'; return; }
    e.x = p.x + p.f * 18; e.y = p.y + 0.5;
    if (p.joelhaT > 0) p.joelhaT -= dt;
    if (p.t <= 0) { soltaAgarrado(true); p.st = 'idle'; textoFlutua(p.x, p.y - 70, 'ESCAPOU', COR.apagado); }
  }
  function joelhada(p) {
    var e = p.agarrado;
    p.joelhaT = 0.2; p.joelhadas++;
    aplicaDano(e, 8 * p.h.dano, false, p.f);
    parada = 0.06;
    if (e.hp <= 0 || p.joelhadas >= 3) arremessa(p, false);
  }
  function arremessa(p, paraTras) {
    var e = p.agarrado; if (!e) return;
    p.agarrado = null;
    if (paraTras) p.f = -p.f;
    p.st = 'arremessa'; p.t = 0.35;
    e.st = 'voando'; e.x = p.x + p.f * 10; e.z = 20; e.vz = 120; e.vx = p.f * 170; e.f = -p.f; e.t = 0; e.hp -= Math.round(14 * p.h.dano);
    SOM.beep(200, 0.15, 'sawtooth', 0.25, -120);
    pontos += 50;
  }

  function apertouHeroi(b) {
    var p = heroi; if (!p) return;
    var h = p.h;
    if (['cai', 'caido', 'levanta', 'dor', 'vitoria', 'arremessa'].indexOf(p.st) >= 0) return;
    if (p.st === 'agarra') {
      var tras = (p.f > 0 && IN.down.left) || (p.f < 0 && IN.down.right);
      if (b === 'a') { if (tras) arremessa(p, true); else if (!(p.joelhaT > 0)) joelhada(p); }
      if (b === 'b') arremessa(p, tras);
      return;
    }
    // especial: A + B juntos
    if ((b === 'a' && (IN.down.b || p.st === 'agacha')) || (b === 'b' && IN.down.a && livre(p))) { comecaEspecial(p); return; }
    if (b === 'b' && livre(p)) {
      var mx = (IN.down.right ? 1 : 0) - (IN.down.left ? 1 : 0), my = (IN.down.down ? 1 : 0) - (IN.down.up ? 1 : 0);
      p.st = 'agacha'; p.t = 0.06; p.vx = mx * h.vel * (p.corre ? 1.9 : 1.1); p.vy = my * h.vel * .45; p.acertou = false; p.corre = false;
      return;
    }
    if (b === 'a' && p.st === 'pulo') { p.st = 'voadora'; p.acertou = false; somVento(); return; }
    if (b === 'x' && p.arma && livre(p)) { jogaArma(p); return; }
    if (b === 'a' && (livre(p) || (p.st === 'ataque' && p.t < 0.1))) {
      for (var i = 0; i < itens.length; i++) {
        var it = itens[i];
        if (it.z <= 0 && Math.abs(it.x - p.x) < 14 && Math.abs(it.y - p.y) < 8) { pegaItem(it, i); p.st = 'pega'; p.t = 0.18; return; }
      }
      if (p.corre) { p.corre = false; p.st = 'corrida_golpe'; p.t = 0.32; p.acertou = false; somVento(); return; }
      // golpe para trás: sem direção apertada, ninguém na frente e inimigo atrás
      if (!IN.down.left && !IN.down.right) {
        var frente = ents.some(function (e) { return e.st !== 'morto' && (e.x - p.x) * p.f > 0 && Math.abs(e.x - p.x) < 40 && Math.abs(e.y - p.y) < 12; });
        var atras = ents.some(function (e) { return e.st !== 'morto' && (e.x - p.x) * p.f < 0 && Math.abs(e.x - p.x) < 36 && Math.abs(e.y - p.y) < 12; });
        if (!frente && atras) { p.f = -p.f; p.combo = 0; }
      }
      var n = h.combo.length;
      p.ehFinal = p.combo >= n - 1;
      p.pose = h.combo[Math.min(p.combo, n - 1)];
      p.st = 'ataque'; p.t = p.ehFinal ? 0.34 : 0.2; p.ativo = p.ehFinal ? 0.22 : 0.12; p.acertou = false;
      p.combo = p.ehFinal ? 0 : p.combo + 1; p.comboT = 0.5;
      somVento();
    }
  }

  function comecaEspecial(p) {
    var h = p.h;
    if (p.hp <= 8) { textoFlutua(p.x, p.y - 70, 'SEM ENERGIA', COR.vermelho); return; }
    p.hp -= 7; p.st = 'especial'; p.t = h.especial === 'giro' ? 0.55 : 0.45; p.inv = Math.max(p.inv, p.t + 0.15); p.espT = 0; p.acertou = false; p.z = 0; p.vz = 0; p.corre = false;
    if (h.especial === 'terremoto') SOM.beep(80, 0.4, 'sawtooth', 0.35, -40); else SOM.beep(620, 0.25, 'triangle', 0.22, -400);
  }
  function especialFrame(p, dt) {
    var h = p.h, antes = p.espT; p.espT += dt;
    if (h.especial === 'terremoto') {
      if (!p.acertou && p.espT > 0.18) { p.acertou = true; tremor = 0.4; onda(p.x, p.y, 56); poeira(p.x - 10, p.y); poeira(p.x + 10, p.y); golpe(p, 52, 18, 16 * h.dano, true, { todos: true }); }
    } else if (h.especial === 'giro') {
      if (Math.floor(p.espT * 10) !== Math.floor(antes * 10)) p.f = -p.f;
      if (Math.floor(p.espT * 7) !== Math.floor(antes * 7)) golpe(p, 32, 14, 7, p.espT > 0.4, { todos: true });
    } else if (!p.acertou && p.espT > 0.12) { p.acertou = true; onda(p.x, p.y, 40); golpe(p, 44, 16, 17 * h.dano, true, { todos: true }); }
  }

  function pegaItem(it, i) {
    var I = ITENS[it.tipo];
    itens.splice(i, 1); pontos += I.pontos;
    if (I.cura) { heroi.hp = Math.min(heroi.max, heroi.hp + I.cura); textoFlutua(heroi.x, heroi.y - 70, '+' + I.cura + ' VIDA', COR.verde); SOM.melodia([523, 659, 784], 70); }
    else { heroi.arma = I.arma; heroi.usos = I.usos; textoFlutua(heroi.x, heroi.y - 70, I.arma.toUpperCase() + '!', COR.amarelo); SOM.melodia([440, 660], 70); }
  }
  function jogaArma(p) {
    tiros.push({ arma: p.arma, x: p.x + p.f * 14, y: p.y, z: 34, vx: p.f * 230, f: p.f, t: 0, giro: 0 });
    p.arma = null; p.st = 'joga'; p.t = 0.2; somVento();
  }

  function perdeVida() {
    vidas--;
    if (vidas < 0) { fimDeJogo(); return; }
    var p = heroi; p.hp = p.max; p.st = 'pulo'; p.z = 90; p.vz = 0; p.inv = 2.6; p.arma = null; p.corre = false;
    p.x = baseCam() + 60; p.vx = 0; p.vy = 0;
    vivos().forEach(function (e) { if (!e.T.chefe && e.st !== 'agarrado') { e.st = 'cai'; e.vz = 80; e.z = 1; e.vx = (e.x > p.x ? 1 : -1) * 70; } });
    textoFlutua(p.x, 70, 'VAMOS LA!', COR.amarelo);
  }

  // =========================================================
  //  INIMIGOS
  // =========================================================
  function atualizaInimigo(e, dt) {
    var p = heroi, T = e.T;
    e.t -= dt; if (e.inv > 0) e.inv -= dt; if (e.flash > 0) e.flash -= dt;
    switch (e.st) {
      case 'morto': case 'agarrado': return;
      case 'voando':
        e.vz -= 420 * dt; e.z += e.vz * dt; e.x += e.vx * dt;
        ents.forEach(function (o) {
          if (o === e || ['morto', 'cai', 'caido', 'voando', 'levanta'].indexOf(o.st) >= 0) return;
          if (Math.abs(o.x - e.x) < 18 && Math.abs(o.y - e.y) < 12) aplicaDano(o, 14, true, e.vx > 0 ? 1 : -1);
        });
        if (e.z <= 0) { e.st = 'cai'; e.vz = 50; e.z = 1; tremor = 0.2; poeira(e.x, e.y); SOM.beep(80, 0.1, 'square', 0.3, -20); }
        return;
      case 'cai': fisicaQueda(e, dt); return;
      case 'caido': if (e.t <= 0) { if (e.hp <= 0) { morre(e); return; } e.st = 'levanta'; e.t = 0.45; } return;
      case 'levanta': if (e.t <= 0) { e.st = 'anda'; e.inv = 0.5; e.cool = rnd(0.3, 0.9); } return;
      case 'dor': e.x += e.vx * dt; e.vx *= 0.85; if (e.t <= 0) { e.st = 'anda'; e.cool = Math.max(e.cool, 0.35); } return;
      case 'apresenta': if (e.t <= 0) e.st = 'anda'; return;
      case 'entra': if (e.t > 0) return; e.st = 'anda'; break;
      case 'esquiva': e.x += e.vx * dt; e.vx *= 0.9; if (e.t <= 0) e.st = 'anda'; return;
    }
    var dx = p.x - e.x, dy = p.y - e.y;
    if (e.st === 'prepara') {
      if (e.t <= 0) {
        if (e.ataque === 'bote') { e.st = 'investida'; e.t = 0.5; e.vx = e.f * 160; e.acertou = false; SOM.beep(220, 0.2, 'sawtooth', 0.22, 120); }
        else if (e.ataque === 'carga') { e.st = 'investida'; e.t = 0.85; e.vx = e.f * 150; e.acertou = false; rugido(); }
        else if (e.ataque === 'voadora') { e.st = 'investida'; e.t = 0.4; e.vx = e.f * 150; e.acertou = false; e.vz = 120; e.z = 1; somVento(); }
        else { e.st = 'ataca'; e.t = e.ataque === 'chicote' ? 0.4 : 0.24; e.acertou = false; if (e.ataque === 'chicote') SOM.beep(900, 0.08, 'square', 0.2, -700); }
      }
      return;
    }
    if (e.st === 'ataca') {
      if (!e.acertou && e.t < (e.ataque === 'chicote' ? 0.28 : 0.16)) {
        e.acertou = true;
        if (e.ataque === 'chicote') golpe(e, 62, 10, T.dano, true);
        else golpe(e, T.alc, 10, T.dano, e.tipo === 'brutao');
      }
      if (e.t <= 0) { e.st = 'anda'; e.cool = T.chefe ? rnd(0.6, 1.1) : rnd(0.9, 1.7); }
      return;
    }
    if (e.st === 'investida') {
      e.x += e.vx * dt;
      if (e.z > 0 || e.vz > 0) { e.vz -= 500 * dt; e.z = Math.max(0, e.z + e.vz * dt); }
      if (!e.acertou && golpe(e, 18, 11, e.ataque === 'carga' ? 18 : T.dano, true)) e.acertou = true;
      if (Math.random() < .3) poeira(e.x - e.f * 8, e.y);
      var base = baseCam();
      if (e.t <= 0 || e.x < base - 30 || e.x > base + W + 30) { e.st = 'anda'; e.vx = 0; e.z = 0; e.cool = rnd(0.9, 1.6); e.x = clamp(e.x, base - 10, base + W + 10); }
      return;
    }
    // ----- posicionamento -----
    e.cool -= dt;
    var atacantes = ents.filter(function (o) { return o !== e && (o.st === 'prepara' || o.st === 'ataca' || o.st === 'investida'); }).length;
    var lado = e.x < p.x ? -1 : 1;
    var dist = T.dino ? 70 : T.chefe ? 46 : T.alc - 4;
    var esperando = atacantes >= 2 && !T.chefe;
    var dUsada = esperando ? 60 : dist;
    var viewL = baseCam() + 16, viewR = viewL + W - 32;
    var alvoX = p.x + lado * dUsada;
    if (alvoX < viewL || alvoX > viewR) { var outro = p.x - lado * dUsada; if (outro >= viewL && outro <= viewR) { alvoX = outro; lado = -lado; } else alvoX = clamp(alvoX, viewL, viewR); }
    var alvoY = esperando ? p.y + (e.y < p.y ? -24 : 24) : p.y;
    var ex = alvoX - e.x, ey = alvoY - e.y;
    if (Math.abs(ex) > 2) e.x += Math.sign(ex) * Math.min(Math.abs(ex), T.vel * dt);
    if (Math.abs(ey) > 1) e.y += Math.sign(ey) * Math.min(Math.abs(ey), T.vel * 0.6 * dt);
    e.y = clamp(e.y, CHAO_MIN, CHAO_MAX);
    e.f = dx >= 0 ? 1 : -1;
    e.anda = Math.abs(ex) > 2 || Math.abs(ey) > 1;
    if (e.anda) e.passo += dt * 8;
    if (T.agil && p.st === 'ataque' && Math.abs(dx) < 34 && Math.abs(dy) < 10 && Math.random() < 0.04) { e.st = 'esquiva'; e.t = 0.3; e.vx = -e.f * 120; return; }
    var alinhado = Math.abs(dy) < 6 && Math.abs(Math.abs(dx) - dist) < 10 && e.x >= viewL - 8 && e.x <= viewR + 8;
    if (alinhado && e.cool <= 0 && atacantes < 2 && ['caido', 'cai', 'levanta'].indexOf(p.st) < 0) {
      e.st = 'prepara';
      if (T.dino) { e.ataque = 'bote'; e.t = 0.5; SOM.beep(200, 0.15, 'sawtooth', 0.15, 80); }
      else if (T.chicote) { e.ataque = Math.random() < .55 ? 'chicote' : 'carga'; e.t = e.ataque === 'carga' ? 0.7 : 0.45; }
      else if (e.tipo === 'punk' && Math.random() < .3) { e.ataque = 'voadora'; e.t = 0.35; }
      else { e.ataque = 'soco'; e.t = e.tipo === 'brutao' ? 0.55 : e.tipo === 'motoqueiro' ? 0.45 : 0.38; }
    }
    // chefe chega perto: soco
    if (T.chefe && e.st === 'anda' && e.cool <= 0 && Math.abs(dx) < 26 && Math.abs(dy) < 8) { e.st = 'prepara'; e.ataque = 'soco'; e.t = 0.35; }
    if (T.chefe && e.hp < e.max * 0.5) {
      reforcoT -= dt;
      if (reforcoT <= 0 && vivos().length < 3) { reforcoT = 8; var rf = fase.reforco || ['capanga', 'punk']; ents.push(novoInimigo(rf[Math.floor(Math.random() * rf.length)], Math.random() < .5 ? -1 : 1)); }
    }
  }

  function fisicaQueda(a, dt) {
    a.vz -= 420 * dt; a.z += a.vz * dt; a.x += a.vx * dt; a.vx *= 0.97;
    if (a.time === 'heroi') limitaHeroi();
    if (a.z <= 0) {
      a.z = 0;
      if (Math.abs(a.vz) > 70) { a.vz = -a.vz * 0.3; poeira(a.x, a.y); SOM.beep(90, 0.06, 'square', 0.2, -20); }
      else { a.vz = 0; a.vx = 0; a.st = 'caido'; a.t = a.time === 'heroi' ? 0.7 : (a.hp <= 0 ? 0.6 : 0.9); }
    }
  }

  function atualizaTiros(dt) {
    tiros.forEach(function (t) {
      t.t += dt; t.x += t.vx * dt; t.giro += dt * 20;
      ents.forEach(function (e) {
        if (t.feito || ['morto', 'caido', 'cai', 'levanta'].indexOf(e.st) >= 0 || e.inv > 0) return;
        if (Math.abs(e.x - t.x) < 14 && Math.abs(e.y - t.y) < 10) { t.feito = true; aplicaDano(e, t.arma === 'faca' ? 20 : 16, true, t.f); parada = .06; }
      });
      objetos.forEach(function (o) { if (!t.feito && !o.quebrado && Math.abs(o.x - t.x) < 12 && Math.abs(o.y - t.y) < 10) { t.feito = true; quebraObjeto(o); } });
    });
    var base = baseCam();
    tiros = tiros.filter(function (t) { return !t.feito && t.x > base - 20 && t.x < base + W + 20; });
  }

  // =========================================================
  //  FLUXO
  // =========================================================
  function novoJogo() { vidas = 3; pontos = 0; novoRecorde = false; heroi = null; comecaFase(0); }
  function comecaFase(n) {
    faseN = n; fase = FASES[n]; cam = 0; travaCam = null; ondaN = 0; reforcoT = 0;
    ents = []; itens = []; tiros = []; efeitos = []; textos = [];
    objetos = fase.itens.map(function (o) { return { x: o.x, y: o.y, tipo: o.tipo, dentro: o.dentro, quebrado: false }; });
    heroi = novoHeroi(HEROIS[escolha]); alvoHud = null;
    estado = 'cartaz'; tEstado = 0;
    SOM.melodia([262, 330, 392, 523], 120);
  }
  function atualizaFase(dt) {
    var o = fase.ondas[ondaN];
    if (travaCam === null && o && heroi.x >= o.x + 110) {
      travaCam = clamp(o.x, 0, fase.comprimento); cam = travaCam;
      o.inimigos.forEach(function (tipo, i) { ents.push(novoInimigo(tipo, TIPOS[tipo].chefe ? 1 : (i % 2 ? -1 : 1), i * 0.6)); });
    }
    if (travaCam !== null && vivos().length === 0) {
      var eraChefe = o && o.chefe;
      travaCam = null; ondaN++;
      if (eraChefe) { estado = 'vitoria'; tEstado = 0; heroi.st = 'vitoria'; pontos += 2000 + heroi.hp * 10; return; }
      goT = 3; SOM.melodia([523, 659], 90);
    }
    if (travaCam === null) { var alvo = clamp(heroi.x - 100, 0, fase.comprimento); if (alvo > cam) cam += Math.min(alvo - cam, 140 * dt); }
    ents = ents.filter(function (e) { return !(e.st === 'morto' && e.t < -0.2); });
  }
  function salvaRecorde() { if (pontos > recorde) { recorde = pontos; novoRecorde = true; try { localStorage.setItem(CHAVE, String(recorde)); } catch (e) {} } }
  function fimDeJogo() { estado = 'fim'; tEstado = 0; salvaRecorde(); SOM.melodia([392, 330, 262, 196], 180); }

  // ---------------- entrada ----------------
  IN.on('press', function (b) {
    if (estado === 'carregando') return;
    if (estado === 'titulo') { if ((b === 'start' || b === 'a') && tEstado > 0.5) { estado = 'escolha'; tEstado = 0; SOM.beep(660, 0.08, 'square', 0.2); } return; }
    if (estado === 'escolha') {
      if (b === 'left') { escolha = (escolha + 2) % 3; SOM.beep(440, 0.05, 'square', 0.15); }
      if (b === 'right') { escolha = (escolha + 1) % 3; SOM.beep(440, 0.05, 'square', 0.15); }
      if ((b === 'a' || b === 'start') && tEstado > 0.3) novoJogo();
      return;
    }
    if (estado === 'cartaz') { if ((b === 'a' || b === 'start') && tEstado > 0.6) estado = 'jogo'; return; }
    if (estado === 'vitoria') { if ((b === 'a' || b === 'start') && tEstado > 2) { if (faseN + 1 < FASES.length) comecaFase(faseN + 1); else { estado = 'continua'; tEstado = 0; salvaRecorde(); SOM.melodia([523, 659, 784, 1046, 784, 1046], 140); } } return; }
    if (estado === 'continua' || estado === 'fim') { if ((b === 'a' || b === 'start') && tEstado > 1.2) { estado = 'titulo'; tEstado = 0; } return; }
    if (b === 'start') { if (estado === 'jogo') estado = 'pausa'; else if (estado === 'pausa') estado = 'jogo'; return; }
    if (estado !== 'jogo') return;
    if ((b === 'left' || b === 'right') && heroi && livre(heroi)) {         // dois toques = corre
      var d = b === 'right' ? 1 : -1;
      if (relogio - ultToque[b] < 0.28 && heroi.f === d) heroi.corre = true;
      ultToque[b] = relogio;
    }
    apertouHeroi(b);
  });
  IN.onPause(function () { if (estado === 'jogo') estado = 'pausa'; });

  // =========================================================
  //  DESENHO
  // =========================================================
  function poseHeroi(p) {
    var f4 = Math.floor(p.passo) % 4;
    switch (p.st) {
      case 'anda': return ['anda1', 'anda2', 'anda3', 'anda4'][f4];
      case 'corre': return (Math.floor(p.passo) % 2) ? 'corre1' : 'corre2';
      case 'ataque': return p.pose;
      case 'corrida_golpe': return p.h.id === 'lia' ? 'voadora' : (p.h.id === 'rex' ? 'soco' : 'golpe');
      case 'pulo': case 'agacha': return 'pulo';
      case 'voadora': return 'voadora';
      case 'agarra': return p.joelhaT > 0 ? 'joelhada' : 'agarra';
      case 'arremessa': return 'arremessa';
      case 'especial':
        if (p.h.especial === 'terremoto') return p.espT < 0.18 ? 'golpe' : 'final';
        if (p.h.especial === 'giro') return Math.floor(p.espT * 10) % 2 ? 'chute' : 'especial';
        return p.espT < 0.12 ? 'prepara' : 'especial';
      case 'dor': return 'dor';
      case 'levanta': case 'pega': return 'prepara';
      case 'joga': return 'soco';
      case 'vitoria': return 'vitoria';
      default: return (Math.floor(relogio * 2.5) % 2) ? 'base2' : 'base';
    }
  }
  function poseInimigo(e) {
    var dino = e.T.dino, f4 = Math.floor(e.passo) % 4;
    switch (e.st) {
      case 'prepara': return dino ? 'prepara' : (e.tipo === 'brutao' || e.tipo === 'motoqueiro' || e.ataque === 'chicote' ? 'golpe' : 'prepara');
      case 'ataca': return dino ? 'ataca' : (e.ataque === 'chicote' ? 'soco' : (e.tipo === 'brutao' || e.tipo === 'motoqueiro' ? 'golpe' : 'soco'));
      case 'investida': return dino ? 'ataca' : (e.ataque === 'voadora' ? 'voadora' : 'agarra');
      case 'dor': case 'agarrado': case 'voando': case 'esquiva': return dino ? 'ruge' : 'dor';
      case 'apresenta': return dino ? 'ruge' : 'vitoria';
      case 'levanta': return 'prepara';
      default:
        if (e.anda) return dino ? (f4 % 2 ? 'anda' : 'anda2') : ['anda1', 'anda2', 'anda3', 'anda4'][f4];
        return dino ? 'base' : ((Math.floor(relogio * 2.5 + e.x * 0.01) % 2) ? 'base2' : 'base');
    }
  }

  function desenhaEnt(e) {
    var sx = e.x - cam, sy = e.y;
    if (sx < -70 || sx > W + 70) return;
    if (e.st === 'morto' && Math.floor(relogio * 16) % 2) return;
    sombra(sx, sy, Math.max(4, (e.T.dino ? 18 : e.T.pesado ? 14 : 10) - e.z / 10));
    if (e.inv > 0 && e.st !== 'caido' && Math.floor(relogio * 20) % 2) return;
    var tremido = (parada > 0 && (e.st === 'dor' || e.st === 'agarrado')) ? Math.round(rnd(-1, 1)) : 0;
    if (e.st === 'caido' || e.st === 'morto' || (e.st === 'cai' && e.z < 8 && e.vz <= 0)) desenhaCaido(e.sprite, sx, sy - e.z, e.f);
    else desenhaFrame(e.sprite, poseInimigo(e), sx + tremido, sy - e.z, e.f);
    if (e.flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5; desenhaFrame(e.sprite, poseInimigo(e), sx, sy - e.z, e.f); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  }

  function desenhaHeroi() {
    var p = heroi, sx = p.x - cam;
    sombra(sx, p.y, Math.max(4, 11 - p.z / 10));
    if (p.inv > 0 && p.st !== 'especial' && p.st !== 'vitoria' && Math.floor(relogio * 20) % 2) return;
    if (p.st === 'caido' || (p.st === 'cai' && p.z < 8 && p.vz <= 0)) { desenhaCaido(p.sprite, sx, p.y - p.z, p.f); return; }
    var pose = poseHeroi(p);
    var q = desenhaFrame(p.sprite, pose, sx, p.y - p.z, p.f);
    if (p.arma) desenhaArmaNaMao(q, sx, p.y - p.z, p.f, p.arma, /soco|final|agarra|especial/.test(pose));
    if (p.st === 'especial' && p.h.especial === 'giro') { g.strokeStyle = 'rgba(57,255,136,.75)'; g.lineWidth = 2; g.beginPath(); g.ellipse(sx, p.y - 30, 30, 9, 0, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1; }
    if (p.st === 'especial' && p.h.especial === 'chave') { g.strokeStyle = 'rgba(201,210,224,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(sx, p.y - 36, 26 + p.espT * 20, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1; }
  }

  function desenhaObjeto(o) {
    var sx = Math.round(o.x - cam), sy = Math.round(o.y);
    if (sx < -30 || sx > W + 30) return;
    sombra(sx, sy, 11);
    if (o.tipo === 'caixa') {
      g.fillStyle = '#1A1020'; g.fillRect(sx - 12, sy - 21, 24, 21);
      g.fillStyle = '#B8823A'; g.fillRect(sx - 11, sy - 20, 22, 19);
      g.fillStyle = '#D9A55A'; g.fillRect(sx - 11, sy - 20, 22, 2);
      g.fillStyle = '#7A4E22'; g.fillRect(sx - 11, sy - 11, 22, 2); g.fillRect(sx - 1, sy - 20, 2, 19);
      g.fillStyle = '#8A5C2A'; for (var i = 0; i < 4; i++) g.fillRect(sx - 11 + i * 6, sy - 18, 1, 6);
    } else {
      g.fillStyle = '#1A1020'; g.fillRect(sx - 10, sy - 25, 20, 25);
      g.fillStyle = '#A8682E'; g.fillRect(sx - 9, sy - 24, 18, 23);
      g.fillStyle = '#C8823A'; g.fillRect(sx - 5, sy - 24, 5, 23);
      g.fillStyle = '#5A3418'; g.fillRect(sx - 9, sy - 20, 18, 2); g.fillRect(sx - 9, sy - 7, 18, 2);
      g.fillStyle = '#7A4A1E'; g.fillRect(sx + 4, sy - 24, 4, 23);
    }
  }

  function desenhaItem(it) {
    var sx = Math.round(it.x - cam), sy = Math.round(it.y - it.z);
    sombra(sx, it.y, 6);
    if (it.t > 9 && Math.floor(relogio * 8) % 2) return;
    if (it.z <= 0) sy += Math.round(Math.sin(relogio * 5));
    g.fillStyle = '#1A1020';
    if (it.tipo === 'carne') {
      g.fillRect(sx - 8, sy - 11, 16, 11); g.fillStyle = '#C8323C'; g.fillRect(sx - 7, sy - 10, 11, 9); g.fillStyle = '#E8604A'; g.fillRect(sx - 6, sy - 9, 5, 3);
      g.fillStyle = '#F4EED8'; g.fillRect(sx + 3, sy - 7, 4, 3); g.fillRect(sx + 6, sy - 8, 2, 5);
    } else if (it.tipo === 'fruta') {
      g.fillRect(sx - 6, sy - 11, 12, 11); g.fillStyle = '#FF8A1A'; g.fillRect(sx - 5, sy - 10, 10, 9); g.fillStyle = '#FFC27A'; g.fillRect(sx - 4, sy - 9, 3, 3); g.fillStyle = '#39FF88'; g.fillRect(sx, sy - 13, 3, 3);
    } else {
      g.save(); g.translate(sx, sy - 3); g.fillStyle = '#1A1020';
      if (it.tipo === 'cano') { g.fillRect(-12, -3, 24, 5); g.fillStyle = '#AEB9CF'; g.fillRect(-11, -2, 22, 3); g.fillStyle = '#E6ECF7'; g.fillRect(-11, -2, 22, 1); }
      else if (it.tipo === 'osso') { g.fillRect(-11, -3, 22, 5); g.fillStyle = '#F4EED8'; g.fillRect(-10, -2, 20, 3); g.fillRect(-11, -4, 4, 3); g.fillRect(-11, 0, 4, 3); g.fillRect(7, -4, 4, 3); g.fillRect(7, 0, 4, 3); }
      else if (it.tipo === 'faca') { g.fillRect(-7, -2, 15, 4); g.fillStyle = '#5A3A22'; g.fillRect(-6, -1, 5, 2); g.fillStyle = '#E6ECF7'; g.fillRect(-1, -1, 8, 2); }
      g.restore();
    }
  }

  function desenhaTiro(t) {
    var sx = Math.round(t.x - cam), sy = Math.round(t.y - t.z);
    sombra(sx, t.y, 4);
    g.save(); g.translate(sx, sy); g.rotate(t.arma === 'faca' ? 0 : t.giro);
    if (t.f < 0) g.scale(-1, 1);
    g.fillStyle = '#1A1020'; g.fillRect(-9, -2, 18, 4); g.fillStyle = t.arma === 'osso' ? '#F4EED8' : t.arma === 'faca' ? '#E6ECF7' : '#AEB9CF'; g.fillRect(-8, -1, 16, 2);
    g.restore();
  }

  function desenhaEfeitos(dt) {
    efeitos.forEach(function (e) {
      e.t -= dt;
      if (e.onda) {
        e.r += (e.max - e.r) * 10 * dt;
        g.strokeStyle = 'rgba(255,210,63,' + clamp(e.t * 3, 0, 1) + ')'; g.lineWidth = 3;
        g.beginPath(); g.ellipse(e.x - cam, e.y, e.r, e.r * 0.28, 0, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1; return;
      }
      if (e.estrela) {
        var x = Math.round(e.x - cam), y = Math.round(e.y), r = e.r;
        g.fillStyle = '#FFFFFF'; g.fillRect(x - r, y, r * 2, 2); g.fillRect(x, y - r, 2, r * 2);
        g.fillStyle = '#FFD23F'; g.fillRect(x - r / 2, y - r / 2, r, r); return;
      }
      e.x += e.vx * dt; e.y += e.vy * dt; e.vy += (e.poeira ? 20 : 260) * dt;
      g.fillStyle = e.cor; g.globalAlpha = e.poeira ? clamp(e.t * 3, 0, .8) : 1;
      g.fillRect(Math.round(e.x - cam), Math.round(e.y), e.tam || 2, e.tam || 2); g.globalAlpha = 1;
    });
    efeitos = efeitos.filter(function (e) { return e.t > 0; });
    textos.forEach(function (t) { t.t -= dt; t.y -= 18 * dt; F.draw(g, t.txt, Math.round(t.x - cam), Math.round(t.y), { cor: t.cor, sombra: COR.navy, align: 'center' }); });
    textos = textos.filter(function (t) { return t.t > 0; });
  }

  function barra(x, y, w, h, f, cor) {
    g.fillStyle = '#1A1020'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = '#3A2A3A'; g.fillRect(x, y, w, h);
    var v = Math.round(w * clamp(f, 0, 1));
    g.fillStyle = cor; g.fillRect(x, y, v, h);
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x, y, v, 1);
  }
  function retrato(id, x, y) {
    var q = SP.quadro(id, 'base');
    g.fillStyle = '#1A1020'; g.fillRect(x - 1, y - 1, 22, 22); g.fillStyle = '#2B3A5A'; g.fillRect(x, y, 20, 20);
    var dino = ehDino(id);
    var C = SP.ELENCO[id], cx = dino ? 74 : SP.OX - 9, cy = dino ? 38 : Math.round(SP.CHAO - (84 - 26) * C.sy - 9);
    g.drawImage(q, cx, cy, 20, 20, x, y, 20, 20);
  }
  function desenhaHud() {
    g.fillStyle = COR.navy; g.fillRect(0, 0, W, HUD);
    g.fillStyle = COR.azul; g.fillRect(0, HUD - 2, W / 2, 2); g.fillStyle = COR.laranja; g.fillRect(W / 2, HUD - 2, W / 2, 2);
    retrato(heroi.sprite, 4, 3);
    F.draw(g, heroi.h.nome, 28, 3, { cor: COR.amarelo });
    F.draw(g, String(pontos).padStart(7, '0'), 50, 3, { cor: COR.texto });
    barra(28, 11, 78, 5, heroi.hp / heroi.max, heroi.hp > 30 ? COR.verde : COR.vermelho);
    F.draw(g, 'X' + Math.max(0, vidas), 28, 19, { cor: COR.texto });
    if (heroi.arma) F.draw(g, heroi.arma.toUpperCase() + (ITENS[heroi.arma].arremesso ? ' - X JOGA' : ' ' + heroi.usos), 44, 19, { cor: COR.apagado });
    if (alvoHud && alvoHudT > 0 && alvoHud.hp > 0) {
      retrato(alvoHud.sprite, W - 24, 3);
      F.draw(g, alvoHud.T.nome, W - 28, 3, { cor: alvoHud.T.chefe ? COR.vermelho : COR.texto, align: 'right' });
      barra(W - 28 - 90, 11, 90, 5, alvoHud.hp / alvoHud.max, alvoHud.T.chefe ? COR.vermelho : COR.laranja);
    }
  }
  function painel(y, h) {
    g.fillStyle = COR.painel; g.fillRect(16, y, W - 32, h);
    g.fillStyle = COR.azul; g.fillRect(16, y, (W - 32) / 2, 2); g.fillStyle = COR.laranja; g.fillRect(W / 2, y, (W - 32) / 2, 2);
  }
  function eComercial(x, y, e, cor, sombraCor) {
    var M = ['.##.', '#..#', '.##.', '#.#.', '#..#', '.###'];
    [[sombraCor, 1], [cor, 0]].forEach(function (par) { g.fillStyle = par[0]; M.forEach(function (l, j) { for (var i = 0; i < 4; i++) if (l[i] === '#') g.fillRect(x + (i + par[1]) * e, y + (j + par[1]) * e, e, e); }); });
  }

  function desenhaJogo(dt) {
    var tx = tremor > 0 ? Math.round(rnd(-2, 2)) : 0, ty = tremor > 0 ? Math.round(rnd(-1, 1)) : 0;
    g.save(); g.translate(tx, ty);
    desenhaCenario();
    var lista = [];
    objetos.forEach(function (o) { if (!o.quebrado) lista.push({ y: o.y, d: function () { desenhaObjeto(o); } }); });
    itens.forEach(function (it) { lista.push({ y: it.y - 1, d: function () { desenhaItem(it); } }); });
    tiros.forEach(function (t) { lista.push({ y: t.y, d: function () { desenhaTiro(t); } }); });
    ents.forEach(function (e) { lista.push({ y: e.y, d: function () { desenhaEnt(e); } }); });
    if (heroi) lista.push({ y: heroi.y + 0.1, d: desenhaHeroi });
    lista.sort(function (a, b) { return a.y - b.y; });
    lista.forEach(function (o) { o.d(); });
    desenhaEfeitos(dt);
    g.restore();
    desenhaHud();
    if (goT > 0 && Math.floor(relogio * 3) % 2) {
      F.draw(g, 'GO', W - 50, 70, { escala: 3, cor: COR.amarelo, sombra: COR.navy });
      g.fillStyle = COR.amarelo;
      for (var i = 0; i < 7; i++) g.fillRect(W - 22 + i, 71 + i, 1, 14 - i * 2);
    }
  }

  function desenhaTitulo() {
    var grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#2A1550'); grd.addColorStop(0.55, '#B8457A'); grd.addColorStop(1, '#FF9A4A');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    bola(g, 128, 150, 46, '#FFD7A0');
    for (var i = 0; i < 9; i++) { g.fillStyle = '#C8508A'; g.fillRect(70, 132 + i * 6, 116, 1 + (i >> 1)); }
    g.fillStyle = '#1E1530'; g.fillRect(0, 178, W, H - 178);
    desenhaFrame('alfa', 'ruge', 70, 190, 1);
    desenhaFrame('rex', 'soco', 156, 196, -1);
    desenhaFrame('lia', 'chute', 196, 202, -1);
    desenhaFrame('teo', 'golpe', 234, 194, -1);
    F.draw(g, 'MOTORS', W / 2, 18, { escala: 5, cor: COR.laranja, sombra: '#5A1E00', align: 'center' });
    eComercial(W / 2 - 8, 50, 4, COR.amarelo, '#5A1E00');
    F.draw(g, 'DINOS', W / 2, 78, { escala: 5, cor: COR.verde, sombra: '#0B3D24', align: 'center' });
    if (Math.floor(relogio * 2) % 2) F.draw(g, 'APERTE START', W / 2, 205, { cor: COR.branco, align: 'center' });
    F.draw(g, 'RECORDE ' + recorde + ' - GAB 3D', W / 2, 215, { cor: COR.amarelo, align: 'center' });
  }

  function desenhaEscolha() {
    g.fillStyle = '#120C24'; g.fillRect(0, 0, W, H);
    for (var y = 0; y < H; y += 4) { g.fillStyle = 'rgba(255,255,255,.025)'; g.fillRect(0, y, W, 1); }
    F.draw(g, 'ESCOLHA SEU HEROI', W / 2, 8, { cor: COR.amarelo, escala: 2, align: 'center', sombra: '#5A1E00' });
    for (var i = 0; i < 3; i++) {
      var h = HEROIS[i], cx = 46 + i * 82, sel = i === escolha;
      g.fillStyle = sel ? '#2B2F45' : '#1A1530'; g.fillRect(cx - 38, 28, 76, 118);
      if (sel) { g.strokeStyle = COR.laranja; g.lineWidth = 2; g.strokeRect(cx - 37, 29, 74, 116); g.lineWidth = 1; }
      var pose = sel ? ['base', 'soco', h.combo[2], 'vitoria'][Math.floor(tEstado * 2.5) % 4] : 'base';
      desenhaFrame(h.id, pose, cx - 6, 138, 1, 1.3);
      F.draw(g, h.nome, cx, 150, { cor: sel ? COR.amarelo : COR.apagado, align: 'center', escala: 2 });
    }
    var h2 = HEROIS[escolha];
    F.draw(g, h2.desc, W / 2, 168, { cor: COR.texto, align: 'center' });
    [['FORCA', h2.forca], ['VELOC', h2.veloc], ['ALCANCE', h2.alcance]].forEach(function (s, j) {
      F.draw(g, s[0], 70, 180 + j * 9, { cor: COR.apagado });
      for (var k = 0; k < 3; k++) { g.fillStyle = k < s[1] ? COR.verde : '#2B2F45'; g.fillRect(120 + k * 18, 180 + j * 9, 15, 6); }
    });
    F.draw(g, '< >  ESCOLHE     A  CONFIRMA', W / 2, 212, { cor: COR.apagado, align: 'center' });
  }

  function desenhaCarregando() {
    g.fillStyle = '#0A0F1C'; g.fillRect(0, 0, W, H);
    F.draw(g, 'MOTORS', W / 2 - 18, 90, { escala: 2, cor: COR.laranja, align: 'center' });
    F.draw(g, 'DINOS', W / 2 + 34, 90, { escala: 2, cor: COR.verde, align: 'center' });
    eComercial(W / 2 + 10, 90, 2, COR.amarelo, '#5A1E00');
    barra(64, 120, 128, 6, carga, COR.verde);
    F.draw(g, 'CARREGANDO', W / 2, 134, { cor: COR.apagado, align: 'center' });
  }

  // =========================================================
  //  LAÇO
  // =========================================================
  function quadro(agora) {
    var dt = Math.min(0.05, (agora - (ultimo || agora)) / 1000);
    ultimo = agora; relogio += dt; tEstado += dt;
    if (tremor > 0) tremor -= dt;
    if (goT > 0) goT -= dt;
    if (alvoHudT > 0 && alvoHudT < 900) alvoHudT -= dt;

    if (estado === 'carregando') desenhaCarregando();
    else if (estado === 'titulo') desenhaTitulo();
    else if (estado === 'escolha') desenhaEscolha();
    else if (estado === 'cartaz') {
      desenhaJogo(0); painel(80, 60);
      F.draw(g, fase.nome, W / 2, 92, { escala: 2, cor: COR.amarelo, align: 'center' });
      F.draw(g, fase.sub, W / 2, 112, { cor: COR.texto, align: 'center' });
      if (Math.floor(relogio * 2) % 2) F.draw(g, 'APERTE A', W / 2, 126, { cor: COR.branco, align: 'center' });
    } else if (estado === 'jogo') {
      if (parada > 0) parada -= dt;
      else {
        atualizaHeroi(dt);
        ents.forEach(function (e) { atualizaInimigo(e, dt); });
        atualizaTiros(dt);
        itens.forEach(function (it) { it.t += dt; if (it.z > 0 || it.vz > 0) { it.vz -= 400 * dt; it.z = Math.max(0, it.z + it.vz * dt); if (it.z === 0) it.vz = 0; } });
        itens = itens.filter(function (it) { return it.t < 12; });
        if (estado === 'jogo') atualizaFase(dt);
      }
      desenhaJogo(parada > 0 ? 0 : dt);
    } else if (estado === 'pausa') {
      desenhaJogo(0); painel(88, 46);
      F.draw(g, 'PAUSA', W / 2, 96, { escala: 3, cor: COR.amarelo, align: 'center' });
      F.draw(g, 'START CONTINUA', W / 2, 120, { cor: COR.texto, align: 'center' });
    } else if (estado === 'vitoria') {
      if (tEstado < 1.5) ents.forEach(function (e) { atualizaInimigo(e, dt); });
      desenhaJogo(dt); painel(70, 74);
      F.draw(g, 'FASE CONCLUIDA!', W / 2, 80, { escala: 2, cor: COR.verde, align: 'center' });
      F.draw(g, faseN + 1 < FASES.length ? 'OS DINOS FORAM SALVOS' : 'O BARAO FOI DERROTADO!', W / 2, 100, { cor: COR.texto, align: 'center' });
      F.draw(g, 'PONTOS ' + pontos, W / 2, 114, { cor: COR.amarelo, align: 'center' });
      if (tEstado > 2 && Math.floor(relogio * 2) % 2) F.draw(g, 'APERTE A', W / 2, 128, { cor: COR.branco, align: 'center' });
    } else if (estado === 'continua') {
      g.fillStyle = '#120C24'; g.fillRect(0, 0, W, H);
      desenhaFrame('alfa', 'ruge', 52, 178, 1, 1.2);
      desenhaFrame('raptor', 'ruge', 96, 182, 1, 1.1);
      desenhaFrame(HEROIS[escolha].id, 'vitoria', 186, 186, -1, 1.4);
      F.draw(g, 'PARABENS!', W / 2, 14, { escala: 3, cor: COR.amarelo, align: 'center', sombra: '#5A1E00' });
      F.draw(g, 'A GANGUE DOS CACADORES ACABOU', W / 2, 40, { cor: COR.texto, align: 'center' });
      F.draw(g, 'E TODOS OS DINOS ESTAO LIVRES!', W / 2, 50, { cor: COR.texto, align: 'center' });
      F.draw(g, 'FIM', W / 2, 64, { cor: COR.laranja, align: 'center', escala: 3 });
      F.draw(g, 'PONTOS ' + pontos, W / 2, 194, { cor: COR.amarelo, align: 'center' });
      if (novoRecorde) F.draw(g, 'NOVO RECORDE!', W / 2, 204, { cor: COR.verde, align: 'center' });
      if (tEstado > 1.2 && Math.floor(relogio * 2) % 2) F.draw(g, 'APERTE START', W / 2, 214, { cor: COR.branco, align: 'center' });
    } else if (estado === 'fim') {
      desenhaJogo(0); painel(76, 66);
      F.draw(g, 'FIM DE JOGO', W / 2, 86, { escala: 3, cor: COR.vermelho, align: 'center' });
      F.draw(g, 'PONTOS ' + pontos, W / 2, 110, { cor: COR.texto, align: 'center' });
      F.draw(g, novoRecorde ? 'NOVO RECORDE!' : 'RECORDE ' + recorde, W / 2, 120, { cor: COR.amarelo, align: 'center' });
      if (tEstado > 1.2 && Math.floor(relogio * 2) % 2) F.draw(g, 'APERTE START', W / 2, 132, { cor: COR.branco, align: 'center' });
    }
    requestAnimationFrame(quadro);
  }

  // ganchos de teste (não aparecem no jogo)
  window.__md = {
    fase: function (n) { vidas = 3; pontos = 0; comecaFase(n); estado = 'jogo'; },
    info: function () { return { estado: estado, fase: faseN, onda: ondaN, cam: Math.round(cam), x: heroi ? Math.round(heroi.x) : 0, vivos: vivos().length, chefe: alvoHud && alvoHud.T.chefe ? alvoHud.T.nome : '' }; },
    limpa: function () { vivos().forEach(function (e) { if (e.st !== 'apresenta') { e.hp = 0; morre(e); } }); },
    anda: function (x) { if (heroi) heroi.x = x; }
  };
  preparaCenario();
  SP.preparar(['rex', 'lia', 'teo', 'capanga', 'punk', 'brutao', 'bronco', 'motoqueiro', 'furia', 'barao', 'raptor', 'alfa'],
    function (p) { carga = p; }, function () { estado = 'titulo'; tEstado = 0; });
  requestAnimationFrame(quadro);

})();
