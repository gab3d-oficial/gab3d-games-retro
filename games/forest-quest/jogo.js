/* =========================================================
   Forest Quest — jogo de plataforma 16 bits da Gab 3D
   Código: Gab 3D (original).
   Arte: "Sunny Land Forest" de Luis Zuno (@ansimuz) — CC0.

   Mila, a coelhinha, atravessa a floresta pulando nos inimigos
   e juntando estrelas até chegar na casinha do fim da fase.
   Controles: ← → anda · A (ou ↑) pula · ↓ abaixa · START pausa
   ========================================================= */
(function () {
  'use strict';
  var IN = window.GabInput, SOM = window.GabAudio, F = window.GabFont;
  var tela = document.getElementById('tela');
  var ctx = tela.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  var W = 256, H = 224, T = 16, LINHAS = 14;
  var DT = 1 / 60;

  // ---------------- imagens ----------------
  var NOMES = ['background', 'middleground', 'tileset', 'idle', 'skip', 'jump', 'fall', 'hurt', 'duck',
    'slug', 'bee', 'piranha-plant', 'piranha-plant-attack', 'star', 'carrot', 'enemy-death', 'hud', 'chest',
    'tree', 'house', 'rock', 'mushroom-red', 'mushroom-brown', 'plant', 'vine'];
  var IMG = {}, faltam = NOMES.length;
  NOMES.forEach(function (n) {
    var im = new Image();
    im.onload = im.onerror = function () { faltam--; };
    im.src = 'img/' + n + '.png';
    IMG[n] = im;
  });

  // animações: [imagem, quadros, fps, largura, altura]
  var ANIM = {
    idle: ['idle', 9, 8, 37, 32], run: ['skip', 8, 12, 37, 32], jump: ['jump', 4, 10, 37, 32],
    fall: ['fall', 4, 10, 37, 32], hurt: ['hurt', 2, 8, 37, 32], duck: ['duck', 4, 12, 37, 32],
    slug: ['slug', 4, 8, 32, 21], bee: ['bee', 8, 14, 37, 39],
    piranha: ['piranha-plant', 5, 8, 61, 45], bite: ['piranha-plant-attack', 4, 10, 61, 45],
    star: ['star', 6, 10, 13, 13], carrot: ['carrot', 4, 8, 17, 19], poof: ['enemy-death', 6, 15, 31, 29]
  };
  function quadro(a, t, loop) {
    var n = ANIM[a][1], f = Math.floor(t * ANIM[a][2]);
    return loop === false ? Math.min(f, n - 1) : f % n;
  }
  // desenha uma animação com o "pé" em (x, y)
  function spr(a, f, x, y, virar, alinhar) {
    var d = ANIM[a], im = IMG[d[0]], w = d[3], h = d[4];
    var dx = Math.round(x - w / 2), dy = Math.round(alinhar === 'centro' ? y - h / 2 : y - h);
    if (virar) {
      ctx.save(); ctx.translate(dx + w, dy); ctx.scale(-1, 1);
      ctx.drawImage(im, f * w, 0, w, h, 0, 0, w, h); ctx.restore();
    } else ctx.drawImage(im, f * w, 0, w, h, dx, dy, w, h);
  }

  // ---------------- peças do cenário (tileset 16x16) ----------------
  var GRAMA_E = [7, 3], GRAMA_M = [[8, 3], [9, 3]], GRAMA_D = [10, 3];
  var PAREDE_E = [[7, 4], [7, 5]], PAREDE_D = [[10, 4], [10, 5]];
  var RECHEIO = [[9, 4], [8, 5], [9, 5], [9, 5], [8, 4]];
  var CAIXA = [8, 7], TRONCO = [[4, 0], [5, 0]], MATO = [[8, 2], [9, 2]];
  function escolhe(lista, x, y) { return lista[(x * 7 + y * 13) % lista.length]; }

  // ---------------- fases ----------------
  function novaFase(largura, nome, entardecer) {
    var g = [];
    for (var y = 0; y < LINHAS; y++) { g.push([]); for (var x = 0; x < largura; x++) g[y].push(''); }
    return { g: g, w: largura, nome: nome, tarde: !!entardecer, ent: [], deco: [], casa: largura - 8 };
  }
  function chao(f, x0, x1, topo) { for (var x = x0; x <= x1; x++) for (var y = topo; y < LINHAS; y++) f.g[y][x] = '#'; }
  function tronco(f, x0, x1, y) { for (var x = x0; x <= x1; x++) f.g[y][x] = '='; }
  function caixa(f, x, y) { f.g[y][x] = 'B'; }
  function poe(f, tipo, x, y) { f.ent.push({ tipo: tipo, x: x, y: y }); }
  function deco(f, nome, x, y) { f.deco.push({ n: nome, x: x, y: y }); }
  function estrelas(f, x0, x1, y) { for (var x = x0; x <= x1; x++) poe(f, 'star', x, y); }

  function fase1() {
    var f = novaFase(128, 'FASE 1 - A FLORESTA');
    chao(f, 0, 21, 12); chao(f, 14, 18, 10); chao(f, 25, 41, 12); tronco(f, 30, 34, 10);
    chao(f, 42, 56, 10); chao(f, 45, 55, 8); chao(f, 61, 81, 12);
    caixa(f, 66, 11); caixa(f, 67, 11); caixa(f, 67, 10);
    caixa(f, 74, 11); caixa(f, 75, 11); caixa(f, 74, 10); caixa(f, 75, 10); caixa(f, 75, 9);
    chao(f, 85, 100, 12); tronco(f, 87, 89, 10); tronco(f, 91, 94, 8); chao(f, 101, 112, 10); chao(f, 113, 127, 12);
    deco(f, 'tree', 9, 12); deco(f, 'tree', 64, 12); deco(f, 'tree', 97, 12); deco(f, 'rock', 4, 12);
    deco(f, 'mushroom-red', 19, 12); deco(f, 'plant', 27, 12); deco(f, 'mushroom-brown', 39, 12);
    deco(f, 'plant', 47, 8); deco(f, 'rock', 63, 12); deco(f, 'mushroom-red', 79, 12); deco(f, 'plant', 87, 12);
    deco(f, 'mushroom-brown', 103, 10); deco(f, 'rock', 111, 10); deco(f, 'mushroom-red', 115, 12);
    estrelas(f, 15, 17, 9); estrelas(f, 22, 24, 10); estrelas(f, 31, 33, 8); estrelas(f, 48, 52, 7);
    estrelas(f, 58, 59, 9); poe(f, 'star', 75, 8); estrelas(f, 82, 84, 10); estrelas(f, 92, 93, 7);
    poe(f, 'slug', 12, 12); poe(f, 'slug', 36, 12); poe(f, 'slug', 52, 8); poe(f, 'slug', 71, 12);
    poe(f, 'slug', 96, 12); poe(f, 'slug', 108, 10); poe(f, 'bee', 28, 8); poe(f, 'bee', 79, 8);
    poe(f, 'piranha', 104, 10); poe(f, 'carrot', 69, 11); poe(f, 'chest', 63, 12);
    f.casa = 120;
    return f;
  }

  function fase2() {
    var f = novaFase(150, 'FASE 2 - BOSQUE DAS ABELHAS');
    chao(f, 0, 16, 12); tronco(f, 18, 20, 10); tronco(f, 23, 25, 9); chao(f, 27, 38, 12); chao(f, 31, 34, 10);
    tronco(f, 40, 42, 10); tronco(f, 45, 47, 10); chao(f, 49, 62, 11); caixa(f, 55, 10); caixa(f, 56, 10); caixa(f, 56, 9);
    chao(f, 66, 80, 12); tronco(f, 69, 72, 10); tronco(f, 75, 78, 8); chao(f, 83, 86, 10); chao(f, 90, 93, 9);
    chao(f, 97, 110, 12); caixa(f, 102, 11); caixa(f, 103, 11); caixa(f, 103, 10);
    tronco(f, 112, 114, 10); tronco(f, 117, 119, 9); tronco(f, 122, 124, 10); chao(f, 126, 149, 12);
    deco(f, 'tree', 6, 12); deco(f, 'tree', 70, 12); deco(f, 'tree', 131, 12); deco(f, 'plant', 3, 12);
    deco(f, 'mushroom-red', 29, 12); deco(f, 'rock', 37, 12); deco(f, 'plant', 51, 11); deco(f, 'mushroom-brown', 60, 11);
    deco(f, 'rock', 79, 12); deco(f, 'plant', 99, 12); deco(f, 'mushroom-red', 108, 12); deco(f, 'rock', 128, 12);
    estrelas(f, 18, 20, 9); estrelas(f, 23, 25, 8); estrelas(f, 32, 33, 9); poe(f, 'star', 41, 9); poe(f, 'star', 46, 9);
    poe(f, 'star', 56, 8); estrelas(f, 70, 71, 9); estrelas(f, 76, 77, 7); poe(f, 'star', 84, 9); poe(f, 'star', 91, 8);
    poe(f, 'star', 103, 9); poe(f, 'star', 113, 9); poe(f, 'star', 118, 8); poe(f, 'star', 123, 9);
    poe(f, 'bee', 21, 7); poe(f, 'bee', 43, 7); poe(f, 'bee', 64, 8); poe(f, 'bee', 88, 6); poe(f, 'bee', 115, 6);
    poe(f, 'bee', 121, 6); poe(f, 'slug', 10, 12); poe(f, 'slug', 36, 12); poe(f, 'slug', 59, 11);
    poe(f, 'slug', 77, 12); poe(f, 'slug', 106, 12); poe(f, 'slug', 135, 12); poe(f, 'piranha', 92, 9);
    poe(f, 'carrot', 32, 9); poe(f, 'carrot', 100, 11); poe(f, 'chest', 68, 12);
    f.casa = 142;
    return f;
  }

  function fase3() {
    var f = novaFase(160, 'FASE 3 - ENTARDECER', true);
    chao(f, 0, 14, 12); chao(f, 17, 22, 11); chao(f, 25, 30, 10); chao(f, 33, 46, 12); chao(f, 37, 42, 10);
    tronco(f, 48, 50, 10); tronco(f, 53, 55, 8); tronco(f, 58, 60, 10); chao(f, 62, 75, 12);
    caixa(f, 66, 11); caixa(f, 67, 11); caixa(f, 67, 10); caixa(f, 71, 11); caixa(f, 71, 10);
    chao(f, 79, 82, 11); chao(f, 85, 88, 9); chao(f, 91, 94, 10); chao(f, 97, 114, 12); chao(f, 102, 108, 10);
    tronco(f, 116, 118, 11); tronco(f, 121, 123, 9); tronco(f, 126, 128, 7); tronco(f, 131, 133, 9);
    chao(f, 135, 159, 12);
    deco(f, 'tree', 5, 12); deco(f, 'tree', 64, 12); deco(f, 'tree', 99, 12); deco(f, 'tree', 140, 12);
    deco(f, 'rock', 12, 12); deco(f, 'plant', 19, 11); deco(f, 'mushroom-brown', 28, 10); deco(f, 'mushroom-red', 35, 12);
    deco(f, 'rock', 45, 12); deco(f, 'plant', 73, 12); deco(f, 'mushroom-red', 113, 12); deco(f, 'rock', 137, 12);
    estrelas(f, 18, 20, 10); estrelas(f, 26, 28, 9); estrelas(f, 38, 41, 9); poe(f, 'star', 49, 9); poe(f, 'star', 54, 7);
    poe(f, 'star', 59, 9); poe(f, 'star', 71, 9); poe(f, 'star', 80, 10); poe(f, 'star', 86, 8); poe(f, 'star', 92, 9);
    estrelas(f, 104, 106, 9); poe(f, 'star', 117, 10); poe(f, 'star', 122, 8); poe(f, 'star', 127, 6); poe(f, 'star', 132, 8);
    poe(f, 'piranha', 29, 10); poe(f, 'piranha', 40, 10); poe(f, 'piranha', 87, 9); poe(f, 'piranha', 107, 10);
    poe(f, 'piranha', 148, 12); poe(f, 'slug', 8, 12); poe(f, 'slug', 44, 12); poe(f, 'slug', 64, 12);
    poe(f, 'slug', 74, 12); poe(f, 'slug', 99, 12); poe(f, 'slug', 112, 12); poe(f, 'slug', 142, 12);
    poe(f, 'bee', 51, 6); poe(f, 'bee', 124, 5); poe(f, 'bee', 89, 5);
    poe(f, 'carrot', 69, 11); poe(f, 'carrot', 138, 11); poe(f, 'chest', 63, 12); poe(f, 'chest', 98, 12);
    f.casa = 152;
    return f;
  }
  var FASES = [fase1, fase2, fase3];
  window.__fqFases = FASES; // usado só nos testes

  // ---------------- estado ----------------
  var fase, nFase = 0, estado = 'carregando', tEstado = 0, camX = 0;
  var p, inimigos, itens, efeitos, bolas, baus;
  var vidas = 3, pontos = 0, estrelasPegas = 0, estrelasTotal = 0, recorde = 0;
  try { recorde = +localStorage.getItem('gab3d-forest-recorde') || 0; } catch (e) {}

  function solido(tx, ty) {
    if (tx < 0 || tx >= fase.w) return true;
    if (ty < 0 || ty >= LINHAS) return false;
    var c = fase.g[ty][tx];
    return c === '#' || c === 'B';
  }
  function plataforma(tx, ty) {
    if (tx < 0 || tx >= fase.w || ty < 0 || ty >= LINHAS) return false;
    return fase.g[ty][tx] === '=';
  }

  function carregarFase(n) {
    nFase = n;
    fase = FASES[n]();
    inimigos = []; itens = []; efeitos = []; bolas = []; baus = [];
    estrelasPegas = 0; estrelasTotal = 0;
    fase.ent.forEach(function (e) {
      var x = e.x * T + 8, y = e.y * T;
      if (e.tipo === 'slug') inimigos.push({ tipo: 'slug', x: x, y: y, vx: 0, vy: 0, dir: -1, t: Math.random(), vivo: true, w: 18, h: 10 });
      else if (e.tipo === 'bee') inimigos.push({ tipo: 'bee', ox: x, oy: y, x: x, y: y, t: Math.random() * 6.28, vivo: true, w: 14, h: 14 });
      else if (e.tipo === 'piranha') inimigos.push({ tipo: 'piranha', x: x, y: y, t: 0, timer: 1 + Math.random(), atac: -1, vivo: true, w: 16, h: 24, cuspiu: false });
      else if (e.tipo === 'star') { itens.push({ tipo: 'star', x: x, y: y + 8, t: x * 0.05, pego: false }); estrelasTotal++; }
      else if (e.tipo === 'carrot') itens.push({ tipo: 'carrot', x: x, y: y + 8, t: x * 0.05, pego: false });
      else if (e.tipo === 'chest') baus.push({ x: x, y: y, aberto: false });
    });
    novaVida({ x: 2 * T + 8, y: 12 * T });
    camX = 0;
  }
  function novaVida(pt) {
    p = { x: pt.x, y: pt.y, vx: 0, vy: 0, chao: false, coyote: 0, buffer: 0, inv: 1.2, dor: 0, virado: false,
      anim: 'idle', tAnim: 0, ponto: pt, morto: false };
  }

  // ---------------- física com o cenário ----------------
  function moverX(o, dx, meiaL, alt) {
    o.x += dx;
    var topo = Math.floor((o.y - alt) / T), base = Math.floor((o.y - 1) / T);
    if (dx > 0) {
      var tx = Math.floor((o.x + meiaL) / T);
      for (var ty = topo; ty <= base; ty++) if (solido(tx, ty)) { o.x = tx * T - meiaL - 0.01; return true; }
    } else if (dx < 0) {
      var tx2 = Math.floor((o.x - meiaL) / T);
      for (var ty2 = topo; ty2 <= base; ty2++) if (solido(tx2, ty2)) { o.x = (tx2 + 1) * T + meiaL + 0.01; return true; }
    }
    return false;
  }
  function moverY(o, dy, meiaL, alt) {
    var antes = o.y;
    o.y += dy;
    var e = Math.floor((o.x - meiaL + 1) / T), d = Math.floor((o.x + meiaL - 1) / T);
    if (dy > 0) {
      var ty = Math.floor(o.y / T);
      for (var tx = e; tx <= d; tx++) {
        if (solido(tx, ty) || (plataforma(tx, ty) && antes <= ty * T + 0.5)) { o.y = ty * T; return 'chao'; }
      }
    } else if (dy < 0) {
      var ty2 = Math.floor((o.y - alt) / T);
      for (var tx2 = e; tx2 <= d; tx2++) if (solido(tx2, ty2)) { o.y = (ty2 + 1) * T + alt; return 'teto'; }
    }
    return null;
  }

  // ---------------- controles ----------------
  IN.on('press', function (b) {
    if (estado === 'titulo' && tEstado > 0.3 && (b === 'start' || b === 'a')) { comecar(); return; }
    if ((estado === 'fim' || estado === 'zerou') && tEstado > 1 && (b === 'start' || b === 'a')) { estado = 'titulo'; tEstado = 0; return; }
    if (b === 'start' && (estado === 'jogo' || estado === 'pausa')) {
      estado = estado === 'pausa' ? 'jogo' : 'pausa';
      SOM.beep(estado === 'pausa' ? 330 : 523, 0.06);
      return;
    }
    if (estado === 'jogo' && (b === 'a' || b === 'up')) p.buffer = 0.12;
  });
  IN.on('release', function (b) {
    if (estado === 'jogo' && (b === 'a' || b === 'up') && p.vy < -80) p.vy = -80; // pulo curto
  });
  IN.onPause(function () { if (estado === 'jogo') estado = 'pausa'; });

  function comecar() {
    vidas = 3; pontos = 0;
    carregarFase(0);
    estado = 'intro'; tEstado = 0;
    SOM.melodia([523, 659, 784, 1047], 90);
  }

  // ---------------- sons ----------------
  function somPulo() { SOM.beep(330, 0.1, 'square', 0.05, 330); }
  function somPisao() { SOM.beep(220, 0.06, 'square', 0.07, -120); setTimeout(function () { SOM.beep(660, 0.08, 'square', 0.05, 300); }, 50); }
  function somEstrela() { SOM.beep(1319, 0.05, 'square', 0.04); setTimeout(function () { SOM.beep(1760, 0.08, 'square', 0.04); }, 50); }
  function somDor() { SOM.beep(196, 0.25, 'sawtooth', 0.07, -100); }
  function somCenoura() { SOM.melodia([784, 988, 1175], 60); }

  // música de fundo: sequência simples em loop (só durante o jogo)
  var MUSICA = [
    [392, 196], [0, 0], [523, 0], [0, 262], [659, 0], [0, 0], [587, 196], [0, 0],
    [523, 0], [0, 262], [440, 0], [0, 0], [494, 196], [0, 0], [523, 247], [0, 0],
    [392, 175], [0, 0], [440, 0], [0, 220], [523, 0], [0, 0], [659, 175], [0, 0],
    [587, 0], [0, 220], [523, 0], [0, 0], [494, 196], [0, 0], [392, 247], [0, 0]
  ];
  var passoMusica = 0;
  setInterval(function () {
    if (estado !== 'jogo') return;
    var n = MUSICA[passoMusica % MUSICA.length];
    if (n[0]) SOM.beep(n[0], 0.13, 'square', 0.018);
    if (n[1]) SOM.beep(n[1], 0.2, 'triangle', 0.05);
    passoMusica++;
  }, 150);

  // ---------------- atualização ----------------
  function atualizar(dt) {
    tEstado += dt;
    if (estado === 'intro' && tEstado > 2) { estado = 'jogo'; tEstado = 0; }
    if (estado === 'venceu' && tEstado > 3.2) {
      if (nFase + 1 < FASES.length) { carregarFase(nFase + 1); estado = 'intro'; tEstado = 0; }
      else { fimDeJogo('zerou'); }
    }
    if (estado === 'morreu' && tEstado > 1.6) {
      if (vidas <= 0) fimDeJogo('fim');
      else { novaVida(p.ponto); estado = 'jogo'; tEstado = 0; }
    }
    if (estado !== 'jogo' && estado !== 'venceu' && estado !== 'morreu') { animarItens(dt); return; }

    atualizarJogadora(dt);
    atualizarInimigos(dt);
    animarItens(dt);
    efeitos = efeitos.filter(function (e) { e.t += dt; return e.t < 0.45; });

    // câmera segue a Mila
    var alvo = Math.max(0, Math.min(fase.w * T - W, p.x - W * 0.42));
    camX += (alvo - camX) * Math.min(1, dt * 8);
  }

  function atualizarJogadora(dt) {
    if (estado === 'morreu') { p.vy = Math.min(p.vy + 720 * dt, 300); p.y += p.vy * dt; p.tAnim += dt; return; }
    var andando = estado === 'jogo' && p.dor <= 0;
    var dir = andando ? (IN.down.right ? 1 : 0) - (IN.down.left ? 1 : 0) : 0;
    if (estado === 'venceu') dir = 0;
    var abaixado = andando && IN.down.down && p.chao && dir === 0;

    p.inv = Math.max(0, p.inv - dt); p.dor = Math.max(0, p.dor - dt);
    if (dir) { p.vx = aprox(p.vx, dir * 95, 700 * dt); p.virado = dir < 0; }
    else if (p.dor <= 0) p.vx = aprox(p.vx, 0, 900 * dt);

    p.vy = Math.min(p.vy + 720 * dt, 300);
    p.coyote = p.chao ? 0.1 : Math.max(0, p.coyote - dt);
    p.buffer = Math.max(0, p.buffer - dt);
    if (p.buffer > 0 && p.coyote > 0 && p.dor <= 0 && estado === 'jogo') {
      p.vy = -245; p.buffer = 0; p.coyote = 0; p.chao = false; somPulo();
    }

    moverX(p, p.vx * dt, 5, 20);
    var r = moverY(p, p.vy * dt, 5, 20);
    p.chao = r === 'chao' && p.vy >= 0;
    if (r) p.vy = 0;

    // baús = pontos de volta
    baus.forEach(function (b) {
      if (!b.aberto && Math.abs(p.x - b.x) < 14 && Math.abs(p.y - b.y) < 20) {
        b.aberto = true; p.ponto = { x: b.x, y: b.y }; pontos += 100;
        SOM.melodia([523, 784, 1047], 70); efeitos.push({ tipo: 'texto', txt: 'SALVO!', x: b.x, y: b.y - 30, t: 0 });
      }
    });

    // itens
    itens.forEach(function (it) {
      if (it.pego) return;
      if (Math.abs(p.x - it.x) < 11 && Math.abs((p.y - 10) - it.yy) < 16) {
        if (it.tipo === 'star') { it.pego = true; estrelasPegas++; pontos += 100; somEstrela(); efeitos.push({ tipo: 'brilho', x: it.x, y: it.yy, t: 0 }); }
        else if (vidas < 3) { it.pego = true; vidas++; somCenoura(); efeitos.push({ tipo: 'texto', txt: '+1', x: it.x, y: it.yy - 12, t: 0 }); }
      }
    });

    // caiu no buraco
    if (p.y > H + 40) { perderVida(true); return; }
    // chegou na casinha
    if (estado === 'jogo' && p.x >= fase.casa * T + 8) {
      estado = 'venceu'; tEstado = 0; pontos += 500 + vidas * 200;
      SOM.melodia([523, 659, 784, 1047, 0, 784, 1047], 110);
    }

    // animação
    var a = 'idle';
    if (p.dor > 0) a = 'hurt';
    else if (!p.chao) a = p.vy < 0 ? 'jump' : 'fall';
    else if (Math.abs(p.vx) > 10) a = 'run';
    else if (abaixado) a = 'duck';
    if (a !== p.anim) { p.anim = a; p.tAnim = 0; } else p.tAnim += dt;
  }
  function aprox(v, alvo, passo) { return v < alvo ? Math.min(alvo, v + passo) : Math.max(alvo, v - passo); }

  function perderVida(caiu, deX) {
    if (estado !== 'jogo') return;
    if (!caiu && p.inv > 0) return;
    vidas--;
    somDor();
    if (vidas <= 0) {
      estado = 'morreu'; tEstado = 0; p.anim = 'hurt'; p.vy = -220; p.dor = 99;
      return;
    }
    if (caiu) { novaVida(p.ponto); p.inv = 1.5; return; }
    p.inv = 1.5; p.dor = 0.4;
    var lado = Math.sign(p.x - deX) || (p.virado ? 1 : -1);
    p.vx = lado * 110; p.vy = -150;
  }

  function atualizarInimigos(dt) {
    inimigos.forEach(function (e) {
      if (!e.vivo) return;
      e.t += dt;
      if (e.tipo === 'slug') {
        e.vy = Math.min(e.vy + 720 * dt, 300);
        var bateu = moverX(e, e.dir * 22 * dt, 9, 10);
        var rr = moverY(e, e.vy * dt, 9, 10); if (rr) e.vy = 0;
        var frente = Math.floor((e.x + e.dir * 10) / T), pe = Math.floor((e.y + 2) / T);
        if (bateu || (rr === 'chao' && !solido(frente, pe) && !plataforma(frente, pe))) e.dir = -e.dir;
        if (e.y > H + 40) e.vivo = false;
      } else if (e.tipo === 'bee') {
        e.x = e.ox + Math.sin(e.t * 1.2) * 48;
        e.y = e.oy + Math.sin(e.t * 3.6) * 10;
        e.dir = Math.cos(e.t * 1.2) > 0 ? 1 : -1;
      } else if (e.tipo === 'piranha') {
        e.dir = p.x > e.x ? 1 : -1;
        if (e.atac >= 0) {
          e.atac += dt;
          if (!e.cuspiu && quadro('bite', e.atac, false) >= 3) {
            e.cuspiu = true;
            bolas.push({ x: e.x + 24 * e.dir, y: e.y - 18, vx: 85 * e.dir, t: 0 });
            SOM.beep(180, 0.08, 'square', 0.04, 200);
          }
          if (e.atac > 0.5) e.atac = -1;
        } else {
          e.timer -= dt;
          if (e.timer <= 0 && Math.abs(p.x - e.x) < 170 && Math.abs(p.y - e.y) < 70) {
            e.timer = 1.8 + Math.random(); e.atac = 0; e.cuspiu = false;
          }
        }
      }
      // encostou na Mila?
      if (estado !== 'jogo') return;
      var topoE = e.tipo === 'bee' ? e.y - e.h / 2 : e.y - e.h;
      var baseE = e.tipo === 'bee' ? e.y + e.h / 2 : e.y;
      if (p.x + 5 > e.x - e.w / 2 && p.x - 5 < e.x + e.w / 2 && p.y > topoE && p.y - 20 < baseE) {
        if (p.vy > 0 && p.y - p.vy * DT <= topoE + 6) {
          e.vivo = false; pontos += 200;
          p.vy = IN.down.a || IN.down.up ? -270 : -200;
          somPisao();
          efeitos.push({ tipo: 'poof', x: e.x, y: (topoE + baseE) / 2, t: 0 });
          efeitos.push({ tipo: 'texto', txt: '200', x: e.x, y: topoE - 8, t: 0 });
        } else perderVida(false, e.x);
      }
    });
    // bolas de fogo das plantas
    bolas = bolas.filter(function (b) {
      b.t += dt; b.x += b.vx * dt;
      if (b.t > 3 || solido(Math.floor(b.x / T), Math.floor(b.y / T))) return false;
      if (estado === 'jogo' && Math.abs(b.x - p.x) < 8 && b.y > p.y - 20 && b.y < p.y) { perderVida(false, b.x); return false; }
      return true;
    });
  }

  function animarItens(dt) {
    if (!itens) return;
    itens.forEach(function (it) { it.t += dt * 3; it.yy = it.y + Math.sin(it.t) * 2 - 8; });
  }

  function fimDeJogo(tipo) {
    estado = tipo; tEstado = 0;
    if (pontos > recorde) { recorde = pontos; try { localStorage.setItem('gab3d-forest-recorde', recorde); } catch (e) {} }
    if (tipo === 'zerou') SOM.melodia([523, 659, 784, 1047, 784, 1047, 1319], 120);
    else SOM.melodia([392, 330, 262, 196], 160);
  }

  // ---------------- desenho ----------------
  function fundo(cx) {
    var bg = IMG.background, mg = IMG.middleground;
    var o1 = -((cx * 0.15) % 192), o2 = -((cx * 0.45) % 384);
    for (var x = o1; x < W; x += 192) ctx.drawImage(bg, Math.round(x), 0);
    for (var x2 = o2; x2 < W; x2 += 384) ctx.drawImage(mg, Math.round(x2), 0);
  }

  function peca(c, sx, sy) { ctx.drawImage(IMG.tileset, c[0] * T, c[1] * T, T, T, sx, sy, T, T); }

  function cenario(cx) {
    var x0 = Math.max(0, Math.floor(cx / T) - 1), x1 = Math.min(fase.w - 1, Math.floor((cx + W) / T) + 1);
    // enfeites atrás
    fase.deco.forEach(function (d) {
      var im = IMG[d.n]; if (!im.width) return;
      var dx = d.x * T + 8 - Math.floor(im.width / 2) - cx;
      if (dx > W || dx + im.width < 0) return;
      ctx.drawImage(im, Math.round(dx), d.y * T + 3 - im.height);
    });
    // casinha do fim
    var casa = IMG.house;
    if (casa.width) ctx.drawImage(casa, Math.round(fase.casa * T + 8 - 96 - cx), 12 * T + 3 - casa.height);
    for (var y = 0; y < LINHAS; y++) {
      for (var x = x0; x <= x1; x++) {
        var c = fase.g[y][x], sx = Math.round(x * T - cx), sy = y * T;
        if (c === '#') {
          var topoLivre = y === 0 || (!solido(x, y - 1) && fase.g[y - 1][x] !== 'B');
          var esq = solido(x - 1, y) && x > 0, dir = solido(x + 1, y) && x < fase.w - 1;
          var pc;
          if (topoLivre) {
            pc = !esq ? GRAMA_E : (!dir ? GRAMA_D : escolhe(GRAMA_M, x, y));
            if (esq && dir && (x * 31 + y) % 5 === 0 && y > 0 && fase.g[y - 1][x] === '') peca(escolhe(MATO, x, y), sx, sy - T);
          } else if (!esq) pc = escolhe(PAREDE_E, x, y);
          else if (!dir) pc = escolhe(PAREDE_D, x, y);
          else pc = escolhe(RECHEIO, x, y);
          peca(pc, sx, sy);
        } else if (c === 'B') peca(CAIXA, sx, sy);
        else if (c === '=') peca(escolhe(TRONCO, x, y), sx, sy);
      }
    }
  }

  function desenharJogo() {
    var cx = Math.round(camX);
    fundo(cx);
    cenario(cx);
    // baús
    baus.forEach(function (b) {
      var im = IMG.chest; if (!im.width) return;
      ctx.drawImage(im, b.aberto ? 36 : 0, 0, 36, 25, Math.round(b.x - 18 - cx), b.y - 25, 36, 25);
    });
    // itens
    itens.forEach(function (it) {
      if (it.pego) return;
      spr(it.tipo, quadro(it.tipo, it.t / 3), it.x - cx, it.yy, false, 'centro');
    });
    // inimigos
    inimigos.forEach(function (e) {
      if (!e.vivo) return;
      if (e.tipo === 'slug') spr('slug', quadro('slug', e.t), e.x - cx, e.y + 1, e.dir > 0);
      else if (e.tipo === 'bee') spr('bee', quadro('bee', e.t), e.x - cx, e.y, e.dir > 0, 'centro');
      else if (e.tipo === 'piranha') {
        if (e.atac >= 0) spr('bite', quadro('bite', e.atac, false), e.x - cx, e.y + 1, e.dir > 0);
        else spr('piranha', quadro('piranha', e.t), e.x - cx, e.y + 1, e.dir > 0);
      }
    });
    // bolas de fogo (desenhadas em pixel)
    bolas.forEach(function (b) {
      var bx = Math.round(b.x - cx), by = Math.round(b.y), pisca = Math.floor(b.t * 20) % 2;
      ctx.fillStyle = '#7A1E0E'; ctx.fillRect(bx - 4, by - 3, 8, 6); ctx.fillRect(bx - 3, by - 4, 6, 8);
      ctx.fillStyle = pisca ? '#FF8A1A' : '#FFB347'; ctx.fillRect(bx - 3, by - 2, 6, 4); ctx.fillRect(bx - 2, by - 3, 4, 6);
      ctx.fillStyle = '#FFF2B0'; ctx.fillRect(bx - 1, by - 1, 2, 2);
    });
    // Mila
    if (!(p.inv > 0 && estado === 'jogo' && Math.floor(p.inv * 20) % 2)) {
      var loop = p.anim !== 'jump' && p.anim !== 'fall' && p.anim !== 'duck';
      spr(p.anim, quadro(p.anim, p.tAnim, loop), p.x - cx, p.y + 1, p.virado);
    }
    // efeitos
    efeitos.forEach(function (e) {
      if (e.tipo === 'poof') spr('poof', quadro('poof', e.t, false), e.x - cx, e.y, false, 'centro');
      else if (e.tipo === 'brilho') {
        ctx.fillStyle = 'rgba(255,240,150,' + (1 - e.t / 0.45) + ')';
        var r = 4 + e.t * 30, ex = Math.round(e.x - cx), ey = Math.round(e.y);
        ctx.fillRect(ex - r, ey, r * 2, 1); ctx.fillRect(ex, ey - r, 1, r * 2);
      } else if (e.tipo === 'texto') F.draw(ctx, e.txt, e.x - cx, e.y - e.t * 30, { align: 'center', cor: '#FFF2B0', sombra: '#3A2410' });
    });
    // entardecer: luz laranja por cima
    if (fase.tarde) {
      ctx.fillStyle = 'rgba(255,110,40,0.16)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(70,20,90,0.14)'; ctx.fillRect(0, 0, W, H);
    }
    hud();
  }

  function hud() {
    var im = IMG.hud;
    if (im.width) ctx.drawImage(im, 0, (3 - Math.max(0, vidas)) * 11, 56, 11, 6, 6, 56, 11);
    F.draw(ctx, estrelasPegas + '/' + estrelasTotal, 66, 9, { cor: '#FFE27A', sombra: '#3A2410' });
    F.draw(ctx, String(pontos), W - 6, 9, { align: 'right', cor: '#FFFFFF', sombra: '#3A2410' });
  }

  function caixaTexto(y, h) {
    ctx.fillStyle = 'rgba(25,14,8,0.82)'; ctx.fillRect(16, y, W - 32, h);
    ctx.fillStyle = '#C98A3A'; ctx.fillRect(16, y, W - 32, 1); ctx.fillRect(16, y + h - 1, W - 32, 1);
  }

  var tTitulo = 0;
  function desenharTitulo(dt) {
    tTitulo += dt;
    fundo(tTitulo * 30);
    ctx.fillStyle = 'rgba(30,18,8,0.35)'; ctx.fillRect(0, 0, W, H);
    F.draw(ctx, 'FOREST', W / 2, 34, { align: 'center', escala: 4, cor: '#FFE27A', sombra: '#5A2E10' });
    F.draw(ctx, 'QUEST', W / 2, 60, { align: 'center', escala: 4, cor: '#FF9A3C', sombra: '#5A2E10' });
    F.draw(ctx, 'GAB 3D GAMES', W / 2, 88, { align: 'center', cor: '#F3E6C8', sombra: '#3A2410' });
    // Mila correndo no lugar
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(W / 2 - 12, 141, 24, 3);
    spr('run', quadro('run', tTitulo), W / 2, 143, false);
    if (Math.floor(tTitulo * 2) % 2 === 0) F.draw(ctx, 'APERTE START', W / 2, 160, { align: 'center', escala: 2, cor: '#FFFFFF', sombra: '#3A2410' });
    F.draw(ctx, '< > ANDA   A PULA   PULE NOS INIMIGOS!', W / 2, 186, { align: 'center', cor: '#F3E6C8', sombra: '#3A2410' });
    if (recorde) F.draw(ctx, 'RECORDE ' + recorde, W / 2, 202, { align: 'center', cor: '#FFE27A', sombra: '#3A2410' });
  }

  function desenhar(dt) {
    if (estado === 'carregando') {
      ctx.fillStyle = '#1B1022'; ctx.fillRect(0, 0, W, H);
      F.draw(ctx, 'CARREGANDO...', W / 2, H / 2, { align: 'center' });
      if (faltam <= 0) { estado = 'titulo'; tEstado = 0; }
      return;
    }
    if (estado === 'titulo') { desenharTitulo(dt); return; }
    desenharJogo();
    if (estado === 'intro') {
      caixaTexto(80, 52);
      F.draw(ctx, fase.nome, W / 2, 92, { align: 'center', cor: '#FFE27A', sombra: '#3A2410' });
      F.draw(ctx, 'CHEGUE ATE A CASINHA!', W / 2, 108, { align: 'center', cor: '#FFFFFF' });
      F.draw(ctx, 'ESTRELAS: ' + estrelasTotal, W / 2, 118, { align: 'center', cor: '#F3E6C8' });
    } else if (estado === 'pausa') {
      caixaTexto(92, 36);
      F.draw(ctx, 'PAUSA', W / 2, 100, { align: 'center', escala: 2, cor: '#FFE27A' });
      F.draw(ctx, 'START CONTINUA', W / 2, 116, { align: 'center', cor: '#F3E6C8' });
    } else if (estado === 'venceu') {
      caixaTexto(72, 70);
      F.draw(ctx, 'FASE COMPLETA!', W / 2, 82, { align: 'center', escala: 2, cor: '#FFE27A', sombra: '#3A2410' });
      F.draw(ctx, 'ESTRELAS ' + estrelasPegas + '/' + estrelasTotal, W / 2, 104, { align: 'center', cor: '#FFFFFF' });
      if (estrelasPegas === estrelasTotal) F.draw(ctx, 'PEGOU TODAS! PERFEITO!', W / 2, 116, { align: 'center', cor: '#7CFF9A' });
      F.draw(ctx, 'PONTOS ' + pontos, W / 2, 128, { align: 'center', cor: '#F3E6C8' });
    } else if (estado === 'fim' || estado === 'zerou') {
      caixaTexto(64, 92);
      if (estado === 'zerou') {
        F.draw(ctx, 'VOCE ZEROU!', W / 2, 76, { align: 'center', escala: 2, cor: '#7CFF9A', sombra: '#14361E' });
        F.draw(ctx, 'A MILA CHEGOU EM CASA', W / 2, 96, { align: 'center', cor: '#FFFFFF' });
      } else {
        F.draw(ctx, 'FIM DE JOGO', W / 2, 76, { align: 'center', escala: 2, cor: '#FF7A5C', sombra: '#3A1410' });
        F.draw(ctx, 'TENTE DE NOVO!', W / 2, 96, { align: 'center', cor: '#FFFFFF' });
      }
      F.draw(ctx, 'PONTOS ' + pontos, W / 2, 112, { align: 'center', cor: '#FFE27A' });
      F.draw(ctx, 'RECORDE ' + recorde, W / 2, 124, { align: 'center', cor: '#F3E6C8' });
      if (tEstado > 1 && Math.floor(tEstado * 2) % 2 === 0) F.draw(ctx, 'APERTE START', W / 2, 142, { align: 'center', cor: '#FFFFFF' });
    }
  }

  // ---------------- laço principal (passo fixo de 1/60 s) ----------------
  var acumulado = 0, anterior = 0;
  function laco(agora) {
    var dt = anterior ? Math.min(0.1, (agora - anterior) / 1000) : DT;
    anterior = agora;
    acumulado += dt;
    while (acumulado >= DT) {
      if (estado !== 'carregando' && estado !== 'titulo' && estado !== 'pausa') atualizar(DT);
      else tEstado += DT;
      acumulado -= DT;
    }
    desenhar(dt);
    requestAnimationFrame(laco);
  }
  requestAnimationFrame(laco);
})();
