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
    if (t < 0) return -1;
    var n = ANIM[a][1], f = Math.floor(t * ANIM[a][2]);
    return loop === false ? Math.min(f, n - 1) : f % n;
  }
  // desenha uma animação com o "pé" em (x, y)
  function spr(a, f, x, y, virar, alinhar, esc) {
    if (f < 0) return;
    var d = ANIM[a], im = IMG[d[0]], w = d[3], h = d[4], e = esc || 1;
    var dx = Math.round(x - w * e / 2), dy = Math.round(alinhar === 'centro' ? y - h * e / 2 : y - h * e);
    if (virar) {
      ctx.save(); ctx.translate(dx + w * e, dy); ctx.scale(-1, 1);
      ctx.drawImage(im, f * w, 0, w, h, 0, 0, w * e, h * e); ctx.restore();
    } else ctx.drawImage(im, f * w, 0, w, h, dx, dy, w * e, h * e);
  }

  // ---------------- peças do cenário (tileset 16x16) ----------------
  var GRAMA_E = [7, 3], GRAMA_M = [[8, 3], [9, 3]], GRAMA_D = [10, 3];
  var PAREDE_E = [[7, 4], [7, 5]], PAREDE_D = [[10, 4], [10, 5]];
  var RECHEIO = [[9, 4], [8, 5], [9, 5], [9, 5], [8, 4]];
  var CAIXA = [8, 7], TRONCO = [[4, 0], [5, 0]], MATO = [[8, 2], [9, 2]];
  function escolhe(lista, x, y) { return lista[(x * 7 + y * 13) % lista.length]; }

  // ---------------- fases ----------------
  function novaFase(largura, nome, clima) {
    var g = [];
    for (var y = 0; y < LINHAS; y++) { g.push([]); for (var x = 0; x < largura; x++) g[y].push(''); }
    return { g: g, w: largura, nome: nome, clima: clima || 'dia', ent: [], deco: [], casa: largura - 8, meta: 'CHEGUE ATE A CASINHA!' };
  }
  function chao(f, x0, x1, topo) { for (var x = x0; x <= x1; x++) for (var y = topo; y < LINHAS; y++) f.g[y][x] = '#'; }
  function tronco(f, x0, x1, y) { for (var x = x0; x <= x1; x++) f.g[y][x] = '='; }
  function caixa(f, x, y) { f.g[y][x] = 'B'; }
  function poe(f, tipo, x, y) { f.ent.push({ tipo: tipo, x: x, y: y }); }
  function deco(f, nome, x, y) { f.deco.push({ n: nome, x: x, y: y }); }
  // plataforma de tronco que se move: dx/dy = distância (em peças), vel = velocidade
  function movel(f, x, y, dx, dy, vel) { f.ent.push({ tipo: 'mov', x: x, y: y, dx: dx || 0, dy: dy || 0, vel: vel || 1 }); }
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
    var f = novaFase(160, 'FASE 3 - ENTARDECER', 'tarde');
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
  function fase4() {
    var f = novaFase(150, 'FASE 4 - NOITE NA FLORESTA', 'noite');
    chao(f, 0, 15, 12); chao(f, 18, 24, 11); movel(f, 29, 10, 3, 0, 0.9); chao(f, 35, 48, 12); chao(f, 39, 44, 10);
    caixa(f, 46, 11); chao(f, 51, 54, 10); chao(f, 57, 60, 9); chao(f, 63, 78, 12); tronco(f, 66, 68, 10); tronco(f, 71, 73, 8);
    chao(f, 81, 84, 11); movel(f, 88, 9, 0, 2, 0.8); chao(f, 92, 100, 8); chao(f, 101, 120, 12); chao(f, 104, 110, 10);
    chao(f, 123, 126, 10); chao(f, 129, 149, 12);
    deco(f, 'tree', 7, 12); deco(f, 'rock', 13, 12); deco(f, 'plant', 21, 11); deco(f, 'tree', 70, 12); deco(f, 'mushroom-red', 47, 12);
    deco(f, 'mushroom-brown', 98, 8); deco(f, 'tree', 114, 12); deco(f, 'rock', 133, 12); deco(f, 'plant', 59, 9);
    estrelas(f, 19, 22, 10); estrelas(f, 28, 30, 8); estrelas(f, 40, 43, 9); poe(f, 'star', 52, 9); poe(f, 'star', 58, 8);
    estrelas(f, 66, 68, 9); estrelas(f, 71, 73, 7); poe(f, 'star', 88, 5); estrelas(f, 94, 97, 7); estrelas(f, 105, 108, 9); poe(f, 'star', 124, 9);
    poe(f, 'slug', 10, 12); poe(f, 'slug', 46, 12); poe(f, 'slug', 76, 12); poe(f, 'slug', 98, 8); poe(f, 'slug', 116, 12); poe(f, 'slug', 140, 12);
    poe(f, 'piranha', 42, 10); poe(f, 'piranha', 59, 9); poe(f, 'piranha', 108, 10); poe(f, 'piranha', 125, 10);
    poe(f, 'bee', 33, 6); poe(f, 'bee', 70, 5); poe(f, 'bee', 135, 8);
    poe(f, 'carrot', 69, 9); poe(f, 'carrot', 112, 11); poe(f, 'chest', 65, 12);
    f.casa = 142;
    return f;
  }

  function fase5() {
    var f = novaFase(160, 'FASE 5 - PONTE DE TRONCOS');
    chao(f, 0, 10, 12); tronco(f, 13, 15, 11); tronco(f, 18, 20, 10); movel(f, 24, 10, 2, 0, 1.1); tronco(f, 29, 31, 10);
    chao(f, 34, 40, 12); tronco(f, 43, 45, 11); movel(f, 49, 9, 2.5, 0, 1); tronco(f, 54, 56, 9); tronco(f, 59, 61, 10);
    chao(f, 64, 72, 12); movel(f, 75, 10, 0, 1.5, 0.9); tronco(f, 79, 81, 8); tronco(f, 84, 86, 9); movel(f, 90, 10, 3, 0, 0.8);
    tronco(f, 96, 98, 10); chao(f, 101, 110, 12); tronco(f, 113, 115, 11); tronco(f, 118, 120, 9); tronco(f, 123, 125, 10);
    movel(f, 129, 10, 2.5, 0, 1.2); chao(f, 135, 159, 12);
    deco(f, 'tree', 4, 12); deco(f, 'plant', 37, 12); deco(f, 'tree', 68, 12); deco(f, 'rock', 106, 12); deco(f, 'tree', 141, 12);
    deco(f, 'mushroom-red', 9, 12); deco(f, 'mushroom-brown', 103, 12);
    estrelas(f, 13, 15, 10); estrelas(f, 18, 20, 9); estrelas(f, 22, 26, 8); estrelas(f, 29, 31, 9); estrelas(f, 43, 45, 10);
    estrelas(f, 47, 51, 7); estrelas(f, 54, 56, 8); poe(f, 'star', 75, 6); estrelas(f, 79, 81, 7); estrelas(f, 88, 92, 8);
    estrelas(f, 113, 115, 10); estrelas(f, 118, 120, 8); estrelas(f, 127, 131, 8);
    poe(f, 'slug', 38, 12); poe(f, 'slug', 70, 12); poe(f, 'slug', 108, 12); poe(f, 'slug', 145, 12);
    poe(f, 'bee', 33, 7); poe(f, 'bee', 58, 6); poe(f, 'bee', 83, 5); poe(f, 'bee', 100, 7); poe(f, 'bee', 122, 6);
    poe(f, 'piranha', 97, 10); poe(f, 'carrot', 66, 11); poe(f, 'carrot', 104, 11); poe(f, 'chest', 66, 12);
    f.casa = 152;
    return f;
  }

  function fase6() {
    var f = novaFase(150, 'FASE 6 - TEMPESTADE', 'chuva');
    chao(f, 0, 12, 12); chao(f, 15, 19, 10); chao(f, 22, 26, 11); chao(f, 29, 42, 12); caixa(f, 33, 11); caixa(f, 34, 11); caixa(f, 34, 10);
    tronco(f, 37, 39, 9); chao(f, 45, 48, 10); movel(f, 52, 9, 2, 0, 1); chao(f, 57, 70, 11); chao(f, 61, 66, 9);
    chao(f, 73, 76, 10); chao(f, 79, 82, 8); chao(f, 85, 100, 12); tronco(f, 88, 91, 10); tronco(f, 94, 97, 8);
    chao(f, 103, 106, 10); movel(f, 109, 9, 0, 2, 0.9); chao(f, 112, 120, 8); chao(f, 121, 135, 12); chao(f, 125, 130, 10);
    chao(f, 138, 149, 12);
    deco(f, 'tree', 5, 12); deco(f, 'rock', 31, 12); deco(f, 'tree', 63, 9); deco(f, 'plant', 87, 12); deco(f, 'tree', 127, 10);
    deco(f, 'mushroom-red', 17, 10); deco(f, 'rock', 140, 12);
    estrelas(f, 16, 18, 9); estrelas(f, 23, 25, 10); poe(f, 'star', 34, 9); estrelas(f, 37, 39, 8); estrelas(f, 46, 47, 9);
    estrelas(f, 51, 53, 7); estrelas(f, 62, 65, 8); poe(f, 'star', 74, 9); poe(f, 'star', 80, 7); estrelas(f, 89, 90, 9);
    estrelas(f, 95, 96, 7); poe(f, 'star', 109, 5); estrelas(f, 114, 118, 7); estrelas(f, 126, 129, 9);
    poe(f, 'slug', 9, 12); poe(f, 'slug', 40, 12); poe(f, 'slug', 68, 11); poe(f, 'slug', 64, 9); poe(f, 'slug', 98, 12);
    poe(f, 'slug', 118, 8); poe(f, 'slug', 133, 12); poe(f, 'slug', 145, 12);
    poe(f, 'piranha', 26, 11); poe(f, 'piranha', 81, 8); poe(f, 'piranha', 129, 10);
    poe(f, 'bee', 44, 6); poe(f, 'bee', 92, 5); poe(f, 'bee', 137, 8);
    poe(f, 'carrot', 63, 8); poe(f, 'carrot', 124, 11); poe(f, 'chest', 87, 12);
    f.casa = 143;
    return f;
  }

  function fase7() {
    var f = novaFase(140, 'FASE 7 - TORRE DE CAIXAS', 'tarde');
    chao(f, 0, 20, 12); caixa(f, 10, 11); caixa(f, 11, 11); caixa(f, 11, 10); caixa(f, 12, 11); caixa(f, 12, 10); caixa(f, 12, 9);
    tronco(f, 15, 18, 7); chao(f, 23, 30, 10); chao(f, 35, 50, 12); caixa(f, 40, 11); caixa(f, 40, 10); caixa(f, 41, 11);
    caixa(f, 41, 10); caixa(f, 41, 9); tronco(f, 44, 47, 8); chao(f, 53, 56, 10); movel(f, 59, 8, 0, 2, 0.8); tronco(f, 62, 65, 6);
    chao(f, 68, 80, 12); caixa(f, 72, 11); caixa(f, 73, 11); caixa(f, 73, 10); caixa(f, 74, 11); caixa(f, 74, 10); caixa(f, 74, 9);
    tronco(f, 77, 79, 8); chao(f, 83, 86, 10); chao(f, 89, 92, 8); chao(f, 95, 98, 10); movel(f, 102, 10, 2, 0, 1); chao(f, 107, 139, 12);
    caixa(f, 114, 11); caixa(f, 115, 11); caixa(f, 115, 10);
    deco(f, 'tree', 4, 12); deco(f, 'rock', 37, 12); deco(f, 'plant', 55, 10); deco(f, 'tree', 109, 12);
    estrelas(f, 15, 18, 6); estrelas(f, 24, 29, 9); poe(f, 'star', 41, 8); estrelas(f, 44, 47, 7); estrelas(f, 54, 55, 9);
    poe(f, 'star', 59, 3); estrelas(f, 62, 65, 5); poe(f, 'star', 74, 8); estrelas(f, 77, 79, 7); poe(f, 'star', 84, 9);
    poe(f, 'star', 90, 7); poe(f, 'star', 96, 9); estrelas(f, 100, 104, 8); poe(f, 'star', 115, 9);
    poe(f, 'slug', 6, 12); poe(f, 'slug', 27, 10); poe(f, 'slug', 47, 12); poe(f, 'slug', 70, 12); poe(f, 'slug', 120, 12);
    poe(f, 'slug', 126, 12); poe(f, 'piranha', 30, 10); poe(f, 'piranha', 92, 8); poe(f, 'piranha', 55, 10);
    poe(f, 'bee', 37, 6); poe(f, 'bee', 66, 9); poe(f, 'bee', 87, 5); poe(f, 'bee', 124, 8);
    poe(f, 'carrot', 46, 7); poe(f, 'carrot', 110, 11); poe(f, 'chest', 70, 12);
    f.casa = 132;
    return f;
  }

  function fase8() {
    var f = novaFase(64, 'FASE 8 - NINHO DA RAINHA', 'noite');
    chao(f, 0, 63, 12); tronco(f, 14, 17, 9); tronco(f, 30, 33, 9); tronco(f, 46, 49, 9);
    deco(f, 'tree', 3, 12); deco(f, 'tree', 24, 12); deco(f, 'tree', 40, 12); deco(f, 'rock', 52, 12); deco(f, 'plant', 10, 12);
    estrelas(f, 14, 17, 8); estrelas(f, 30, 33, 8); estrelas(f, 46, 49, 8);
    poe(f, 'carrot', 5, 11); poe(f, 'rainha', 12, 4);
    f.casa = 60; f.parede = 56; f.meta = 'DERROTE A RAINHA ABELHA!';
    return f;
  }
  var FASES = [fase1, fase2, fase3, fase4, fase5, fase6, fase7, fase8];
  window.__fqFases = FASES; // usado só nos testes

  // ---------------- estado ----------------
  var fase, nFase = 0, estado = 'carregando', tEstado = 0, camX = 0;
  var p, inimigos, itens, efeitos, bolas, baus, plats, chefe = null, raio = 0, gotas = [];
  var vidas = 3, pontos = 0, estrelasPegas = 0, estrelasTotal = 0, recorde = 0;
  var progresso = 0; // última fase alcançada (para CONTINUAR)
  try { recorde = +localStorage.getItem('gab3d-forest-recorde') || 0; progresso = +localStorage.getItem('gab3d-forest-fase') || 0; } catch (e) {}
  progresso = Math.max(0, Math.min(7, progresso));

  function solido(tx, ty) {
    if (tx < 0 || tx >= fase.w) return true;
    if (chefe && chefe.vivo && fase.parede && tx >= fase.parede) return true;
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
    inimigos = []; itens = []; efeitos = []; bolas = []; baus = []; plats = []; chefe = null;
    if (n > progresso) { progresso = n; try { localStorage.setItem('gab3d-forest-fase', n); } catch (e) {} }
    estrelasPegas = 0; estrelasTotal = 0;
    fase.ent.forEach(function (e) {
      var x = e.x * T + 8, y = e.y * T;
      if (e.tipo === 'slug') inimigos.push({ tipo: 'slug', x: x, y: y, vx: 0, vy: 0, dir: -1, t: Math.random(), vivo: true, w: 18, h: 10 });
      else if (e.tipo === 'bee') inimigos.push({ tipo: 'bee', ox: x, oy: y, x: x, y: y, t: Math.random() * 6.28, vivo: true, w: 14, h: 14 });
      else if (e.tipo === 'piranha') inimigos.push({ tipo: 'piranha', x: x, y: y, t: 0, timer: 1 + Math.random(), atac: -1, vivo: true, w: 16, h: 24, cuspiu: false });
      else if (e.tipo === 'star') { itens.push({ tipo: 'star', x: x, y: y + 8, t: x * 0.05, pego: false }); estrelasTotal++; }
      else if (e.tipo === 'carrot') itens.push({ tipo: 'carrot', x: x, y: y + 8, t: x * 0.05, pego: false });
      else if (e.tipo === 'chest') baus.push({ x: x, y: y, aberto: false });
      else if (e.tipo === 'mov') plats.push({ bx: x, by: y, x: x, y: y, dx: e.dx * T, dy: e.dy * T, vel: e.vel, t: 0 });
      else if (e.tipo === 'rainha') { chefe = { tipo: 'rainha', x: x, y: y, cx: x, hp: 3, inv: 0, modo: 'voo', timer: 2.5, t: 0, vivo: true, w: 40, h: 34 }; inimigos.push(chefe); }
    });
    novaVida({ x: 2 * T + 8, y: 12 * T });
    camX = 0;
  }
  function novaVida(pt) {
    p = { x: pt.x, y: pt.y, vx: 0, vy: 0, chao: false, plat: null, coyote: 0, buffer: 0, inv: 1.2, dor: 0, virado: false,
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
    if (estado === 'titulo' && tEstado > 0.3) {
      if (b === 'start' || b === 'a') { comecar(progresso); return; }
      if (b === 'select' && progresso > 0) { comecar(0); return; }
    }
    if (estado === 'fim' && tEstado > 1 && (b === 'start' || b === 'a')) { comecar(nFase); return; }
    if (estado === 'fim' && tEstado > 1 && b === 'select') { estado = 'titulo'; tEstado = 0; return; }
    if (estado === 'zerou' && tEstado > 1 && (b === 'start' || b === 'a')) { estado = 'titulo'; tEstado = 0; return; }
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

  function comecar(n) {
    vidas = 3; pontos = 0;
    carregarFase(n || 0);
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

    atualizarPlataformas(dt);
    atualizarJogadora(dt);
    atualizarInimigos(dt);
    atualizarClima(dt);
    animarItens(dt);
    efeitos = efeitos.filter(function (e) { e.t += dt; return e.t < (e.tipo === 'aviso' ? 3 : 0.45); });

    // câmera segue a Mila
    var alvo = Math.max(0, Math.min(fase.w * T - W, p.x - W * 0.42));
    camX += (alvo - camX) * Math.min(1, dt * 8);
  }

  function atualizarPlataformas(dt) {
    plats.forEach(function (pl) {
      pl.t += dt;
      var nx = pl.bx + Math.sin(pl.t * pl.vel) * pl.dx, ny = pl.by + Math.sin(pl.t * pl.vel) * pl.dy;
      var mx = nx - pl.x, my = ny - pl.y;
      pl.x = nx; pl.y = ny;
      if (p.plat === pl && estado !== 'morreu') { moverX(p, mx, 5, 20); p.y += my; }
    });
  }

  var tTrovao = 4;
  function atualizarClima(dt) {
    raio = Math.max(0, raio - dt * 3);
    if (fase.clima !== 'chuva') return;
    tTrovao -= dt;
    if (tTrovao <= 0) { tTrovao = 5 + Math.random() * 5; raio = 1; setTimeout(function () { SOM.beep(55, 0.7, 'sawtooth', 0.06, -20); }, 250); }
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
    var yAntes = p.y;
    var r = moverY(p, p.vy * dt, 5, 20);
    p.chao = r === 'chao' && p.vy >= 0;
    if (r) p.vy = 0;
    // plataformas que se movem (dá para subir por baixo, como os troncos)
    p.plat = null;
    if (p.vy >= 0) {
      plats.forEach(function (pl) {
        if (p.x + 5 > pl.x - 24 && p.x - 5 < pl.x + 24 && yAntes <= pl.y + 2 && p.y >= pl.y - 0.5) {
          p.y = pl.y; p.vy = 0; p.chao = true; p.plat = pl;
        }
      });
    }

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
      } else if (e.tipo === 'rainha') {
        atualizarRainha(e, dt);
        return;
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

  function atualizarRainha(e, dt) {
    e.inv = Math.max(0, e.inv - dt);
    var raiva = 3 - e.hp; // fica mais rápida a cada golpe
    if (e.modo === 'voo') {
      // voa por cima da tela, acompanhando a Mila de longe
      e.cx += (Math.max(10 * T, Math.min((fase.parede - 6) * T, p.x)) - e.cx) * Math.min(1, dt * 0.9);
      e.x = e.cx + Math.sin(e.t * (0.8 + raiva * 0.25)) * 95;
      e.y = 72 + Math.sin(e.t * 2.4) * 8;
      e.dir = Math.cos(e.t * (0.8 + raiva * 0.25)) > 0 ? 1 : -1;
      e.timer -= dt;
      if (e.timer <= 0 && estado === 'jogo') { e.modo = 'mergulho'; e.alvo = p.x; SOM.beep(880, 0.3, 'square', 0.05, -500); }
    } else if (e.modo === 'mergulho') {
      e.dir = e.alvo > e.x ? 1 : -1;
      e.x += Math.max(-200, Math.min(200, (e.alvo - e.x) * 3)) * dt;
      e.y += (150 + raiva * 30) * dt;
      if (e.y >= 176) { e.y = 176; e.modo = 'chao'; e.timer = 0.9 - raiva * 0.15; SOM.beep(90, 0.15, 'square', 0.07); }
    } else if (e.modo === 'chao') {
      e.timer -= dt;
      if (e.timer <= 0) e.modo = 'sobe';
    } else if (e.modo === 'sobe') {
      e.y -= 95 * dt;
      if (e.y <= 72) {
        e.y = 72; e.modo = 'voo'; e.timer = 2.6 - raiva * 0.5;
        e.cx = e.x; e.t = 0;
      }
    }
    if (estado !== 'jogo' || e.inv > 0) return;
    var topo = e.y - e.h / 2, base = e.y + e.h / 2;
    if (p.x + 5 > e.x - e.w / 2 && p.x - 5 < e.x + e.w / 2 && p.y > topo && p.y - 20 < base) {
      if (p.vy > 0 && p.y - p.vy * DT <= topo + 8) {
        e.hp--; e.inv = 1.4; p.vy = -300; pontos += 500;
        somPisao(); efeitos.push({ tipo: 'texto', txt: '500', x: e.x, y: topo - 8, t: 0 });
        if (e.hp <= 0) {
          e.vivo = false; pontos += 2000;
          for (var i = 0; i < 4; i++) efeitos.push({ tipo: 'poof', x: e.x + (i % 2 ? 14 : -14), y: e.y + (i < 2 ? -12 : 12), t: -i * 0.12 });
          efeitos.push({ tipo: 'aviso', txt: 'A RAINHA FOI DERROTADA!', t: 0 });
          // as abelhinhas vão embora junto
          inimigos.forEach(function (o) { if (o.vivo && o.tipo === 'bee') { o.vivo = false; efeitos.push({ tipo: 'poof', x: o.x, y: o.y, t: 0 }); } });
          SOM.melodia([523, 659, 784, 1047, 1319, 1568], 100);
        } else {
          // chama uma abelhinha para ajudar
          inimigos.push({ tipo: 'bee', ox: e.x, oy: 90, x: e.x, y: 90, t: 0, vivo: true, w: 14, h: 14 });
          e.modo = 'sobe';
        }
      } else perderVida(false, e.x);
    }
  }

  function animarItens(dt) {
    if (!itens) return;
    itens.forEach(function (it) { it.t += dt * 3; it.yy = it.y + Math.sin(it.t) * 2 - 8; });
  }

  function fimDeJogo(tipo) {
    estado = tipo; tEstado = 0;
    if (pontos > recorde) { recorde = pontos; try { localStorage.setItem('gab3d-forest-recorde', recorde); } catch (e) {} }
    if (tipo === 'zerou') { progresso = 0; try { localStorage.setItem('gab3d-forest-fase', 0); } catch (e) {} }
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
    // plataformas que se movem
    plats.forEach(function (pl) {
      var px = Math.round(pl.x - 24 - cx), py = Math.round(pl.y);
      peca(TRONCO[0], px, py); peca(TRONCO[1], px + 16, py); peca(TRONCO[0], px + 32, py);
    });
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
      else if (e.tipo === 'rainha') {
        if (e.inv > 0 && Math.floor(e.inv * 16) % 2) return;
        if (e.modo === 'mergulho') { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(Math.round(e.x - 16 - cx), 190, 32, 3); }
        spr('bee', quadro('bee', e.t * 1.4), e.x - cx, e.y, e.dir > 0, 'centro', 2);
        // coroa da rainha (pixel art desenhada no código)
        var cxr = Math.round(e.x - cx), cyr = Math.round(e.y - 34);
        ctx.fillStyle = '#7A4A10'; ctx.fillRect(cxr - 8, cyr + 3, 16, 5);
        ctx.fillStyle = '#FFD23C'; ctx.fillRect(cxr - 7, cyr + 4, 14, 3);
        ctx.fillRect(cxr - 7, cyr, 2, 4); ctx.fillRect(cxr - 1, cyr - 2, 2, 6); ctx.fillRect(cxr + 5, cyr, 2, 4);
        ctx.fillStyle = '#FF4D6D'; ctx.fillRect(cxr - 1, cyr + 4, 2, 2);
      }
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
      else if (e.tipo === 'aviso' && Math.floor(e.t * 4) % 2 === 0) F.draw(ctx, e.txt, W / 2, 60, { align: 'center', cor: '#FFE27A', sombra: '#3A2410' });
    });
    clima(cx);
    hud();
  }

  function clima(cx) {
    if (fase.clima === 'tarde') {
      ctx.fillStyle = 'rgba(255,110,40,0.16)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(70,20,90,0.14)'; ctx.fillRect(0, 0, W, H);
    } else if (fase.clima === 'noite') {
      // escuro em volta, com uma luz suave perto da Mila
      var lx = p.x - cx, ly = p.y - 14;
      var gr = ctx.createRadialGradient(lx, ly, 24, lx, ly, 150);
      gr.addColorStop(0, 'rgba(10,16,52,0.3)'); gr.addColorStop(1, 'rgba(4,6,28,0.84)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      // vaga-lumes
      for (var i = 0; i < 14; i++) {
        var vx = ((i * 97 + 40) - cx * 0.6) % (W + 40); if (vx < 0) vx += W + 40;
        var vy = 40 + (i * 53) % 120 + Math.sin(relogio * 1.5 + i) * 6;
        if (Math.sin(relogio * 3 + i * 1.7) > 0.2) { ctx.fillStyle = '#E8FF8A'; ctx.fillRect(Math.round(vx - 20), Math.round(vy), 2, 2); }
      }
    } else if (fase.clima === 'chuva') {
      ctx.fillStyle = 'rgba(40,60,90,0.3)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(190,210,255,0.55)';
      for (var j = 0; j < 70; j++) {
        var gx = (j * 37 + relogio * 60 - cx * 0.3) % W, gy = (j * 71 + relogio * 320) % (H + 20) - 10;
        if (gx < 0) gx += W;
        ctx.fillRect(Math.round(gx), Math.round(gy), 1, 5);
      }
    }
    if (raio > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (raio * 0.6) + ')'; ctx.fillRect(0, 0, W, H); }
  }

  function hud() {
    var im = IMG.hud;
    if (im.width) ctx.drawImage(im, 0, (3 - Math.max(0, vidas)) * 11, 56, 11, 6, 6, 56, 11);
    F.draw(ctx, estrelasPegas + '/' + estrelasTotal, 66, 9, { cor: '#FFE27A', sombra: '#3A2410' });
    F.draw(ctx, String(pontos), W - 6, 9, { align: 'right', cor: '#FFFFFF', sombra: '#3A2410' });
    if (chefe && chefe.vivo) {
      F.draw(ctx, 'RAINHA', W / 2 - 30, 22, { cor: '#FFE27A', sombra: '#3A2410' });
      for (var i = 0; i < 3; i++) { ctx.fillStyle = '#3A2410'; ctx.fillRect(W / 2 + i * 12, 21, 10, 7); ctx.fillStyle = i < chefe.hp ? '#FF4D6D' : '#5A3A20'; ctx.fillRect(W / 2 + 1 + i * 12, 22, 8, 5); }
    }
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
    if (Math.floor(tTitulo * 2) % 2 === 0) F.draw(ctx, 'APERTE START', W / 2, 156, { align: 'center', escala: 2, cor: '#FFFFFF', sombra: '#3A2410' });
    if (progresso > 0) F.draw(ctx, 'CONTINUA DA FASE ' + (progresso + 1) + ' - SELECT: NOVO JOGO', W / 2, 172, { align: 'center', cor: '#FFE27A', sombra: '#3A2410' });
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
      F.draw(ctx, fase.meta, W / 2, 108, { align: 'center', cor: '#FFFFFF' });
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
        F.draw(ctx, 'A FLORESTA ESTA SALVA!', W / 2, 96, { align: 'center', cor: '#FFFFFF' });
      } else {
        F.draw(ctx, 'FIM DE JOGO', W / 2, 76, { align: 'center', escala: 2, cor: '#FF7A5C', sombra: '#3A1410' });
        F.draw(ctx, 'TENTE DE NOVO!', W / 2, 96, { align: 'center', cor: '#FFFFFF' });
      }
      F.draw(ctx, 'PONTOS ' + pontos, W / 2, 112, { align: 'center', cor: '#FFE27A' });
      F.draw(ctx, 'RECORDE ' + recorde, W / 2, 124, { align: 'center', cor: '#F3E6C8' });
      if (tEstado > 1 && Math.floor(tEstado * 2) % 2 === 0) F.draw(ctx, estado === 'fim' ? 'START: TENTAR A FASE ' + (nFase + 1) + ' DE NOVO' : 'APERTE START', W / 2, 142, { align: 'center', cor: '#FFFFFF' });
    }
  }

  // ---------------- laço principal (passo fixo de 1/60 s) ----------------
  var acumulado = 0, anterior = 0, relogio = 0;
  window.__fqTeste = function (n) { comecar(n); }; // usado só nos testes
  window.__fqInfo = function () { return { chefe: chefe, camX: camX, px: p && p.x, estado: estado }; };
  function laco(agora) {
    var dt = anterior ? Math.min(0.1, (agora - anterior) / 1000) : DT;
    anterior = agora;
    acumulado += dt; relogio += dt;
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
