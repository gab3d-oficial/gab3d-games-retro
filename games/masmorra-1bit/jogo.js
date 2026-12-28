/* =========================================================
   MASMORRA 1-BIT — quebra-cabeça por turnos, original Gab 3D (2026)
   Arte: "1-Bit Platformer Pack" de Kenney (www.kenney.nl), licença CC0.
   Direcional anda (cada passo é um turno) · A desfaz · B recomeça a sala · START pausa
   ========================================================= */
(function () {
  'use strict';
  var W = 256, H = 192, TS = 16, TOPO = 16;
  var tela = document.getElementById('tela'), g = tela.getContext('2d'); g.imageSmoothingEnabled = false;
  var IN = window.GabInput, SOM = window.GabAudio, F = window.GabFont, M = window.Masmorra;

  // paletas (2 cores cada — 1 bit!)
  var PALETAS = [
    { fundo: '#1d1b2a', tinta: '#efe6c8', destaque: '#ffcf5a' },
    { fundo: '#12261b', tinta: '#bff2b4', destaque: '#f6ff8a' },
    { fundo: '#2a1410', tinta: '#ffc98a', destaque: '#ff6a4a' }
  ];
  var folha = new Image(), folhas = [];
  folha.onload = function () { PALETAS.forEach(function (p) { folhas.push({ tinta: pinta(p.tinta), destaque: pinta(p.destaque) }); }); estado = 'titulo'; };
  folha.src = 'img/tiles.png';
  function pinta(cor) {
    var c = document.createElement('canvas'); c.width = folha.width; c.height = folha.height;
    var x = c.getContext('2d'); x.drawImage(folha, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = cor; x.fillRect(0, 0, c.width, c.height); return c;
  }
  function pal() { return PALETAS[Math.min(2, Math.floor(salaN / 4))]; }
  function peca(i, x, y, destaque, virar) {
    var f = folhas[Math.min(2, Math.floor(salaN / 4))]; if (!f) return;
    var img = destaque ? f.destaque : f.tinta, sx = (i % 20) * 16, sy = Math.floor(i / 20) * 16;
    x = Math.round(x); y = Math.round(y);
    if (virar) { g.save(); g.translate(x + 16, y); g.scale(-1, 1); g.drawImage(img, sx, sy, 16, 16, 0, 0, 16, 16); g.restore(); }
    else g.drawImage(img, sx, sy, 16, 16, x, y, 16, 16);
  }

  // ---------- progresso ----------
  var CHAVE = 'gab3d.masmorra1bit', salvo = { sala: 0, melhor: {} };
  try { var t = JSON.parse(localStorage.getItem(CHAVE) || 'null'); if (t) salvo = t; } catch (e) {}
  function grava() { try { localStorage.setItem(CHAVE, JSON.stringify(salvo)); } catch (e) {} }

  // ---------- estado ----------
  var estado = 'carregando', salaN = 0, s = null, pilha = [], tEst = 0, relogio = 0, menu = 0;
  var anim = 0, deP = null, deIni = [], virado = false, tremor = 0, flash = 0, msg = '', msgT = 0, totalPassos = 0;

  function comecaSala(n) {
    salaN = n; s = M.carregar(SALAS[n].m); pilha = []; deP = null; anim = 0;
    estado = 'entrada'; tEst = 0;
    if (n > salvo.sala) { salvo.sala = n; grava(); }
    SOM.melodia([330, 392, 523], 90);
  }
  function anda(dir) {
    if (anim > 0.35) return;
    var r = M.passo(s, dir);
    if (dir === 'esq') virado = true; else if (dir === 'dir') virado = false;
    if (!r.andou) { SOM.beep(110, 0.05, 'square', 0.12); tremor = 4; return; }
    pilha.push(s); if (pilha.length > 400) pilha.shift();
    deP = s.p.slice(); deIni = s.inimigos.map(function (e) { return [e.x, e.y]; }); anim = 1;
    var ant = s; s = r.s;
    if (s.pegouAgora === 'joia') { SOM.melodia([784, 1046], 60); if (s.aberta) setTimeout(function () { SOM.melodia([523, 659, 784, 1046], 70); }, 160); }
    else if (s.pegouAgora === 'chave') SOM.melodia([660, 990], 70);
    else if (s.pegouAgora === 'moeda') SOM.beep(1200, 0.06, 'square', 0.12);
    else SOM.beep(220 + (s.passos % 2) * 40, 0.03, 'triangle', 0.08);
    if (s.abriu) SOM.beep(300, 0.15, 'square', 0.15, 200);
    if (s.encheu) { SOM.beep(120, 0.2, 'triangle', 0.2, -60); tremor = 6; }
    s.pegouAgora = null; s.abriu = null; s.encheu = null;
    if (s.venceu) {
      estado = 'venceu'; tEst = 0; totalPassos += s.passos;
      var m = salvo.melhor[salaN]; if (!m || s.passos < m) { salvo.melhor[salaN] = s.passos; }
      if (salaN + 1 > salvo.sala && salaN + 1 < SALAS.length) salvo.sala = salaN + 1;
      grava(); SOM.melodia([523, 659, 784, 1046, 784, 1046], 100);
    } else if (s.morto) {
      estado = 'morreu'; tEst = 0; flash = 1; tremor = 10;
      SOM.beep(300, 0.4, 'sawtooth', 0.2, -260);
    }
  }
  function desfaz() {
    if (!pilha.length) { SOM.beep(110, 0.05, 'square', 0.1); return; }
    s = pilha.pop(); anim = 0; deP = null; estado = 'jogo'; SOM.beep(500, 0.04, 'triangle', 0.1, -200);
  }

  // ---------- entrada ----------
  var DIR = { up: 'cima', down: 'baixo', left: 'esq', right: 'dir' };
  var segurado = null, repete = 0;
  IN.on('press', function (b) {
    if (estado === 'carregando') return;
    if (estado === 'titulo') {
      var ops = salvo.sala > 0 ? 2 : 1;
      if (b === 'up' || b === 'down') { menu = (menu + 1) % ops; SOM.beep(440, 0.04, 'square', 0.1); }
      if ((b === 'a' || b === 'start') && tEst > 0.4) { totalPassos = 0; comecaSala(menu === 1 ? salvo.sala : 0); }
      return;
    }
    if (estado === 'entrada') { if (tEst > 0.5) estado = 'jogo'; return; }
    if (estado === 'venceu') { if (tEst > 0.8 && (b === 'a' || b === 'start')) { if (salaN + 1 < SALAS.length) comecaSala(salaN + 1); else { estado = 'final'; tEst = 0; salvo.sala = 0; grava(); } } return; }
    if (estado === 'final') { if (tEst > 1 && (b === 'a' || b === 'start')) { estado = 'titulo'; tEst = 0; menu = 0; } return; }
    if (estado === 'pausa') { if (b === 'start') estado = 'jogo'; else if (b === 'select') { estado = 'titulo'; tEst = 0; } return; }
    if (estado === 'morreu') { if (tEst > 0.3) { if (b === 'a') desfaz(); else if (b === 'b' || b === 'start') comecaSala(salaN); } return; }
    if (estado !== 'jogo') return;
    if (b === 'start') { estado = 'pausa'; return; }
    if (b === 'a') { desfaz(); return; }
    if (b === 'b') { comecaSala(salaN); estado = 'jogo'; return; }
    if (DIR[b]) { anda(DIR[b]); segurado = b; repete = 0.28; }
  });
  IN.on('release', function (b) { if (b === segurado) segurado = null; });
  IN.onPause(function () { if (estado === 'jogo') estado = 'pausa'; });

  // ---------- desenho ----------
  function pos(e, i) { // posição animada (desliza entre casas)
    var k = 1 - easing(anim);
    if (i === -1) { if (!deP) return s.p; return [deP[0] + (s.p[0] - deP[0]) * k, deP[1] + (s.p[1] - deP[1]) * k]; }
    var a = deIni[i]; if (!a || anim <= 0) return [e.x, e.y];
    return [a[0] + (e.x - a[0]) * k, a[1] + (e.y - a[1]) * k];
  }
  function easing(t) { return t * t; }
  function desenhaSala() {
    var p = pal();
    g.fillStyle = p.fundo; g.fillRect(0, 0, W, H);
    var ox = 0, oy = TOPO;
    if (tremor > 0) { ox += Math.round(Math.sin(tremor * 3) * 2); tremor--; }
    for (var y = 0; y < s.h; y++) for (var x = 0; x < s.w; x++) {
      var c = s.mapa[y][x], px = ox + x * TS, py = oy + y * TS;
      switch (c) {
        case '#': {
          var viz = function (a, b) { return M.cel(s, a, b) === '#'; };
          if (viz(x, y - 1) && viz(x, y + 1) && viz(x - 1, y) && viz(x + 1, y) && x > 0 && y > 0 && x < s.w - 1 && y < s.h - 1) peca(29, px, py);
          else peca(9, px, py);
          break;
        }
        case '*': peca(62, px, py - Math.round(Math.abs(Math.sin(relogio * 4 + x)) * 2), true); break;
        case 'o': peca(Math.floor(relogio * 6 + x) % 4 === 0 ? 1 : 2, px, py); break;
        case 'k': peca(96, px, py + Math.round(Math.sin(relogio * 3) * 1), true); break;
        case 'L': peca(56, px, py); break;
        case 'E': peca(58, px, py); break;
        case 'e': peca(59, px, py, Math.floor(relogio * 3) % 2 === 0); break;
        case 'x': peca(183, px, py, true); break;
        case '^': case ';': peca(M.espinhoAlto(s, c) ? 183 : 203, px, py, M.espinhoAlto(s, c)); break;
        case 'O':
          g.fillStyle = p.tinta;
          for (var yy = 2; yy < 14; yy += 2) for (var xx = 2 + (yy % 4 ? 1 : 0); xx < 14; xx += 3) g.fillRect(px + xx, py + yy, 1, 1);
          g.strokeStyle = p.tinta; g.strokeRect(px + 1.5, py + 1.5, 13, 13);
          break;
        default:
          if ((x * 7 + y * 13) % 11 === 0) { g.fillStyle = p.tinta; g.globalAlpha = 0.25; g.fillRect(px + 7, py + 8, 1, 1); g.globalAlpha = 1; }
      }
    }
    s.caixas.forEach(function (b) { peca(10, ox + b[0] * TS, oy + b[1] * TS); });
    // inimigos
    var quadro = Math.floor(relogio * 3) % 2;
    s.inimigos.forEach(function (e, i) {
      var q = pos(e, i), px = ox + q[0] * TS, py = oy + q[1] * TS;
      var spr = e.t === 'h' ? [320, 321] : e.t === 'v' ? [246, 266] : [343, 363];
      peca(spr[quadro], px, py, e.t === 'c', e.dx < 0);
    });
    // você
    if (!(estado === 'morreu' && Math.floor(tEst * 8) % 2)) {
      var q = pos(null, -1), pulo = anim > 0 ? Math.sin(anim * Math.PI) * 3 : 0;
      peca(anim > 0 ? 261 : (quadro ? 241 : 261), ox + q[0] * TS, oy + q[1] * TS - pulo, true, virado);
    }
    // HUD
    g.fillStyle = p.fundo; g.fillRect(0, 0, W, TOPO);
    g.fillStyle = p.tinta; g.fillRect(0, TOPO - 2, W, 1);
    F.draw(g, 'SALA ' + (salaN + 1) + '/' + SALAS.length, 4, 5, { cor: p.tinta });
    peca(62, 74, 0, true); F.draw(g, s.pegou + '/' + s.joias, 90, 5, { cor: s.aberta ? p.destaque : p.tinta });
    if (s.chaves) { peca(96, 116, 0, true); F.draw(g, 'X' + s.chaves, 132, 5, { cor: p.tinta }); }
    F.draw(g, 'PASSOS ' + s.passos, W - 4, 5, { cor: p.tinta, align: 'right' });
    if (flash > 0) { g.fillStyle = p.tinta; g.globalAlpha = flash; g.fillRect(0, 0, W, H); g.globalAlpha = 1; flash = Math.max(0, flash - 0.08); }
  }
  function caixaTexto(y, h) { var p = pal(); g.fillStyle = p.fundo; g.fillRect(16, y, W - 32, h); g.strokeStyle = p.tinta; g.strokeRect(16.5, y + 0.5, W - 33, h - 1); g.strokeRect(18.5, y + 2.5, W - 37, h - 5); }

  function desenhaTitulo() {
    salaN = 0; var p = PALETAS[0];
    g.fillStyle = p.fundo; g.fillRect(0, 0, W, H);
    for (var x = 0; x < W; x += 16) { peca(9, x, 0); peca(9, x, H - 16); }
    for (var y = 16; y < H - 16; y += 16) { peca(9, 0, y); peca(9, W - 16, y); }
    F.draw(g, 'MASMORRA', W / 2, 26, { escala: 4, cor: p.tinta, align: 'center' });
    F.draw(g, '1-BIT', W / 2, 54, { escala: 4, cor: p.destaque, align: 'center' });
    var q = Math.floor(relogio * 3) % 2;
    peca(q ? 241 : 261, 72, 92, true); peca(62, 104, 92 - Math.abs(Math.sin(relogio * 4)) * 3, true);
    peca(320 + q, 136, 92); peca(246 + q * 20, 168, 92);
    var ops = salvo.sala > 0 ? ['NOVO JOGO', 'CONTINUAR (SALA ' + (salvo.sala + 1) + ')'] : ['COMECAR'];
    if (menu >= ops.length) menu = 0;
    ops.forEach(function (o, i) {
      F.draw(g, o, W / 2, 122 + i * 12, { cor: i === menu ? p.destaque : p.tinta, align: 'center' });
      if (i === menu && Math.floor(relogio * 3) % 2) F.draw(g, '>', W / 2 - F.width(o) / 2 - 10, 122 + i * 12, { cor: p.destaque });
    });
    F.draw(g, 'CADA PASSO E UM TURNO', W / 2, 152, { cor: p.tinta, align: 'center' });
    F.draw(g, 'A DESFAZ  B RECOMECA', W / 2, 162, { cor: p.tinta, align: 'center' });
  }

  // ---------- laço ----------
  var ultimo = 0;
  function quadro(agora) {
    var dt = Math.min(0.05, (agora - (ultimo || agora)) / 1000); ultimo = agora; relogio += dt; tEst += dt;
    if (anim > 0) anim = Math.max(0, anim - dt * 9);
    if (segurado && estado === 'jogo' && DIR[segurado]) { repete -= dt; if (repete <= 0) { anda(DIR[segurado]); repete = 0.16; } }
    var p;
    if (estado === 'carregando') { g.fillStyle = '#1d1b2a'; g.fillRect(0, 0, W, H); F.draw(g, 'CARREGANDO', W / 2, 90, { cor: '#efe6c8', align: 'center' }); }
    else if (estado === 'titulo') desenhaTitulo();
    else if (estado === 'entrada') {
      desenhaSala(); p = pal(); caixaTexto(62, 64);
      F.draw(g, 'SALA ' + (salaN + 1), W / 2, 72, { escala: 2, cor: p.destaque, align: 'center' });
      F.draw(g, SALAS[salaN].nome, W / 2, 90, { cor: p.tinta, align: 'center' });
      F.draw(g, SALAS[salaN].dica, W / 2, 102, { cor: p.tinta, align: 'center' });
      if (salvo.melhor[salaN]) F.draw(g, 'RECORDE ' + salvo.melhor[salaN] + ' PASSOS', W / 2, 114, { cor: p.destaque, align: 'center' });
      if (tEst > 2.2) estado = 'jogo';
    }
    else if (estado === 'jogo') desenhaSala();
    else if (estado === 'pausa') {
      desenhaSala(); p = pal(); caixaTexto(70, 46);
      F.draw(g, 'PAUSA', W / 2, 80, { escala: 2, cor: p.destaque, align: 'center' });
      F.draw(g, 'START CONTINUA', W / 2, 98, { cor: p.tinta, align: 'center' });
      F.draw(g, 'SELECT VOLTA AO MENU', W / 2, 106, { cor: p.tinta, align: 'center' });
    }
    else if (estado === 'morreu') {
      desenhaSala(); p = pal(); caixaTexto(70, 46);
      F.draw(g, 'OPS!', W / 2, 80, { escala: 2, cor: p.destaque, align: 'center' });
      F.draw(g, s.morto === 'espinho' ? 'ESPINHO!' : 'TE PEGARAM!', W / 2, 98, { cor: p.tinta, align: 'center' });
      F.draw(g, 'A DESFAZ   B RECOMECA', W / 2, 106, { cor: p.tinta, align: 'center' });
    }
    else if (estado === 'venceu') {
      desenhaSala(); p = pal(); caixaTexto(62, 60);
      F.draw(g, 'SALA COMPLETA!', W / 2, 72, { escala: 2, cor: p.destaque, align: 'center' });
      F.draw(g, s.passos + ' PASSOS', W / 2, 92, { cor: p.tinta, align: 'center' });
      if (salvo.melhor[salaN] === s.passos) F.draw(g, 'NOVO RECORDE!', W / 2, 102, { cor: p.destaque, align: 'center' });
      if (tEst > 0.8 && Math.floor(relogio * 2) % 2) F.draw(g, 'APERTE A', W / 2, 112, { cor: p.tinta, align: 'center' });
    }
    else if (estado === 'final') {
      salaN = 11; p = pal(); g.fillStyle = p.fundo; g.fillRect(0, 0, W, H);
      F.draw(g, 'PARABENS!', W / 2, 30, { escala: 3, cor: p.destaque, align: 'center' });
      F.draw(g, 'VOCE SAIU DA MASMORRA', W / 2, 64, { cor: p.tinta, align: 'center' });
      F.draw(g, 'TOTAL ' + totalPassos + ' PASSOS', W / 2, 76, { cor: p.tinta, align: 'center' });
      var q = Math.floor(relogio * 3) % 2;
      peca(q ? 241 : 261, W / 2 - 8, 100 - Math.abs(Math.sin(relogio * 5)) * 8, true);
      for (var i = 0; i < 5; i++) peca(62, 60 + i * 34, 130 + Math.sin(relogio * 3 + i) * 3, true);
      F.draw(g, 'JOGO GAB 3D - ARTE KENNEY.NL', W / 2, 160, { cor: p.tinta, align: 'center' });
      if (tEst > 1 && Math.floor(relogio * 2) % 2) F.draw(g, 'APERTE START', W / 2, 174, { cor: p.destaque, align: 'center' });
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
  window.__masmorra = { get estado() { return estado; }, get s() { return s; }, comecaSala: comecaSala, anda: anda, set estado(v) { estado = v; } };
})();
