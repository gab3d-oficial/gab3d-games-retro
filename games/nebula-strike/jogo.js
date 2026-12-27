/* =========================================================
   Nebula Strike — jogo de nave 16 bits da Gab 3D (tiro vertical)
   Código: Gab 3D (original).
   Arte: "Legacy Collection / Warped" de Luis Zuno (@ansimuz) — CC0.

   Controles: direcional move · A atira (segure) · B bomba · START pausa
   ========================================================= */
(function () {
  'use strict';
  var IN = window.GabInput, SOM = window.GabAudio, F = window.GabFont;
  var tela = document.getElementById('tela');
  var ctx = tela.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  var W = 256, H = 224, DT = 1 / 60;

  // ---------------- imagens ----------------
  var NOMES = ['ship-01-red', 'thrust-ship-01', 'enemy-01', 'enemy-02', 'enemy-03', 'alien-flyer', 'enemy-explosion',
    'boss', 'cannon-left', 'cannon-right', 'rays', 'bossbolt', 'tracer', 'bolt', 'crossed', 'gem-yellow', 'gem-green',
    'gem-pink', 'explosion-a', 'explosion-b', 'large-01', 'large-02', 'small-1', 'small-4', 'small-5', 'stage-back',
    'stage-props', 'asteroid-field', 'station-tunnel', 'planet-large', 'red-back', 'red-stars', 'red-big-planet',
    'red-ring-planet', 'blue-back', 'blue-with-stars', 'flying-eye', 'fire-skull', 'fire-skull-boss'];
  var IMG = {}, faltam = NOMES.length;
  NOMES.forEach(function (n) {
    var im = new Image();
    im.onload = im.onerror = function () { faltam--; };
    im.src = 'img/' + n + '.png';
    IMG[n] = im;
  });
  // folhas: [imagem, largura, altura, quadros, fps]
  var FOLHA = {
    nave: ['ship-01-red', 48, 48, 5, 0], fogo: ['thrust-ship-01', 16, 10, 2, 12],
    drone: ['enemy-01', 48, 48, 5, 10], inseto: ['enemy-02', 48, 48, 4, 10], tanque: ['enemy-03', 48, 48, 4, 10],
    vespa: ['alien-flyer', 83, 64, 8, 12], expl: ['enemy-explosion', 80, 80, 7, 14], explP: ['explosion-a', 32, 32, 8, 16],
    explM: ['explosion-b', 64, 64, 8, 16], forte: ['boss', 192, 144, 5, 0], raio: ['rays', 64, 224, 11, 14],
    bala: ['bossbolt', 8, 8, 2, 12], tiro: ['tracer', 10, 4, 2, 14], bolt: ['bolt', 48, 32, 4, 14],
    olho: ['flying-eye', 48, 48, 8, 12], caveira: ['fire-skull', 54, 70, 4, 8], caveirao: ['fire-skull-boss', 96, 112, 8, 10],
    gemaA: ['gem-yellow', 12, 12, 7, 10], gemaV: ['gem-green', 12, 12, 7, 10], gemaR: ['gem-pink', 12, 12, 7, 10]
  };
  function quadro(nome, t, loop) {
    var f = FOLHA[nome], q = Math.floor(t * f[4]);
    return loop === false ? Math.min(q, f[3] - 1) : q % f[3];
  }
  function desenha(nome, q, x, y, esc, rot) {
    var f = FOLHA[nome], im = IMG[f[0]], w = f[1], h = f[2], e = esc || 1;
    if (!im.width) return;
    if (rot) {
      ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot);
      ctx.drawImage(im, q * w, 0, w, h, -w * e / 2, -h * e / 2, w * e, h * e); ctx.restore();
    } else ctx.drawImage(im, q * w, 0, w, h, Math.round(x - w * e / 2), Math.round(y - h * e / 2), w * e, h * e);
  }
  function imagem(nome, x, y, esc, rot) {
    var im = IMG[nome]; if (!im.width) return;
    var e = esc || 1;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (rot) ctx.rotate(rot);
    ctx.drawImage(im, -im.width * e / 2, -im.height * e / 2, im.width * e, im.height * e); ctx.restore();
  }

  // ---------------- estado ----------------
  var estado = 'carregando', tEstado = 0, relogio = 0;
  var p, tiros, inimigos, balas, itens, efeitos, chefe, fase, nFase = 0, tFase = 0, evento = 0, rolagem = 0;
  var vidas = 3, pontos = 0, flash = 0, tremor = 0;
  var recorde = 0, progresso = 0;
  try { recorde = +localStorage.getItem('gab3d-nebula-recorde') || 0; progresso = +localStorage.getItem('gab3d-nebula-fase') || 0; } catch (e) {}
  progresso = Math.max(0, Math.min(5, progresso));

  function novaNave() {
    p = { x: W / 2, y: H - 30, inv: 2.5, poder: p ? Math.max(1, p.poder - 1) : 1, bombas: p ? Math.max(2, p.bombas) : 2,
      tiroT: 0, banco: 0, vivo: true };
  }

  // ---------------- fases (roteiro de ondas) ----------------
  // cada evento: [segundo, função]
  function linha(tipo, n, y0, vel, opc) {
    return function () {
      for (var i = 0; i < n; i++) cria(tipo, 30 + i * (W - 60) / Math.max(1, n - 1), y0 - (opc && opc.escada ? i * 14 : 0), { mov: 'desce', vy: vel, amp: opc && opc.amp || 0, item: opc && opc.item && i === n - 1 });
    };
  }
  function cobra(tipo, n, lado, opc) {
    return function () {
      for (var i = 0; i < n; i++) cria(tipo, lado < 0 ? 50 : W - 50, -20 - i * 26, { mov: 'cobra', vy: 46, fase: i * 0.5, lado: lado, item: opc && opc.item && i === n - 1 });
    };
  }
  function para(tipo, xs, opc) {
    return function () {
      xs.forEach(function (x, i) { cria(tipo, x, -24 - i * 10, { mov: 'para', parada: 40 + (i % 2) * 18, espera: 2 + i * 0.3, item: opc && opc.item && i === xs.length - 1 }); });
    };
  }
  function rochas(n, grandes) {
    return function () {
      for (var i = 0; i < n; i++) {
        var g = grandes && Math.random() < 0.4;
        cria(g ? 'rochaG' : 'rochaP', 20 + Math.random() * (W - 40), -20 - Math.random() * 60, { mov: 'rocha', vx: (Math.random() - 0.5) * 30, vy: 30 + Math.random() * 30 });
      }
    };
  }
  function caveiras(n) {
    return function () { for (var i = 0; i < n; i++) cria('caveira', 30 + Math.random() * (W - 60), -30 - i * 30, { mov: 'persegue', vy: 40 }); };
  }
  var FASES = [
    { nome: 'FASE 1 - NEBULOSA', fundo: 'nebulosa', chefe: 'vespa', ondas: [
      [1, linha('drone', 5, -20, 34, { amp: 12 })], [4, cobra('inseto', 6, -1)], [7, cobra('inseto', 6, 1, { item: true })],
      [10, linha('drone', 5, -20, 38, { amp: 20, escada: true })], [13, para('drone', [60, 128, 196])], [16, cobra('inseto', 8, -1)],
      [19, linha('drone', 6, -20, 40, { amp: 16, item: true })], [22, para('tanque', [80, 176])], [25, cobra('inseto', 6, 1)],
      [27, cobra('inseto', 6, -1)], [30, linha('drone', 5, -20, 44, { amp: 24 })], [33, para('tanque', [128], { item: true })],
      [36, linha('drone', 6, -20, 46, { amp: 18, escada: true })]] },
    { nome: 'FASE 2 - CINTURAO DE ASTEROIDES', fundo: 'asteroides', chefe: 'rocha', ondas: [
      [1, rochas(4, false)], [3, linha('drone', 5, -20, 40, { amp: 14 })], [6, rochas(5, true)], [8, cobra('inseto', 7, 1, { item: true })],
      [11, rochas(6, true)], [13, para('tanque', [64, 192])], [16, rochas(5, true)], [18, cobra('inseto', 7, -1)],
      [21, linha('drone', 6, -20, 46, { amp: 20, item: true })], [23, rochas(7, true)], [26, para('drone', [40, 100, 156, 216])],
      [29, rochas(6, true)], [31, cobra('inseto', 8, 1)], [33, para('tanque', [96, 160], { item: true })], [36, rochas(8, true)]] },
    { nome: 'FASE 3 - ESTACAO ORBITAL', fundo: 'estacao', chefe: 'olhao', ondas: [
      [1, linha('drone', 6, -20, 44, { amp: 16 })], [4, para('tanque', [70, 186])], [7, cobra('inseto', 8, -1, { item: true })],
      [9, cobra('inseto', 8, 1)], [12, para('drone', [40, 90, 166, 216])], [14, linha('tanque', 3, -20, 30, {})],
      [18, cobra('inseto', 8, -1)], [20, linha('drone', 6, -20, 50, { amp: 22, escada: true, item: true })], [23, para('tanque', [64, 128, 192])],
      [27, cobra('inseto', 10, 1)], [29, cobra('inseto', 10, -1)], [32, linha('drone', 7, -20, 50, { amp: 20 })],
      [35, para('tanque', [96, 160], { item: true })], [38, linha('drone', 7, -20, 54, { amp: 26, escada: true })]] },
    { nome: 'FASE 4 - NEBULOSA VERMELHA', fundo: 'vermelha', chefe: 'caveirao', ondas: [
      [1, linha('olho', 6, -20, 40, { amp: 18 })], [4, cobra('inseto', 8, 1)], [6, para('olho', [50, 110, 146, 206])],
      [9, linha('drone', 6, -20, 46, { amp: 20, item: true })], [12, caveiras(3)], [15, cobra('olho', 7, -1)],
      [18, para('tanque', [64, 128, 192])], [21, caveiras(4)], [24, linha('olho', 7, -20, 50, { amp: 24, escada: true, item: true })],
      [27, cobra('inseto', 10, 1)], [29, cobra('inseto', 10, -1)], [32, caveiras(5)], [35, para('tanque', [96, 160], { item: true })],
      [38, linha('olho', 7, -20, 54, { amp: 26 })]] },
    { nome: 'FASE 5 - VORTICE AZUL', fundo: 'vortice', chefe: 'vespa', forca: 1.35, ondas: [
      [1, rochas(5, true)], [3, cobra('olho', 8, 1)], [6, caveiras(4)], [8, para('tanque', [50, 128, 206], { item: true })],
      [11, rochas(6, true)], [13, linha('drone', 7, -20, 52, { amp: 24, escada: true })], [16, cobra('inseto', 10, -1)],
      [18, cobra('olho', 8, 1, { item: true })], [21, caveiras(5)], [24, rochas(7, true)], [26, para('olho', [40, 90, 166, 216])],
      [29, linha('tanque', 3, -20, 34, {})], [32, cobra('inseto', 10, 1)], [34, caveiras(6)], [37, para('tanque', [80, 176], { item: true })]] },
    { nome: 'FASE 6 - NUCLEO DA ESTACAO', fundo: 'nucleo', chefe: 'forte', forca: 1.15, ondas: [
      [1, linha('drone', 7, -20, 50, { amp: 20 })], [3, cobra('olho', 8, -1)], [5, cobra('olho', 8, 1)], [8, para('tanque', [50, 128, 206])],
      [11, caveiras(5)], [13, linha('olho', 7, -20, 54, { amp: 26, escada: true, item: true })], [16, cobra('inseto', 12, -1)],
      [18, cobra('inseto', 12, 1)], [21, para('tanque', [40, 100, 156, 216], { item: true })], [24, caveiras(6)],
      [27, linha('drone', 8, -20, 56, { amp: 28, escada: true })], [30, para('olho', [40, 80, 128, 176, 216])], [33, caveiras(6)],
      [36, para('tanque', [96, 160], { item: true })], [39, linha('olho', 8, -20, 58, { amp: 28 })]] }
  ];

  var TIPOS = {
    drone: { hp: 3, pts: 100, r: 12, tiro: 'mira', cad: 2.6 },
    inseto: { hp: 2, pts: 150, r: 11, tiro: null },
    tanque: { hp: 14, pts: 400, r: 16, tiro: 'leque', cad: 1.8 },
    rochaP: { hp: 4, pts: 50, r: 12, tiro: null },
    rochaG: { hp: 12, pts: 200, r: 22, tiro: null },
    olho: { hp: 4, pts: 200, r: 12, tiro: 'mira', cad: 2.2 },
    caveira: { hp: 6, pts: 250, r: 14, tiro: null }
  };
  function cria(tipo, x, y, opc) {
    var T = TIPOS[tipo];
    var e = { tipo: tipo, x: x, y: y, x0: x, t: 0, hp: T.hp, r: T.r, vivo: true, dano: 0, tiroT: 1 + Math.random() * (T.cad || 2), rot: Math.random() * 6, img: tipo === 'rochaG' ? (Math.random() < 0.5 ? 'large-01' : 'large-02') : ['small-1', 'small-4', 'small-5'][Math.floor(Math.random() * 3)] };
    for (var k in opc) e[k] = opc[k];
    inimigos.push(e);
    return e;
  }

  function carregarFase(n) {
    nFase = n; fase = FASES[n]; tFase = 0; evento = 0; rolagem = 0;
    tiros = []; inimigos = []; balas = []; itens = []; efeitos = []; chefe = null;
    if (n > progresso) { progresso = n; try { localStorage.setItem('gab3d-nebula-fase', n); } catch (e) {} }
  }
  function comecar(n) {
    vidas = 3; pontos = 0; p = null; novaNave(); carregarFase(n || 0);
    estado = 'intro'; tEstado = 0;
    SOM.melodia([392, 523, 659, 784], 90);
  }

  // ---------------- controles ----------------
  IN.on('press', function (b) {
    if (estado === 'titulo' && tEstado > 0.3) {
      if (b === 'start' || b === 'a') { comecar(progresso); return; }
      if (b === 'select' && progresso > 0) { comecar(0); return; }
    }
    if (estado === 'fim' && tEstado > 1 && (b === 'start' || b === 'a')) { comecar(nFase); return; }
    if ((estado === 'fim' && b === 'select') || (estado === 'zerou' && (b === 'start' || b === 'a'))) { if (tEstado > 1) { estado = 'titulo'; tEstado = 0; } return; }
    if (b === 'start' && (estado === 'jogo' || estado === 'pausa')) { estado = estado === 'pausa' ? 'jogo' : 'pausa'; SOM.beep(estado === 'pausa' ? 330 : 523, 0.06); return; }
    if (estado === 'jogo' && b === 'b') bomba();
  });
  IN.onPause(function () { if (estado === 'jogo') estado = 'pausa'; });

  // ---------------- sons ----------------
  function somTiro() { SOM.beep(880, 0.04, 'square', 0.025, -300); }
  function somExplosao(g) { SOM.beep(g ? 70 : 110, g ? 0.5 : 0.2, 'sawtooth', g ? 0.08 : 0.05, -60); }
  function somItem() { SOM.melodia([784, 988, 1319], 55); }
  var MUSICA = [[330, 165], [0, 0], [392, 0], [0, 165], [440, 0], [0, 0], [392, 196], [330, 0],
    [294, 147], [0, 0], [330, 0], [0, 147], [392, 0], [0, 0], [330, 220], [0, 0]];
  var passo = 0;
  setInterval(function () {
    if (estado !== 'jogo') return;
    var n = MUSICA[passo % MUSICA.length];
    if (n[0]) SOM.beep(n[0] * (chefe ? 1.06 : 1), 0.1, 'square', 0.016);
    if (n[1]) SOM.beep(n[1], 0.16, 'triangle', 0.05);
    passo++;
  }, chefe ? 120 : 140);

  // ---------------- ações ----------------
  function bomba() {
    if (p.bombas <= 0 || !p.vivo) return;
    p.bombas--; flash = 0.6; tremor = 0.4; p.inv = Math.max(p.inv, 1.2);
    balas.forEach(function (b) { efeitos.push({ tipo: 'explP', x: b.x, y: b.y, t: 0 }); });
    balas = [];
    inimigos.forEach(function (e) { if (e.vivo && e.y > -10) acertar(e, 30); });
    if (chefe && chefe.vivo) danoChefe(25, chefe.x, chefe.y);
    SOM.beep(60, 0.8, 'sawtooth', 0.09, -30); SOM.beep(200, 0.5, 'square', 0.04, -150);
  }
  function atirar() {
    var x = p.x, y = p.y - 16;
    function t(dx, vx, tipo, dano) { tiros.push({ x: x + dx, y: y, vx: vx, vy: -300, tipo: tipo, dano: dano, t: 0 }); }
    if (p.poder >= 4) { t(0, 0, 'bolt', 3); t(-8, -70, 'tiro', 1); t(8, 70, 'tiro', 1); }
    else if (p.poder === 3) { t(-5, 0, 'tiro', 1.2); t(5, 0, 'tiro', 1.2); t(-8, -80, 'tiro', 1); t(8, 80, 'tiro', 1); }
    else if (p.poder === 2) { t(-5, 0, 'tiro', 1.2); t(5, 0, 'tiro', 1.2); }
    else t(0, 0, 'tiro', 1.5);
    somTiro();
  }
  function balaInimiga(x, y, ang, vel) {
    vel *= 1 + (((fase && fase.forca) || 1) - 1) * 0.4; // fases finais: tiros um pouco mais rápidos
    balas.push({ x: x, y: y, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, t: 0 });
  }
  function mira(x, y) { return Math.atan2(p.y - y, p.x - x); }

  function acertar(e, dano) {
    e.hp -= dano; e.dano = 0.08;
    if (e.hp <= 0 && e.vivo) {
      e.vivo = false; pontos += TIPOS[e.tipo].pts;
      efeitos.push({ tipo: e.tipo === 'tanque' || e.tipo === 'rochaG' ? 'expl' : 'explM', x: e.x, y: e.y, t: 0 });
      somExplosao(e.tipo === 'tanque' || e.tipo === 'rochaG');
      if (e.item || Math.random() < 0.05) {
        var r = Math.random(), tipo = r < 0.6 ? 'gemaA' : (r < 0.8 ? 'gemaR' : 'gemaV');
        itens.push({ tipo: tipo, x: e.x, y: e.y, t: 0 });
      }
      if (e.tipo === 'rochaG') for (var i = 0; i < 2; i++) cria('rochaP', e.x, e.y, { mov: 'rocha', vx: (i ? 1 : -1) * 35, vy: 40 });
    }
  }

  function perderVida() {
    if (p.inv > 0 || !p.vivo) return;
    p.vivo = false; vidas--; tremor = 0.5;
    efeitos.push({ tipo: 'expl', x: p.x, y: p.y, t: 0 });
    SOM.beep(60, 0.8, 'sawtooth', 0.09, -40);
    balas = [];
    setTimeout(function () {
      if (vidas <= 0) { fimDeJogo('fim'); return; }
      novaNave();
    }, 1200);
  }

  // ---------------- chefes ----------------
  function criaChefe(tipo) {
    if (tipo === 'vespa') chefe = { tipo: tipo, x: W / 2, y: -60, hp: 160, max: 160, t: 0, modo: 0, tm: 0, vivo: true, r: 40, dano: 0 };
    else if (tipo === 'olhao') chefe = { tipo: tipo, x: W / 2, y: -60, hp: 200, max: 200, t: 0, modo: 0, tm: 0, vivo: true, r: 40, dano: 0 };
    else if (tipo === 'caveirao') chefe = { tipo: tipo, x: W / 2, y: -70, hp: 240, max: 240, t: 0, modo: 0, tm: 0, vivo: true, r: 40, dano: 0 };
    else if (tipo === 'rocha') chefe = { tipo: tipo, x: W / 2, y: -70, hp: 200, max: 200, t: 0, modo: 0, tm: 0, vivo: true, r: 48, dano: 0, vx: 50, rot: 0 };
    else {
      chefe = { tipo: tipo, x: W / 2, y: -80, hp: 220, max: 220, t: 0, modo: 0, tm: 0, vivo: true, r: 34, dano: 0,
        canhoes: [{ dx: -62, dy: 26, hp: 60, vivo: true, tiro: 1 }, { dx: 62, dy: 26, hp: 60, vivo: true, tiro: 1.6 }], raios: [] };
    }
    var f = fase.forca || 1;
    chefe.hp = chefe.max = Math.round(chefe.max * f);
    if (chefe.canhoes) chefe.canhoes.forEach(function (k) { k.hp = Math.round(k.hp * f); });
  }
  function danoChefe(d, x, y) {
    var c = chefe;
    if (c.tipo === 'forte') {
      // primeiro os canhões, depois o núcleo
      var algum = false;
      c.canhoes.forEach(function (k) {
        if (!k.vivo) return; algum = true;
        if (Math.abs(x - (c.x + k.dx)) < 20 && Math.abs(y - (c.y + k.dy)) < 22) {
          k.hp -= d; k.dano = 0.08;
          if (k.hp <= 0) { k.vivo = false; pontos += 1500; efeitos.push({ tipo: 'expl', x: c.x + k.dx, y: c.y + k.dy, t: 0 }); somExplosao(true); tremor = 0.4; }
        }
      });
      if (algum && d < 20) return;
    }
    c.hp -= d; c.dano = 0.08;
    if (c.hp <= 0 && c.vivo) {
      c.vivo = false; c.morte = 0; pontos += 5000 * (nFase + 1);
      balas = []; tremor = 1.5;
      SOM.melodia([523, 659, 784, 1047, 1319], 110);
    }
  }
  function atualizarChefe(dt) {
    var c = chefe;
    c.t += dt; c.tm += dt; c.dano = Math.max(0, c.dano - dt);
    if (!c.vivo) {
      c.morte += dt;
      if (Math.random() < 0.35) efeitos.push({ tipo: Math.random() < 0.5 ? 'expl' : 'explM', x: c.x + (Math.random() - 0.5) * 120, y: c.y + (Math.random() - 0.5) * 70, t: 0 });
      if (Math.random() < 0.15) somExplosao(true);
      if (c.morte > 2.4) { chefe = null; estado = 'limpou'; tEstado = 0; }
      return;
    }
    var furia = 1 - c.hp / c.max;
    if (c.tipo === 'vespa') {
      c.y += (48 - c.y) * Math.min(1, dt * 1.5);
      c.x = W / 2 + Math.sin(c.t * 0.7) * 70;
      if (c.tm > 4.5 - furia) { c.modo = (c.modo + 1) % 3; c.tm = 0; }
      c.cad = (c.cad || 0) - dt;
      if (c.cad <= 0) {
        if (c.modo === 0) { var a = mira(c.x, c.y + 20); for (var i = -2; i <= 2; i++) balaInimiga(c.x, c.y + 20, a + i * 0.22, 78); c.cad = 0.9 - furia * 0.3; SOM.beep(300, 0.05, 'square', 0.03); }
        else if (c.modo === 1) { for (var j = 0; j < 14; j++) balaInimiga(c.x, c.y, c.t + j * Math.PI * 2 / 14, 60); c.cad = 1.1 - furia * 0.4; SOM.beep(220, 0.08, 'square', 0.03); }
        else { cria('inseto', c.x - 30, c.y, { mov: 'cobra', vy: 50, fase: 0, lado: -1 }); cria('inseto', c.x + 30, c.y, { mov: 'cobra', vy: 50, fase: 1, lado: 1 }); c.cad = 1.4; }
      }
    } else if (c.tipo === 'olhao') {
      if (c.modo !== 3) { c.y += (60 + Math.sin(c.t * 1.8) * 16 - c.y) * Math.min(1, dt * 2); c.x = W / 2 + Math.sin(c.t * 0.9) * 80; }
      if (c.tm > 4 - furia) { c.modo = (c.modo + 1) % 4; c.tm = 0; c.base = c.y; }
      c.cad = (c.cad || 0) - dt;
      if (c.modo === 3) {
        // investida: desce na direção da nave e volta
        c.y = c.base + Math.sin(Math.min(1, c.tm / 1.6) * Math.PI) * 110;
        if (c.tm > 1.6) { c.modo = 0; c.tm = 0; }
      } else if (c.cad <= 0) {
        if (c.modo === 0) { var o1 = mira(c.x, c.y); for (var u = -1; u <= 1; u++) balaInimiga(c.x, c.y + 14, o1 + u * 0.2, 80); c.cad = 0.7 - furia * 0.2; SOM.beep(320, 0.05, 'square', 0.03); }
        else if (c.modo === 1) { for (var v2 = 0; v2 < 12; v2++) balaInimiga(c.x, c.y, c.t * 0.8 + v2 * Math.PI / 6, 58); c.cad = 0.9; }
        else { cria('olho', c.x - 30, c.y, { mov: 'desce', vy: 50, amp: 30 }); cria('olho', c.x + 30, c.y, { mov: 'desce', vy: 50, amp: 30 }); c.cad = 1.6; }
      }
    } else if (c.tipo === 'caveirao') {
      c.y += (58 - c.y) * Math.min(1, dt * 1.5);
      c.x = W / 2 + Math.sin(c.t * 0.6) * 75;
      if (c.tm > 4.2 - furia) { c.modo = (c.modo + 1) % 3; c.tm = 0; }
      c.cad = (c.cad || 0) - dt;
      if (c.cad <= 0) {
        if (c.modo === 0) { balaInimiga(12 + Math.random() * (W - 24), -4, Math.PI / 2, 70 + Math.random() * 20); c.cad = 0.16 - furia * 0.05; }
        else if (c.modo === 1) { for (var w2 = 0; w2 < 16; w2++) balaInimiga(c.x, c.y + 20, w2 * Math.PI / 8 + c.t, 56); c.cad = 1.2 - furia * 0.3; SOM.beep(160, 0.12, 'sawtooth', 0.04); }
        else { cria('caveira', c.x - 36, c.y + 20, { mov: 'persegue', vy: 45 }); cria('caveira', c.x + 36, c.y + 20, { mov: 'persegue', vy: 45 }); c.cad = 1.8; }
      }
    } else if (c.tipo === 'rocha') {
      c.y += (56 - c.y) * Math.min(1, dt * 1.2);
      c.x += c.vx * dt * (1 + furia); if (c.x < 60 || c.x > W - 60) { c.vx = -c.vx; c.x = Math.max(60, Math.min(W - 60, c.x)); }
      c.rot += dt * (0.6 + furia);
      if (c.tm > 4 - furia) { c.modo = (c.modo + 1) % 3; c.tm = 0; }
      c.cad = (c.cad || 0) - dt;
      if (c.cad <= 0) {
        if (c.modo === 0) { cria('rochaP', c.x, c.y + 30, { mov: 'rocha', vx: (p.x - c.x) * 0.4, vy: 70 }); c.cad = 0.8 - furia * 0.3; }
        else if (c.modo === 1) { for (var k = 0; k < 18; k++) balaInimiga(c.x, c.y, c.rot + k * Math.PI * 2 / 18, 55 + furia * 15); c.cad = 1.3 - furia * 0.4; SOM.beep(180, 0.1, 'square', 0.03); }
        else { var b = mira(c.x, c.y); balaInimiga(c.x, c.y, b, 90); balaInimiga(c.x, c.y, b - 0.12, 90); balaInimiga(c.x, c.y, b + 0.12, 90); c.cad = 0.45; }
      }
    } else {
      c.y += (62 - c.y) * Math.min(1, dt);
      c.x = W / 2 + Math.sin(c.t * 0.4) * 22;
      var vivos = c.canhoes.filter(function (k) { return k.vivo; });
      c.canhoes.forEach(function (k) {
        k.dano = Math.max(0, (k.dano || 0) - dt);
        if (!k.vivo) return;
        k.tiro -= dt;
        if (k.tiro <= 0) { var kx = c.x + k.dx, ky = c.y + k.dy + 14, a2 = mira(kx, ky); balaInimiga(kx, ky, a2, 80); balaInimiga(kx, ky, a2 + 0.25, 80); balaInimiga(kx, ky, a2 - 0.25, 80); k.tiro = 1.3; SOM.beep(260, 0.05, 'square', 0.03); }
      });
      if (!vivos.length) {
        // núcleo exposto: raios e espiral
        c.cad = (c.cad || 0) - dt;
        if (c.cad <= 0) { for (var s = 0; s < 3; s++) balaInimiga(c.x, c.y + 10, c.t * 1.7 + s * Math.PI * 2 / 3, 55 + furia * 15); c.cad = 0.38 - furia * 0.1; }
        c.tr = (c.tr || 2) - dt;
        if (c.tr <= 0) { c.raios.push({ x: Math.max(20, Math.min(W - 20, p.x)), t: 0 }); c.tr = 2.2 - furia; SOM.beep(1200, 0.4, 'sine', 0.03, -900); }
      }
      c.raios = c.raios.filter(function (r) {
        r.t += dt;
        if (r.t > 0.9 && r.t < 1.7 && Math.abs(p.x - r.x) < 14) perderVida();
        return r.t < 1.75;
      });
    }
    // encostar no chefe machuca
    if (p.vivo && Math.abs(p.x - c.x) < c.r && Math.abs(p.y - c.y) < c.r * 0.8) perderVida();
  }

  // ---------------- atualização ----------------
  function atualizar(dt) {
    tEstado += dt;
    flash = Math.max(0, flash - dt); tremor = Math.max(0, tremor - dt);
    if (estado === 'intro' && tEstado > 2.2) { estado = 'jogo'; tEstado = 0; }
    if (estado === 'aviso' && tEstado > 2.2) { estado = 'jogo'; tEstado = 0; criaChefe(fase.chefe); }
    if (estado === 'limpou' && tEstado > 3.5) {
      if (nFase + 1 < FASES.length) { carregarFase(nFase + 1); p.x = W / 2; p.y = H - 30; estado = 'intro'; tEstado = 0; }
      else fimDeJogo('zerou');
      return;
    }
    rolagem += dt * (fase.fundo === 'estacao' || fase.fundo === 'nucleo' ? 50 : 26);
    efeitos = efeitos.filter(function (e) { e.t += dt; return e.t < (e.dur || 0.6); });
    if (estado !== 'jogo' && estado !== 'limpou' && estado !== 'aviso') return;

    // nave
    if (p.vivo) {
      var dx = (IN.down.right ? 1 : 0) - (IN.down.left ? 1 : 0), dy = (IN.down.down ? 1 : 0) - (IN.down.up ? 1 : 0);
      var v = 125 * ((dx && dy) ? 0.7071 : 1);
      p.x = Math.max(12, Math.min(W - 12, p.x + dx * v * dt));
      p.y = Math.max(20, Math.min(H - 12, p.y + dy * v * dt));
      p.banco += (dx - p.banco) * Math.min(1, dt * 10);
      p.inv = Math.max(0, p.inv - dt);
      p.tiroT -= dt;
      if (IN.down.a && p.tiroT <= 0 && estado === 'jogo') { atirar(); p.tiroT = 0.11; }
    }

    // roteiro da fase
    if (estado === 'jogo' && !chefe) {
      tFase += dt;
      while (evento < fase.ondas.length && tFase >= fase.ondas[evento][0]) { fase.ondas[evento][1](); evento++; }
      if (evento >= fase.ondas.length && !inimigos.some(function (e) { return e.vivo; }) && tFase > fase.ondas[fase.ondas.length - 1][0] + 3) {
        estado = 'aviso'; tEstado = 0; SOM.melodia([880, 0, 880, 0, 880], 140);
      }
    }

    // tiros da nave
    tiros = tiros.filter(function (t) {
      t.t += dt; t.x += t.vx * dt; t.y += t.vy * dt;
      if (t.y < -20 || t.x < -20 || t.x > W + 20) return false;
      for (var i = 0; i < inimigos.length; i++) {
        var e = inimigos[i];
        if (e.vivo && Math.abs(t.x - e.x) < e.r && Math.abs(t.y - e.y) < e.r) { acertar(e, t.dano); efeitos.push({ tipo: 'faisca', x: t.x, y: t.y, t: 0, dur: 0.12 }); return false; }
      }
      if (chefe && chefe.vivo && chefe.y > 0) {
        var c = chefe, acertou = false;
        if (c.tipo === 'forte') {
          c.canhoes.forEach(function (k) { if (k.vivo && Math.abs(t.x - (c.x + k.dx)) < 20 && Math.abs(t.y - (c.y + k.dy)) < 22) acertou = true; });
          if (!acertou && !c.canhoes.some(function (k) { return k.vivo; }) && Math.abs(t.x - c.x) < 28 && Math.abs(t.y - c.y) < 30) acertou = true;
        } else if (Math.abs(t.x - c.x) < c.r && Math.abs(t.y - c.y) < c.r * 0.8) acertou = true;
        if (acertou) { danoChefe(t.dano, t.x, t.y); efeitos.push({ tipo: 'faisca', x: t.x, y: t.y, t: 0, dur: 0.12 }); return false; }
      }
      return true;
    });

    // inimigos
    inimigos.forEach(function (e) {
      if (!e.vivo) return;
      e.t += dt; e.dano = Math.max(0, e.dano - dt);
      if (e.mov === 'desce') { e.y += e.vy * dt; e.x = e.x0 + Math.sin(e.t * 2) * e.amp; }
      else if (e.mov === 'cobra') {
        // entra por um lado e vai fazendo curvas de um lado ao outro
        var onda = Math.sin(e.t * 1.6 + e.fase) * 0.5 + 0.5;
        e.y += e.vy * dt; e.x = e.lado < 0 ? 40 + onda * (W - 80) : W - 40 - onda * (W - 80);
      }
      else if (e.mov === 'para') {
        if (!e.mergulho) {
          e.y += (e.parada - e.y) * Math.min(1, dt * 2); e.x = e.x0 + Math.sin(e.t * 1.5) * 10;
          e.espera -= dt;
          if (e.espera <= 0) { e.mergulho = true; var a = mira(e.x, e.y); e.vx = Math.cos(a) * 110; e.vy2 = Math.max(60, Math.sin(a) * 110); }
        } else { e.x += e.vx * dt; e.y += e.vy2 * dt; }
      } else if (e.mov === 'persegue') {
        // caveira desce devagar puxando para o lado da nave
        e.y += e.vy * dt; e.x += Math.max(-35, Math.min(35, (p.x - e.x) * 1.2)) * dt;
      } else if (e.mov === 'rocha') { e.x += e.vx * dt; e.y += e.vy * dt; e.rot += dt * 1.5; }
      // tiro
      var T = TIPOS[e.tipo];
      if (T.tiro && e.y > 10 && e.y < H * 0.6 && p.vivo && estado === 'jogo') {
        e.tiroT -= dt;
        if (e.tiroT <= 0) {
          var ang = mira(e.x, e.y);
          if (T.tiro === 'mira') balaInimiga(e.x, e.y + 8, ang, 70);
          else { balaInimiga(e.x, e.y + 10, ang, 65); balaInimiga(e.x, e.y + 10, ang - 0.3, 65); balaInimiga(e.x, e.y + 10, ang + 0.3, 65); }
          e.tiroT = T.cad * (0.8 + Math.random() * 0.5);
        }
      }
      if (e.y > H + 40 || e.x < -60 || e.x > W + 60) e.vivo = false;
      if (p.vivo && Math.abs(p.x - e.x) < e.r * 0.7 + 4 && Math.abs(p.y - e.y) < e.r * 0.7 + 4) { acertar(e, 99); perderVida(); }
    });
    inimigos = inimigos.filter(function (e) { return e.vivo; });

    if (chefe) atualizarChefe(dt);

    // balas inimigas (a área que machuca é pequena, no meio da nave)
    balas = balas.filter(function (b) {
      b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < -10 || b.x > W + 10 || b.y < -10 || b.y > H + 10) return false;
      if (p.vivo && Math.abs(b.x - p.x) < 4 && Math.abs(b.y - (p.y + 2)) < 5) { perderVida(); return false; }
      return true;
    });

    // itens
    itens = itens.filter(function (it) {
      it.t += dt; it.y += 32 * dt; it.x += Math.sin(it.t * 3) * 20 * dt;
      if (it.y > H + 10) return false;
      if (p.vivo && Math.abs(it.x - p.x) < 14 && Math.abs(it.y - p.y) < 14) {
        somItem();
        if (it.tipo === 'gemaA') { if (p.poder < 4) { p.poder++; texto('PODER ' + p.poder, it.x, it.y); } else { pontos += 1000; texto('1000', it.x, it.y); } }
        else if (it.tipo === 'gemaR') { if (p.bombas < 5) p.bombas++; texto('BOMBA +1', it.x, it.y); }
        else { if (vidas < 5) vidas++; texto('VIDA +1', it.x, it.y); }
        return false;
      }
      return true;
    });
  }
  function texto(txt, x, y) { efeitos.push({ tipo: 'texto', txt: txt, x: x, y: y, t: 0, dur: 0.9 }); }

  function fimDeJogo(tipo) {
    estado = tipo; tEstado = 0;
    if (pontos > recorde) { recorde = pontos; try { localStorage.setItem('gab3d-nebula-recorde', recorde); } catch (e) {} }
    if (tipo === 'zerou') { progresso = 0; try { localStorage.setItem('gab3d-nebula-fase', 0); } catch (e) {} SOM.melodia([523, 659, 784, 1047, 784, 1047, 1319], 120); }
    else SOM.melodia([392, 330, 262, 196], 160);
  }

  // ---------------- desenho ----------------
  function fundo() {
    var tipo = fase ? fase.fundo : 'nebulosa', im, y;
    if (tipo === 'nebulosa') {
      im = IMG['stage-back']; if (!im.width) return;
      y = rolagem % im.height;
      ctx.drawImage(im, 0, y - im.height); ctx.drawImage(im, 0, y);
      // planetas passando devagar (parallax)
      var pl = IMG['planet-large'];
      if (pl.width) { var py = ((rolagem * 1.6) % 700) - 140; ctx.globalAlpha = 0.9; ctx.drawImage(pl, 150, Math.round(py)); ctx.globalAlpha = 1; }
    } else if (tipo === 'asteroides') {
      im = IMG['asteroid-field']; if (!im.width) return;
      y = rolagem % im.height;
      for (var x = 0; x < W; x += im.width) { ctx.drawImage(im, x, y - im.height); ctx.drawImage(im, x, y); }
      var pr = IMG['stage-props'];
      if (pr.width) { var yy = ((rolagem * 1.8) % 500) - 160; ctx.drawImage(pr, 0, 0, 256, 60, 0, Math.round(yy), 256, 60); }
    } else if (tipo === 'vermelha') {
      if (IMG['red-back'].width) ctx.drawImage(IMG['red-back'], 0, 0, 272, 160, -8, 0, 272, H);
      im = IMG['red-stars'];
      if (im.width) { y = (rolagem * 1.4) % H; ctx.drawImage(im, 0, 0, 272, 160, -8, y - H, 272, H); ctx.drawImage(im, 0, 0, 272, 160, -8, y, 272, H); }
      var bp = IMG['red-big-planet'], rp = IMG['red-ring-planet'];
      if (bp.width) ctx.drawImage(bp, 140, Math.round(((rolagem * 0.9) % 520) - 100));
      if (rp.width) ctx.drawImage(rp, 30, Math.round(((rolagem * 1.3 + 260) % 600) - 130));
    } else if (tipo === 'vortice') {
      im = IMG['blue-with-stars']; if (!im.width) return;
      y = (rolagem * 1.2) % H;
      ctx.drawImage(im, 0, 0, 272, 160, -8, y - H, 272, H); ctx.drawImage(im, 0, 0, 272, 160, -8, y, 272, H);
    } else {
      im = IMG['station-tunnel']; if (!im.width) return;
      y = rolagem % im.height;
      ctx.drawImage(im, 0, y - im.height); ctx.drawImage(im, 0, y);
      if (tipo === 'nucleo') { ctx.fillStyle = 'rgba(160,20,40,' + (0.28 + Math.sin(relogio * 3) * 0.06) + ')'; ctx.fillRect(0, 0, W, H); }
    }
  }

  function desenharJogo() {
    var sx = tremor > 0 ? (Math.random() - 0.5) * 6 : 0, sy = tremor > 0 ? (Math.random() - 0.5) * 6 : 0;
    ctx.save(); ctx.translate(Math.round(sx), Math.round(sy));
    fundo();
    // itens
    itens.forEach(function (it) { desenha(it.tipo, quadro(it.tipo, it.t), it.x, it.y); });
    // inimigos
    inimigos.forEach(function (e) {
      if (e.dano > 0) ctx.filter = 'brightness(3)';
      if (e.tipo === 'drone') desenha('drone', quadro('drone', e.t), e.x, e.y);
      else if (e.tipo === 'inseto') desenha('inseto', quadro('inseto', e.t), e.x, e.y);
      else if (e.tipo === 'tanque') desenha('tanque', quadro('tanque', e.t), e.x, e.y, 1.2);
      else if (e.tipo === 'olho') desenha('olho', quadro('olho', e.t), e.x, e.y);
      else if (e.tipo === 'caveira') desenha('caveira', quadro('caveira', e.t), e.x, e.y, 0.6);
      else imagem(e.img, e.x, e.y, 1, e.rot);
      ctx.filter = 'none';
    });
    // chefe
    if (chefe) desenharChefe();
    // tiros da nave
    tiros.forEach(function (t) {
      if (t.tipo === 'bolt') desenha('bolt', quadro('bolt', t.t), t.x, t.y, 0.7, -Math.PI / 2);
      else desenha('tiro', quadro('tiro', t.t), t.x, t.y, 1.2, Math.atan2(t.vy, t.vx));
    });
    // nave
    if (p.vivo && !(p.inv > 0 && Math.floor(p.inv * 15) % 2)) {
      desenha('fogo', quadro('fogo', relogio), p.x, p.y + 15);
      var q = Math.abs(p.banco) < 0.3 ? 0 : (p.banco < 0 ? (p.banco < -0.7 ? 2 : 1) : (p.banco > 0.7 ? 4 : 3));
      desenha('nave', q, p.x, p.y - 7);
    }
    // balas inimigas
    balas.forEach(function (b) { desenha('bala', quadro('bala', b.t), b.x, b.y, 1.2); });
    // efeitos
    efeitos.forEach(function (e) {
      if (e.tipo === 'expl') desenha('expl', quadro('expl', e.t, false), e.x, e.y);
      else if (e.tipo === 'explM') desenha('explM', quadro('explM', e.t, false), e.x, e.y, 0.7);
      else if (e.tipo === 'explP') desenha('explP', quadro('explP', e.t, false), e.x, e.y);
      else if (e.tipo === 'faisca') { ctx.fillStyle = '#FFF2B0'; ctx.fillRect(Math.round(e.x) - 1, Math.round(e.y) - 1, 3, 3); }
      else if (e.tipo === 'texto') F.draw(ctx, e.txt, e.x, e.y - e.t * 24, { align: 'center', cor: '#FFE27A', sombra: '#2A1030' });
    });
    ctx.restore();
    if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.8, flash) + ')'; ctx.fillRect(0, 0, W, H); }
    hud();
  }

  function desenharChefe() {
    var c = chefe, piscar = c.dano > 0;
    if (c.tipo === 'vespa') {
      if (piscar) ctx.filter = 'brightness(2.5)';
      desenha('vespa', quadro('vespa', c.t), c.x, c.y, 1.6);
      ctx.filter = 'none';
    } else if (c.tipo === 'olhao') {
      if (piscar) ctx.filter = 'brightness(2.5)';
      desenha('olho', quadro('olho', c.t), c.x, c.y, 2.4);
      ctx.filter = 'none';
    } else if (c.tipo === 'caveirao') {
      if (piscar) ctx.filter = 'brightness(2)';
      desenha('caveirao', quadro('caveirao', c.t), c.x, c.y, 1.1);
      ctx.filter = 'none';
    } else if (c.tipo === 'rocha') {
      if (piscar) ctx.filter = 'brightness(2)';
      imagem('large-01', c.x, c.y, 1.6, c.rot);
      ctx.filter = 'none';
    } else {
      // raios avisam antes (linha fina) e depois descem
      c.raios.forEach(function (r) {
        if (r.t < 0.9) { if (Math.floor(r.t * 14) % 2) { ctx.fillStyle = 'rgba(255,80,80,0.7)'; ctx.fillRect(Math.round(r.x) - 1, 0, 2, H); } }
        else desenha('raio', quadro('raio', r.t - 0.9) % 11, r.x, H / 2);
      });
      var q = c.vivo ? Math.min(3, Math.floor((1 - c.hp / c.max) * 4)) : 4;
      if (piscar) ctx.filter = 'brightness(2)';
      desenha('forte', q, c.x, c.y);
      ctx.filter = 'none';
      c.canhoes.forEach(function (k) {
        if (!k.vivo) return;
        if (k.dano > 0) ctx.filter = 'brightness(2.5)';
        imagem(k.dx < 0 ? 'cannon-left' : 'cannon-right', c.x + k.dx, c.y + k.dy);
        ctx.filter = 'none';
      });
    }
  }

  function hud() {
    F.draw(ctx, String(pontos), 6, 5, { cor: '#FFFFFF', sombra: '#14081E' });
    F.draw(ctx, 'RECORDE ' + Math.max(recorde, pontos), W - 6, 5, { align: 'right', cor: '#9FB8FF', sombra: '#14081E' });
    // vidas (navinhas) e bombas
    for (var i = 0; i < vidas; i++) { var im = IMG['ship-01-red']; if (im.width) ctx.drawImage(im, 6, 17, 36, 30, 6 + i * 12, H - 14, 11, 9); }
    for (var j = 0; j < p.bombas; j++) { ctx.fillStyle = '#FF5FA2'; ctx.fillRect(W - 12 - j * 9, H - 12, 6, 6); ctx.fillStyle = '#FFD1E6'; ctx.fillRect(W - 11 - j * 9, H - 11, 2, 2); }
    F.draw(ctx, 'B', W - 18 - p.bombas * 9, H - 12, { cor: '#FF9FC8' });
    if (chefe && chefe.vivo) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(40, 15, W - 80, 6);
      ctx.fillStyle = '#FF4D6D'; ctx.fillRect(41, 16, Math.max(0, (W - 82) * chefe.hp / chefe.max), 4);
    }
  }

  function caixa(y, h) { ctx.fillStyle = 'rgba(10,6,26,0.82)'; ctx.fillRect(16, y, W - 32, h); ctx.fillStyle = '#5FD7FF'; ctx.fillRect(16, y, W - 32, 1); ctx.fillRect(16, y + h - 1, W - 32, 1); }

  var tTitulo = 0;
  function desenharTitulo(dt) {
    tTitulo += dt; rolagem += dt * 20;
    fase = FASES[0]; fundo();
    ctx.fillStyle = 'rgba(10,6,26,0.35)'; ctx.fillRect(0, 0, W, H);
    F.draw(ctx, 'NEBULA', W / 2, 30, { align: 'center', escala: 4, cor: '#5FD7FF', sombra: '#14204A' });
    F.draw(ctx, 'STRIKE', W / 2, 56, { align: 'center', escala: 4, cor: '#FF6A5C', sombra: '#4A1414' });
    F.draw(ctx, 'GAB 3D GAMES', W / 2, 84, { align: 'center', cor: '#E8E6FF', sombra: '#14081E' });
    desenha('fogo', quadro('fogo', tTitulo), W / 2, 135 + 15);
    desenha('nave', 0, W / 2, 135 - 7);
    if (Math.floor(tTitulo * 2) % 2 === 0) F.draw(ctx, 'APERTE START', W / 2, 158, { align: 'center', escala: 2, cor: '#FFFFFF', sombra: '#14081E' });
    if (progresso > 0) F.draw(ctx, 'CONTINUA DA FASE ' + (progresso + 1) + ' - SELECT: NOVO JOGO', W / 2, 174, { align: 'center', cor: '#FFE27A', sombra: '#14081E' });
    F.draw(ctx, 'DIRECIONAL MOVE  A ATIRA  B BOMBA', W / 2, 190, { align: 'center', cor: '#E8E6FF', sombra: '#14081E' });
    if (recorde) F.draw(ctx, 'RECORDE ' + recorde, W / 2, 206, { align: 'center', cor: '#9FB8FF', sombra: '#14081E' });
  }

  function desenhar(dt) {
    if (estado === 'carregando') {
      ctx.fillStyle = '#0A061A'; ctx.fillRect(0, 0, W, H);
      F.draw(ctx, 'CARREGANDO...', W / 2, H / 2, { align: 'center' });
      if (faltam <= 0) { estado = 'titulo'; tEstado = 0; }
      return;
    }
    if (estado === 'titulo') { desenharTitulo(dt); return; }
    desenharJogo();
    if (estado === 'intro') {
      caixa(82, 46);
      F.draw(ctx, fase.nome, W / 2, 92, { align: 'center', cor: '#5FD7FF' });
      F.draw(ctx, 'PREPARE-SE!', W / 2, 108, { align: 'center', escala: 2, cor: '#FFFFFF' });
    } else if (estado === 'aviso') {
      if (Math.floor(tEstado * 4) % 2 === 0) { caixa(90, 36); F.draw(ctx, 'ALERTA! CHEFAO!', W / 2, 101, { align: 'center', escala: 2, cor: '#FF4D6D' }); }
    } else if (estado === 'pausa') {
      caixa(92, 36);
      F.draw(ctx, 'PAUSA', W / 2, 100, { align: 'center', escala: 2, cor: '#5FD7FF' });
      F.draw(ctx, 'START CONTINUA', W / 2, 116, { align: 'center', cor: '#E8E6FF' });
    } else if (estado === 'limpou') {
      caixa(80, 52);
      F.draw(ctx, 'FASE COMPLETA!', W / 2, 90, { align: 'center', escala: 2, cor: '#7CFF9A' });
      F.draw(ctx, 'PONTOS ' + pontos, W / 2, 112, { align: 'center', cor: '#FFFFFF' });
    } else if (estado === 'fim' || estado === 'zerou') {
      caixa(62, 92);
      if (estado === 'zerou') {
        F.draw(ctx, 'VOCE ZEROU!', W / 2, 74, { align: 'center', escala: 2, cor: '#7CFF9A' });
        F.draw(ctx, 'A GALAXIA ESTA SALVA!', W / 2, 94, { align: 'center', cor: '#FFFFFF' });
      } else {
        F.draw(ctx, 'FIM DE JOGO', W / 2, 74, { align: 'center', escala: 2, cor: '#FF6A5C' });
        F.draw(ctx, 'TENTE DE NOVO!', W / 2, 94, { align: 'center', cor: '#FFFFFF' });
      }
      F.draw(ctx, 'PONTOS ' + pontos, W / 2, 110, { align: 'center', cor: '#FFE27A' });
      F.draw(ctx, 'RECORDE ' + recorde, W / 2, 122, { align: 'center', cor: '#9FB8FF' });
      if (tEstado > 1 && Math.floor(tEstado * 2) % 2 === 0) F.draw(ctx, estado === 'fim' ? 'START: TENTAR A FASE ' + (nFase + 1) + ' DE NOVO' : 'APERTE START', W / 2, 140, { align: 'center', cor: '#FFFFFF' });
    }
  }

  // ---------------- laço principal (passo fixo de 1/60 s) ----------------
  var acumulado = 0, anterior = 0;
  window.__nsTeste = function (n) { comecar(n); };          // usado só nos testes
  window.__nsInfo = function () { return { estado: estado, chefe: chefe && { hp: chefe.hp, tipo: chefe.tipo }, vidas: vidas, fase: nFase, p: p && { x: p.x, y: p.y } }; };
  window.__nsMata = function () { if (chefe) danoChefe(9999, chefe.x, chefe.y); if (chefe && chefe.tipo === 'forte') { chefe.canhoes.forEach(function (k) { k.vivo = false; }); danoChefe(9999, chefe.x, chefe.y); } };
  window.__nsCanhoes = function () { if (chefe && chefe.canhoes) chefe.canhoes.forEach(function (k) { k.vivo = false; }); };
  window.__nsChefe = function () { tFase = 999; evento = fase.ondas.length; inimigos = []; };
  function laco(agora) {
    var dt = anterior ? Math.min(0.1, (agora - anterior) / 1000) : DT;
    anterior = agora; acumulado += dt; relogio += dt;
    while (acumulado >= DT) {
      if (estado !== 'carregando' && estado !== 'titulo' && estado !== 'pausa' && estado !== 'fim' && estado !== 'zerou') atualizar(DT);
      else tEstado += DT;
      acumulado -= DT;
    }
    desenhar(dt);
    requestAnimationFrame(laco);
  }
  requestAnimationFrame(laco);
})();
