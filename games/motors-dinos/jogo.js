/* =========================================================
   MOTORS & DINOS — beat 'em up original Gab 3D (Etapa 1)
   Num futuro em que os dinossauros voltaram, uma gangue de
   caçadores captura os bichos. Rex, Lia e Téo vão resgatá-los.
   Tela 160x144 · 4 botões
   Direcional anda · A golpe (e pega itens) · B pula (A no ar = voadora)
   X especial (gasta um pouco de vida) · segure Y para correr · START pausa
   ========================================================= */
(function () {
  'use strict';
  var W = 160, H = 144, HUD = 15;
  var CHAO_MIN = 84, CHAO_MAX = 138;        // faixa onde os pés podem pisar
  var tela = document.getElementById('tela');
  var g = tela.getContext('2d');
  var IN = window.GabInput, SOM = window.GabAudio, F = window.GabFont;

  var COR = {
    branco: '#F4F7FC', texto: '#E6ECF7', apagado: '#6F7EA3', navy: '#0A0F1C', painel: 'rgba(6,9,18,.88)',
    azul: '#1E7BFF', azul2: '#0D4FB8', laranja: '#FF8A1A', laranja2: '#C8650A', amarelo: '#FFD23F',
    vermelho: '#FF4D6D', vermelho2: '#A61E3B', verde: '#39FF88', verde2: '#1FA85B', roxo: '#8A5CFF', sombra: 'rgba(0,0,0,.35)'
  };
  var CHAVE = 'gab3d.motorsdinos.recorde';
  var recorde = 0;
  try { recorde = parseInt(localStorage.getItem(CHAVE) || '0', 10) || 0; } catch (e) {}

  // ---------------- heróis ----------------
  var HEROIS = [
    { id: 'rex', nome: 'REX', desc: 'FORTE E PESADO', forca: 3, veloc: 1, alcance: 2,
      vel: 34, dano: 1.35, alc: 14, combo: 3, especial: 'terremoto',
      look: { pele: '#E0A47A', cabelo: '#3A2414', camisa: '#C8323C', calca: '#3B4A6B', sapato: '#2B1D14', acento: '#FFD23F', big: 1, extra: 'barba' } },
    { id: 'lia', nome: 'LIA', desc: 'RAPIDA NOS CHUTES', forca: 1, veloc: 3, alcance: 2,
      vel: 50, dano: 0.85, alc: 14, combo: 4, especial: 'giro',
      look: { pele: '#F2C29B', cabelo: '#FF8A1A', camisa: '#1E7BFF', calca: '#2B2F45', sapato: '#F4F7FC', acento: '#39FF88', big: 0, extra: 'rabo' } },
    { id: 'teo', nome: 'TEO', desc: 'MECANICO DA CHAVE', forca: 2, veloc: 2, alcance: 3,
      vel: 42, dano: 1.0, alc: 18, combo: 3, especial: 'chave',
      look: { pele: '#8D5A3B', cabelo: '#1A1A1A', camisa: '#FFD23F', calca: '#2F6B4F', sapato: '#3A2414', acento: '#FF8A1A', big: 0, extra: 'bone', arma: 'chave' } }
  ];

  // ---------------- inimigos ----------------
  var TIPOS = {
    capanga: { nome: 'CAPANGA', hp: 30, vel: 26, dano: 8, alc: 13, pontos: 100,
      look: { pele: '#D9A07A', cabelo: '#2A1A10', camisa: '#5B6B3A', calca: '#3A3A3A', sapato: '#1A1A1A', acento: '#8A5CFF', big: 0, extra: 'colete' } },
    capanga2: { nome: 'CAPANGA', hp: 34, vel: 28, dano: 9, alc: 13, pontos: 120,
      look: { pele: '#A8714E', cabelo: '#C8323C', camisa: '#6B3A5B', calca: '#2B2F45', sapato: '#1A1A1A', acento: '#FFD23F', big: 0, extra: 'moicano' } },
    brutao: { nome: 'BRUTAO', hp: 75, vel: 18, dano: 15, alc: 16, pontos: 300, pesado: true,
      look: { pele: '#C98B63', cabelo: '#111', camisa: '#2B2F45', calca: '#5A4632', sapato: '#111', acento: '#FF4D6D', big: 2, extra: 'careca', arma: 'cassetete' } },
    raptor: { nome: 'RAPTOR', hp: 40, vel: 40, dano: 12, alc: 14, pontos: 250, dino: true,
      look: { corpo: '#4E9A3A', listra: '#2E6B24', barriga: '#C9D98A', olho: '#FFD23F' } },
    bronco: { nome: 'CACADOR BRONCO', hp: 240, vel: 22, dano: 14, alc: 34, pontos: 3000, pesado: true, chefe: true,
      look: { pele: '#C98B63', cabelo: '#6B4A2A', camisa: '#7A5A2A', calca: '#3A3A3A', sapato: '#1A1A1A', acento: '#FFD23F', big: 2, extra: 'chapeu', arma: 'chicote' } },
    garra: { nome: 'GARRA E SUA RAPTOR', hp: 280, vel: 30, dano: 16, alc: 16, pontos: 4000, pesado: true, chefe: true, dino: true, montado: true,
      look: { corpo: '#8A3A2E', listra: '#5A1E16', barriga: '#E8C08A', olho: '#39FF88' },
      piloto: { pele: '#D9A07A', cabelo: '#111', camisa: '#2B2F45', calca: '#2B2F45', sapato: '#111', acento: '#FF4D6D', big: 0, extra: 'capacete' } }
  };

  // ---------------- fases ----------------
  var FASES = [
    { nome: 'FASE 1 - SELVA', tema: 'selva', comprimento: 980,
      barris: [{ x: 230, y: 100, item: 'carne' }, { x: 430, y: 128, item: 'cano' }, { x: 640, y: 96, item: 'fruta' }, { x: 790, y: 124, item: 'carne' }],
      ondas: [
        { x: 90,  inimigos: ['capanga', 'capanga'] },
        { x: 290, inimigos: ['capanga', 'raptor', 'capanga2'] },
        { x: 500, inimigos: ['brutao', 'capanga', 'capanga'] },
        { x: 680, inimigos: ['raptor', 'raptor', 'capanga2', 'capanga'] },
        { x: 860, inimigos: ['bronco'], chefe: true }
      ] },
    { nome: 'FASE 2 - CIDADE ABANDONADA', tema: 'cidade', comprimento: 1080,
      barris: [{ x: 200, y: 120, item: 'osso' }, { x: 380, y: 96, item: 'carne' }, { x: 600, y: 130, item: 'cano' }, { x: 760, y: 100, item: 'carne' }, { x: 900, y: 120, item: 'fruta' }],
      ondas: [
        { x: 90,  inimigos: ['capanga2', 'capanga', 'raptor'] },
        { x: 290, inimigos: ['brutao', 'capanga2', 'capanga'] },
        { x: 470, inimigos: ['raptor', 'raptor', 'raptor'] },
        { x: 650, inimigos: ['brutao', 'brutao', 'capanga'] },
        { x: 820, inimigos: ['capanga2', 'capanga2', 'raptor', 'capanga'] },
        { x: 960, inimigos: ['garra'], chefe: true }
      ] }
  ];

  var ITENS = {
    carne: { cura: 45, pontos: 200, cor: '#C8323C' },
    fruta: { cura: 18, pontos: 100, cor: '#FF8A1A' },
    cano:  { arma: 'cano', usos: 10, pontos: 50 },
    osso:  { arma: 'osso', usos: 10, pontos: 50 }
  };

  // ---------------- estado ----------------
  var estado = 'titulo', tEstado = 0, relogio = 0, ultimo = 0;
  var escolha = 0, faseN = 0, fase = null, cam = 0, travaCam = null, ondaN = 0;
  var heroi = null, ents = [], itens = [], barris = [], efeitos = [], textos = [];
  var vidas = 3, pontos = 0, alvoHud = null, alvoHudT = 0, tremor = 0, goT = 0, novoRecorde = false;
  var chefeAtivo = null, reforcoT = 0;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // =========================================================
  //  DESENHO DOS PERSONAGENS (pixel art feita com retângulos)
  // =========================================================
  var PX, PY, PF;
  function R(dx, dy, w, h, c) {
    g.fillStyle = c;
    if (PF > 0) g.fillRect(Math.round(PX + dx), Math.round(PY + dy), w, h);
    else g.fillRect(Math.round(PX - dx - w), Math.round(PY + dy), w, h);
  }

  function sombra(x, y, larg) {
    g.fillStyle = COR.sombra;
    g.beginPath(); g.ellipse(Math.round(x), Math.round(y), larg, 2.2, 0, 0, Math.PI * 2); g.fill();
  }

  // pose: idle, anda, soco, soco2, chute, pulo, voadora, dor, caido, especial, prepara, agarra
  function desenhaHumano(x, y, f, L, pose, fr, arma, piscar) {
    if (piscar && Math.floor(relogio * 20) % 2) return;
    PX = x; PY = y; PF = f;
    var b = L.big || 0;
    var tw = 7 + b * 2, th = 8 + b, lh = 8 + b, hw = 6 + (b > 1 ? 1 : 0);
    var topo = -lh - th, cab = topo - 6;
    var pele = L.pele, cam1 = L.camisa, calca = L.calca, sap = L.sapato, cabelo = L.cabelo;

    if (pose === 'caido') {
      R(-10 - b, -4, 8 + b, 4, calca); R(-12 - b, -4, 2, 4, sap);
      R(-2, -5, tw + 2, 5, cam1);
      R(tw, -5, hw, 5, pele); R(tw, -5, hw, 2, cabelo);
      return;
    }
    var lean = 0, dyCorpo = 0;
    if (pose === 'dor') lean = -2;
    if (pose === 'prepara') lean = -1;
    if (pose === 'soco' || pose === 'soco2' || pose === 'agarra') lean = 1;
    if (pose === 'pulo' || pose === 'voadora') dyCorpo = 0;

    // pernas
    var legA = -Math.floor(tw / 2) + 1, legB = Math.floor(tw / 2) - 3;
    if (pose === 'anda') {
      var p = fr % 4, o = [1, 0, -1, 0][p];
      R(legA - o, -lh, 3, lh - (p === 1 ? 1 : 0), calca); R(legA - o, -2, 4, 2, sap);
      R(legB + o, -lh, 3, lh - (p === 3 ? 1 : 0), calca); R(legB + o, -2, 4, 2, sap);
    } else if (pose === 'chute' || pose === 'voadora') {
      R(legA, -lh, 3, lh - (pose === 'voadora' ? 3 : 0), calca); R(legA, -2 - (pose === 'voadora' ? 3 : 0), 4, 2, sap);
      R(legB, -lh, 9 + b, 3, calca); R(legB + 8 + b, -lh - 1, 3, 4, sap);
    } else if (pose === 'pulo') {
      R(legA, -lh, 3, lh - 3, calca); R(legA + 1, -5, 4, 2, sap);
      R(legB, -lh, 3, lh - 3, calca); R(legB + 1, -5, 4, 2, sap);
    } else {
      R(legA, -lh, 3, lh, calca); R(legA, -2, 4, 2, sap);
      R(legB, -lh, 3, lh, calca); R(legB, -2, 4, 2, sap);
    }
    // braço de trás
    var ombro = topo + 2 + dyCorpo;
    if (pose === 'especial') {
      R(-Math.floor(tw / 2) - 7, ombro, 7, 2, pele);
    } else if (pose === 'dor') {
      R(-Math.floor(tw / 2) - 1 + lean, ombro - 4, 2, 6, pele);
    } else {
      R(-Math.floor(tw / 2) - 1 + lean, ombro, 2, 6, shade(cam1));
    }
    // tronco
    R(-Math.floor(tw / 2) + lean, topo + dyCorpo, tw, th, cam1);
    if (L.extra === 'colete') { R(-Math.floor(tw / 2) + lean, topo + 1, 2, th - 1, L.acento); R(Math.floor(tw / 2) - 2 + lean, topo + 1, 2, th - 1, L.acento); }
    R(-Math.floor(tw / 2) + lean, topo + th - 1, tw, 1, shade(calca));   // cinto
    // cabeça
    var hx = -Math.floor(hw / 2) + lean + (pose === 'dor' ? -1 : 0);
    R(hx, cab, hw, 6, pele);
    R(hx + hw - 2, cab + 2, 1, 1, '#111');                                 // olho
    if (L.extra === 'barba') R(hx + 1, cab + 4, hw - 1, 2, cabelo);
    // cabelo / chapéu
    if (L.extra === 'careca') R(hx, cab, hw, 1, shade(pele));
    else if (L.extra === 'moicano') { R(hx + 2, cab - 2, 2, 3, cabelo); R(hx, cab, hw, 1, shade(pele)); }
    else if (L.extra === 'bone') { R(hx, cab - 1, hw, 2, L.acento); R(hx + hw - 1, cab, 3, 1, L.acento); }
    else if (L.extra === 'chapeu') { R(hx - 2, cab, hw + 4, 1, L.camisa); R(hx, cab - 3, hw, 3, shade(L.camisa)); }
    else if (L.extra === 'capacete') { R(hx - 1, cab - 1, hw + 1, 3, '#AEB9CF'); R(hx + hw - 2, cab + 1, 2, 2, '#39FF88'); }
    else { R(hx, cab - 1, hw, 2, cabelo); R(hx - 1, cab, 2, 3, cabelo); }
    if (L.extra === 'rabo') { R(hx - 3, cab + 1, 3, 2, cabelo); R(hx - 4, cab + 2, 2, 3, cabelo); }

    // braço da frente
    var fx = Math.floor(tw / 2) - 1 + lean;
    var mao = null;
    if (pose === 'soco' || pose === 'soco2' || pose === 'agarra') {
      var y0 = ombro + (pose === 'soco2' ? 2 : 0);
      R(fx, y0, 7, 2, pele); R(fx + 7, y0 - 1, 3, 3, L.acento);
      mao = { x: fx + 8, y: y0, h: true };
    } else if (pose === 'prepara') {
      R(fx - 2, ombro - 5, 2, 6, pele); mao = { x: fx - 1, y: ombro - 5, alto: true };
    } else if (pose === 'especial') {
      R(fx, ombro, 7, 2, pele); mao = { x: fx + 7, y: ombro, h: true };
    } else if (pose === 'dor') {
      R(fx, ombro - 4, 2, 6, pele);
    } else if (pose === 'pulo' || pose === 'voadora') {
      R(fx, ombro - 1, 4, 2, pele);
    } else {
      R(fx, ombro, 2, 6, pele); mao = { x: fx, y: ombro + 6 };
    }
    // arma na mão
    if (arma && mao) desenhaArma(arma, mao);
  }

  function desenhaArma(arma, m) {
    var cores = { cano: ['#AEB9CF', '#6F7EA3'], osso: ['#F4EED8', '#C9BFA0'], chave: ['#C9D2E0', '#7A869E'],
                  cassetete: ['#2B1D14', '#111'], chicote: ['#5A3A1A', '#3A2414'] };
    var c = cores[arma] || cores.cano;
    if (arma === 'chicote') return;              // o chicote aparece só no ataque
    if (m.h) {                                   // braço esticado: arma na horizontal
      R(m.x, m.y, 10, 2, c[0]); R(m.x + 9, m.y - 1, 2, 4, c[1]);
      if (arma === 'osso') { R(m.x + 9, m.y - 2, 3, 2, c[0]); R(m.x + 9, m.y + 2, 3, 2, c[0]); }
      if (arma === 'chave') { R(m.x + 9, m.y - 2, 3, 2, c[0]); R(m.x + 11, m.y - 1, 1, 1, c[1]); }
    } else if (m.alto) {
      R(m.x - 1, m.y - 9, 2, 10, c[0]); R(m.x - 2, m.y - 10, 4, 2, c[1]);
    } else {
      R(m.x, m.y - 8, 2, 10, c[0]); R(m.x - 1, m.y - 9, 4, 2, c[1]);
    }
  }

  function desenhaRaptor(x, y, f, L, pose, fr, piscar, escala) {
    if (piscar && Math.floor(relogio * 20) % 2) return;
    PX = x; PY = y; PF = f;
    var s = escala || 1;
    if (pose === 'caido') {
      R(-12 * s, -5 * s, 24 * s, 5 * s, L.corpo); R(-12 * s, -2 * s, 24 * s, 2 * s, L.barriga); R(10 * s, -7 * s, 5 * s, 3 * s, L.corpo);
      return;
    }
    var bob = (pose === 'anda' && fr % 2) ? -1 : 0;
    var abaixa = (pose === 'prepara') ? 2 : 0;
    var by = -14 * s + bob + abaixa;
    // cauda
    R(-16 * s, by + 2, 7 * s, 2 * s, L.corpo); R(-20 * s, by + 3, 5 * s, 1 * s + 1, L.corpo);
    // pernas
    var p = fr % 4, o = pose === 'anda' || pose === 'investida' ? [2, 0, -2, 0][p] : 0;
    R(-4 * s + o, by + 6 * s, 2 * s, 8 * s - abaixa, L.listra); R(-5 * s + o, -1, 4 * s, 1 + s, L.listra);
    R(2 * s - o, by + 6 * s, 2 * s, 8 * s - abaixa, L.corpo); R(2 * s - o, -1, 4 * s, 1 + s, L.corpo);
    // corpo
    R(-9 * s, by, 15 * s, 7 * s, L.corpo); R(-7 * s, by + 5 * s, 12 * s, 2 * s, L.barriga);
    R(-6 * s, by, 2 * s, 3 * s, L.listra); R(-1 * s, by, 2 * s, 3 * s, L.listra);
    // braços
    R(5 * s, by + 4 * s, 3 * s, 1 * s + 1, L.listra);
    // pescoço e cabeça
    var boca = (pose === 'ataca' || pose === 'investida' || pose === 'ruge') ? 2 * s : 0;
    R(5 * s, by - 4 * s, 3 * s, 5 * s, L.corpo);
    R(6 * s, by - 7 * s, 8 * s, 3 * s, L.corpo);
    R(7 * s, by - 4 * s + boca, 7 * s, 2 * s, L.barriga);
    R(11 * s, by - 6 * s, 1 * s + 1, 1 * s, L.olho);
    if (boca) { R(13 * s, by - 4 * s, 1, boca, '#fff'); R(10 * s, by - 4 * s, 1, boca, '#fff'); }
  }

  function shade(hex) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) * 0.7, gg = ((n >> 8) & 255) * 0.7, b = (n & 255) * 0.7;
    return 'rgb(' + (r | 0) + ',' + (gg | 0) + ',' + (b | 0) + ')';
  }

  // =========================================================
  //  CENÁRIOS
  // =========================================================
  function hash(n) { n = (n << 13) ^ n; return ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 0x7fffffff; }

  function desenhaCenario() {
    if (fase.tema === 'selva') cenarioSelva(); else cenarioCidade();
  }

  function cenarioSelva() {
    var grd = g.createLinearGradient(0, HUD, 0, CHAO_MIN);
    grd.addColorStop(0, '#3E7FD9'); grd.addColorStop(1, '#BDE3FF');
    g.fillStyle = grd; g.fillRect(0, HUD, W, CHAO_MIN - HUD);
    // vulcão ao fundo
    var vx = 110 - cam * 0.05;
    g.fillStyle = '#6E5A7A';
    g.beginPath(); g.moveTo(vx - 40, 64); g.lineTo(vx - 8, 30); g.lineTo(vx + 6, 30); g.lineTo(vx + 40, 64); g.fill();
    g.fillStyle = '#FF8A1A'; g.fillRect(Math.round(vx - 6), 30, 10, 2);
    g.fillStyle = 'rgba(220,220,230,.7)';
    for (var i = 0; i < 3; i++) { var fy = 26 - i * 5 - ((relogio * 6) % 5); g.beginPath(); g.arc(vx - 1 + i * 3, fy, 3 + i, 0, 6.3); g.fill(); }
    // montanhas
    g.fillStyle = '#2F7A55';
    for (var m = -1; m < 6; m++) {
      var mx = m * 48 - (cam * 0.2) % 48;
      g.beginPath(); g.moveTo(mx, 70); g.lineTo(mx + 24, 46 + hash(m + Math.floor(cam * 0.2 / 48)) * 10); g.lineTo(mx + 48, 70); g.fill();
    }
    g.fillStyle = '#226B45'; g.fillRect(0, 66, W, CHAO_MIN - 66);
    // palmeiras
    var passo = 52, base = Math.floor((cam * 0.6) / passo);
    for (var k = -1; k < 5; k++) {
      var id = base + k, px = id * passo - cam * 0.6 + hash(id) * 20, alto = 26 + hash(id + 9) * 14;
      g.fillStyle = '#7A4E2A';
      for (var t = 0; t < alto; t += 3) g.fillRect(Math.round(px + Math.sin(t / 9) * 2), CHAO_MIN - 2 - t, 3, 3);
      var tx = Math.round(px + Math.sin(alto / 9) * 2), ty = CHAO_MIN - 2 - alto;
      g.fillStyle = '#2FA84F';
      g.fillRect(tx - 10, ty, 23, 3); g.fillRect(tx - 13, ty + 2, 5, 3); g.fillRect(tx + 11, ty + 2, 5, 3);
      g.fillStyle = '#1F7A3A'; g.fillRect(tx - 6, ty - 3, 15, 3); g.fillRect(tx - 2, ty + 3, 7, 2);
    }
    // chão de terra
    g.fillStyle = '#9A6A3A'; g.fillRect(0, CHAO_MIN - 6, W, H - CHAO_MIN + 6);
    g.fillStyle = '#3FA862'; g.fillRect(0, CHAO_MIN - 6, W, 4);
    g.fillStyle = '#2F8F4E'; g.fillRect(0, CHAO_MIN - 3, W, 2);
    var base2 = Math.floor(cam / 16);
    for (var q = -1; q < 12; q++) {
      var id2 = base2 + q, qx = id2 * 16 - cam;
      g.fillStyle = '#85582E'; g.fillRect(Math.round(qx + hash(id2) * 10), Math.round(CHAO_MIN + 6 + hash(id2 + 3) * 46), 4, 2);
      if (hash(id2 + 7) > 0.7) { g.fillStyle = '#7A7A7A'; g.fillRect(Math.round(qx + 4), Math.round(CHAO_MIN + hash(id2 + 5) * 50), 5, 3); }
    }
    // marcas de pneu
    g.fillStyle = '#87592F';
    for (var s = -1; s < 10; s++) { var sx = s * 20 - cam % 20; g.fillRect(sx, 112, 12, 1); g.fillRect(sx + 6, 118, 12, 1); }
  }

  function cenarioCidade() {
    var grd = g.createLinearGradient(0, HUD, 0, CHAO_MIN);
    grd.addColorStop(0, '#2A1550'); grd.addColorStop(0.6, '#B8457A'); grd.addColorStop(1, '#FF9A4A');
    g.fillStyle = grd; g.fillRect(0, HUD, W, CHAO_MIN - HUD);
    g.fillStyle = '#FFD7A0'; g.beginPath(); g.arc(122 - cam * 0.03, 52, 9, 0, 6.3); g.fill();
    // prédios distantes
    var passo = 26, base = Math.floor((cam * 0.25) / passo);
    for (var k = -1; k < 8; k++) {
      var id = base + k, px = id * passo - cam * 0.25, alto = 20 + hash(id) * 30;
      g.fillStyle = '#3A2A5A'; g.fillRect(Math.round(px), Math.round(CHAO_MIN - 8 - alto), 22, Math.round(alto));
      g.fillStyle = '#2A1E44'; g.fillRect(Math.round(px + 16), Math.round(CHAO_MIN - 8 - alto + hash(id + 2) * 6), 6, 4);
    }
    // prédios em ruínas (meio)
    var passo2 = 44, base2 = Math.floor((cam * 0.55) / passo2);
    for (var j = -1; j < 6; j++) {
      var id2 = base2 + j, qx = Math.round(id2 * passo2 - cam * 0.55), a2 = 30 + hash(id2 + 11) * 20;
      var topo = Math.round(CHAO_MIN - 6 - a2);
      g.fillStyle = '#4A4660'; g.fillRect(qx, topo, 34, Math.round(a2));
      g.fillStyle = '#2E2B40'; g.fillRect(qx + 24, topo - 4, 10, 4); g.fillRect(qx, topo, 6, 3);
      for (var wy = topo + 4; wy < CHAO_MIN - 12; wy += 7)
        for (var wx = qx + 3; wx < qx + 31; wx += 7) {
          var h2 = hash(wx * 7 + wy);
          g.fillStyle = h2 > 0.85 ? '#FFD23F' : h2 > 0.5 ? '#1E1B2E' : '#36324A'; g.fillRect(wx, wy, 4, 4);
        }
      g.fillStyle = '#2FA84F';                                        // trepadeiras
      for (var v = 0; v < 4; v++) g.fillRect(qx + 2 + v * 8, topo + hash(id2 + v) * 6, 2, Math.round(6 + hash(id2 * 3 + v) * 18));
    }
    // calçada e asfalto
    g.fillStyle = '#8C8FA3'; g.fillRect(0, CHAO_MIN - 8, W, 6);
    g.fillStyle = '#6F7286'; g.fillRect(0, CHAO_MIN - 2, W, 2);
    g.fillStyle = '#44475A'; g.fillRect(0, CHAO_MIN, W, H - CHAO_MIN);
    for (var s = -1; s < 9; s++) { var sx = s * 22 - cam % 22; g.fillStyle = '#E8C44A'; g.fillRect(Math.round(sx), 111, 11, 2); }
    var b3 = Math.floor(cam / 30);
    for (var r = -1; r < 7; r++) {                                   // rachaduras e carros quebrados
      var id3 = b3 + r, rx = Math.round(id3 * 30 - cam);
      g.fillStyle = '#34364A'; g.fillRect(rx + Math.round(hash(id3) * 20), Math.round(CHAO_MIN + 4 + hash(id3 + 1) * 48), 6, 1);
    }
    var b4 = Math.floor((cam * 0.9) / 170);
    for (var c = -1; c < 3; c++) {
      var id4 = b4 + c, cx = Math.round(id4 * 170 - cam * 0.9 + 60);
      carroQuebrado(cx, CHAO_MIN - 2, hash(id4 + 40) > 0.5 ? '#3E6BB8' : '#B8433E');
    }
  }

  function carroQuebrado(x, y, cor) {
    g.fillStyle = '#1E1B2E'; g.fillRect(x + 3, y - 2, 6, 3); g.fillRect(x + 21, y - 2, 6, 3);
    g.fillStyle = cor; g.fillRect(x, y - 9, 30, 7); g.fillRect(x + 7, y - 14, 15, 5);
    g.fillStyle = '#9FC4E8'; g.fillRect(x + 9, y - 13, 5, 3);
    g.fillStyle = '#1E1B2E'; g.fillRect(x + 15, y - 13, 5, 3);
    g.fillStyle = shade(cor); g.fillRect(x, y - 4, 30, 2);
    g.fillStyle = '#FF8A1A'; g.fillRect(x + 26, y - 8, 2, 2);
  }

  // =========================================================
  //  ENTIDADES
  // =========================================================
  function novoHeroi(h) {
    return { time: 'heroi', h: h, x: cam + 30, y: 110, z: 0, vx: 0, vy: 0, vz: 0, f: 1, hp: 100, max: 100,
             st: 'idle', t: 0, fr: 0, combo: 0, comboT: 0, inv: 1.5, arma: h.look.arma || null, usos: 0, look: h.look, acertou: false };
  }

  function novoInimigo(tipo, lado) {
    var T = TIPOS[tipo];
    var x = lado > 0 ? cam + W + 14 : cam - 14;
    var e = { time: 'mal', tipo: tipo, T: T, x: x, y: rnd(CHAO_MIN + 4, CHAO_MAX - 4), z: 0, vx: 0, vy: 0, vz: 0, f: -lado,
              hp: T.hp, max: T.hp, st: 'entra', t: rnd(0, 0.6), fr: 0, cool: rnd(0.4, 1.4), inv: 0, golpes: 0, look: T.look,
              arma: T.look.arma || null, acertou: false };
    if (T.chefe) { e.x = cam + W - 30; e.y = 112; e.st = 'apresenta'; e.t = 1.6; chefeAtivo = e; alvoHud = e; alvoHudT = 999; rugido(); }
    return e;
  }

  function vivos() { return ents.filter(function (e) { return e.time === 'mal' && e.st !== 'morto'; }); }

  // ---------------- golpes ----------------
  function golpe(atq, alcance, profund, dano, derruba, tipoGolpe, todosLados) {
    var acertou = false;
    var alvos = atq.time === 'heroi' ? ents.filter(function (e) { return e.time === 'mal'; }) : [heroi];
    alvos.forEach(function (a) {
      if (!a || a.st === 'morto' || a.st === 'caido' || a.st === 'levanta' || a.inv > 0) return;
      var dx = (a.x - atq.x) * atq.f, dy = Math.abs(a.y - atq.y), dz = Math.abs(a.z - atq.z);
      var noAlcance = todosLados ? Math.abs(a.x - atq.x) <= alcance : (dx >= -4 && dx <= alcance);
      if (noAlcance && dy <= profund && dz <= 14) {
        acertou = true;
        aplicaDano(a, dano, derruba, todosLados ? (a.x >= atq.x ? 1 : -1) : atq.f, tipoGolpe);
      }
    });
    if (atq.time === 'heroi') {
      barris.forEach(function (b) {
        if (b.quebrado) return;
        var dx = (b.x - atq.x) * atq.f;
        if ((todosLados ? Math.abs(b.x - atq.x) <= alcance : dx >= -4 && dx <= alcance + 4) && Math.abs(b.y - atq.y) <= profund + 2) {
          quebraBarril(b); acertou = true;
        }
      });
      if (acertou && atq.arma && atq.arma !== atq.h.look.arma) {
        atq.usos--;
        if (atq.usos <= 0) { faisca(atq.x + atq.f * 10, atq.y - 14, '#AEB9CF', 8); textoFlutua(atq.x, atq.y - 30, 'QUEBROU!', COR.apagado); atq.arma = (atq.h.look.arma || null); }
      }
    }
    return acertou;
  }

  function aplicaDano(a, dano, derruba, dir, tipoGolpe) {
    dano = Math.round(dano);
    a.hp -= dano;
    tremor = derruba ? 0.18 : 0.08;
    faisca((a.x + (a.time === 'heroi' ? 0 : -dir * 2)), a.y - 14 - a.z, derruba ? COR.amarelo : COR.branco, derruba ? 10 : 6);
    somGolpe(derruba);
    if (a.time === 'mal') {
      pontos += 10;
      alvoHud = a; alvoHudT = a.T.chefe ? 999 : 2.5;
      a.golpes++;
      if (a.T.pesado && !derruba && a.hp > 0 && a.golpes % 3 !== 0) {    // pesados aguentam golpes leves
        a.flash = 0.1; return;
      }
    }
    if (a.hp <= 0 || derruba) {
      a.st = 'cai'; a.vz = 70; a.z = Math.max(a.z, 1); a.vx = dir * (a.T && a.T.chefe ? 40 : 60); a.vy = 0; a.t = 0;
      if (a.time === 'heroi') { a.combo = 0; }
    } else {
      a.st = 'dor'; a.t = 0.28; a.vx = dir * 30;
    }
  }

  function morre(e) {
    e.st = 'morto'; e.t = 0.9;
    pontos += e.T.pontos;
    textoFlutua(e.x, e.y - 28, '+' + e.T.pontos, COR.amarelo);
    if (e.T.chefe) {
      chefeAtivo = null;
      vivos().forEach(function (o) { if (o !== e) { o.hp = 0; o.st = 'cai'; o.vz = 60; o.z = 1; o.vx = (o.x > e.x ? 1 : -1) * 50; } });
      SOM.melodia([392, 523, 659, 784, 1046], 110);
    }
  }

  function quebraBarril(b) {
    b.quebrado = true;
    faisca(b.x, b.y - 8, '#C8823A', 12);
    SOM.beep(160, 0.12, 'square', 0.25, -60);
    itens.push({ tipo: b.item, x: b.x, y: b.y, z: 10, vz: 40, t: 0 });
    pontos += 20;
  }

  // ---------------- efeitos ----------------
  function faisca(x, y, cor, n) {
    for (var i = 0; i < n; i++) efeitos.push({ x: x, y: y, vx: rnd(-50, 50), vy: rnd(-60, 10), t: rnd(0.2, 0.45), cor: cor });
  }
  function onda(x, y, raio) { efeitos.push({ onda: true, x: x, y: y, r: 2, max: raio, t: 0.35 }); }
  function textoFlutua(x, y, txt, cor) { textos.push({ x: x, y: y, txt: txt, cor: cor, t: 1 }); }

  function somGolpe(forte) {
    if (forte) { SOM.beep(140, 0.12, 'square', 0.32, -70); SOM.beep(70, 0.15, 'sawtooth', 0.2, -30); }
    else SOM.beep(220, 0.06, 'square', 0.25, -90);
  }
  function somVento() { SOM.beep(520, 0.04, 'triangle', 0.1, -200); }
  function rugido() { SOM.beep(110, 0.45, 'sawtooth', 0.28, 60); setTimeout(function () { SOM.beep(80, 0.35, 'sawtooth', 0.22, -30); }, 180); }

  // =========================================================
  //  LÓGICA DO HERÓI
  // =========================================================
  function atualizaHeroi(dt) {
    var p = heroi, h = p.h;
    if (p.inv > 0) p.inv -= dt;
    p.t -= dt;
    if (p.comboT > 0) { p.comboT -= dt; if (p.comboT <= 0) p.combo = 0; }

    if (p.st === 'cai') { fisicaQueda(p, dt); return; }
    if (p.st === 'caido') {
      if (p.t <= 0) {
        if (p.hp <= 0) { perdeVida(); return; }
        p.st = 'levanta'; p.t = 0.35;
      }
      return;
    }
    if (p.st === 'levanta') { if (p.t <= 0) { p.st = 'idle'; p.inv = 1.0; } return; }
    if (p.st === 'dor') { p.x += p.vx * dt; p.vx *= 0.85; limitaHeroi(); if (p.t <= 0) p.st = 'idle'; return; }

    // no ar
    if (p.z > 0 || p.vz > 0) {
      p.vz -= 420 * dt; p.z += p.vz * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.st === 'voadora' && !p.acertou) {
        if (golpe(p, h.alc + 2, 8, 12 * h.dano + (p.arma ? 4 : 0), true, 'voadora')) p.acertou = true;
      }
      limitaHeroi();
      if (p.z <= 0) { p.z = 0; p.vz = 0; p.st = 'idle'; p.t = 0.08; }
      return;
    }

    if (p.st === 'soco' || p.st === 'soco2' || p.st === 'chute' || p.st === 'especial' || p.st === 'avanco' || p.st === 'pega') {
      if (p.st === 'especial') especialFrame(p, dt);
      if (p.st === 'avanco') { p.x += p.f * 90 * dt; limitaHeroi(); if (!p.acertou && golpe(p, h.alc, 8, 12 * h.dano, true, 'avanco')) p.acertou = true; }
      if (p.t <= 0) { p.st = 'idle'; p.t = 0; }
      return;
    }

    // andar
    var corre = IN.down.y;
    var vel = h.vel * (corre ? 1.6 : 1);
    var mx = (IN.down.right ? 1 : 0) - (IN.down.left ? 1 : 0);
    var my = (IN.down.down ? 1 : 0) - (IN.down.up ? 1 : 0);
    if (mx) p.f = mx;
    p.x += mx * vel * dt; p.y += my * vel * 0.62 * dt;
    limitaHeroi();
    p.st = (mx || my) ? 'anda' : 'idle';
    p.correndo = corre && (mx !== 0);
    if (mx || my) p.fr = Math.floor(relogio * (corre ? 12 : 8));
  }

  function limitaHeroi() {
    var p = heroi;
    var minX = travaCam !== null ? travaCam + 6 : cam + 6;
    var maxX = travaCam !== null ? travaCam + W - 6 : Math.min(fase.comprimento + W - 10, cam + W - 6);
    p.x = clamp(p.x, minX, maxX);
    p.y = clamp(p.y, CHAO_MIN, CHAO_MAX);
  }

  function apertouHeroi(b) {
    var p = heroi, h = p.h;
    if (!p || ['cai', 'caido', 'levanta', 'dor'].indexOf(p.st) >= 0) return;
    var noAr = p.z > 0 || p.vz > 0;
    if (b === 'b' && !noAr && ['idle', 'anda'].indexOf(p.st) >= 0) {
      var mx = (IN.down.right ? 1 : 0) - (IN.down.left ? 1 : 0), my = (IN.down.down ? 1 : 0) - (IN.down.up ? 1 : 0);
      p.vz = 150; p.z = 0.1; p.vx = mx * h.vel * (IN.down.y ? 1.5 : 1.1); p.vy = my * h.vel * 0.5; p.st = 'pulo'; p.acertou = false;
      SOM.beep(330, 0.08, 'triangle', 0.18, 300);
      return;
    }
    if (b === 'a' && noAr && p.st === 'pulo') { p.st = 'voadora'; p.acertou = false; somVento(); return; }
    if (b === 'a' && !noAr && ['idle', 'anda'].indexOf(p.st) >= 0) {
      // pega item embaixo dos pés
      for (var i = 0; i < itens.length; i++) {
        var it = itens[i];
        if (it.z <= 0 && Math.abs(it.x - p.x) < 10 && Math.abs(it.y - p.y) < 7) { pegaItem(it, i); p.st = 'pega'; p.t = 0.18; return; }
      }
      if (p.correndo) { p.st = 'avanco'; p.t = 0.3; p.acertou = false; somVento(); return; }
      var ultimoGolpe = p.combo >= h.combo - 1;
      var dano = (ultimoGolpe ? 11 : 6) * h.dano + (p.arma ? 5 : 0);
      var alc = h.alc + (p.arma && p.arma !== h.look.arma ? 6 : 0);
      if (h.id === 'lia' && p.combo >= 2) p.st = 'chute';
      else p.st = (p.combo % 2) ? 'soco2' : 'soco';
      if (ultimoGolpe && h.id !== 'lia') p.st = h.id === 'rex' ? 'soco2' : 'chute';
      p.t = ultimoGolpe ? 0.3 : 0.18;
      somVento();
      golpe(p, alc, 7, dano, ultimoGolpe, p.st);
      p.combo = ultimoGolpe ? 0 : p.combo + 1;
      p.comboT = 0.45;
      return;
    }
    if (b === 'x' && !noAr && ['idle', 'anda', 'soco', 'soco2'].indexOf(p.st) >= 0) {
      if (p.hp <= 8) { textoFlutua(p.x, p.y - 30, 'SEM ENERGIA', COR.vermelho); return; }
      p.hp -= 6;
      p.st = 'especial'; p.t = h.especial === 'giro' ? 0.5 : 0.4; p.inv = Math.max(p.inv, p.t + 0.1); p.acertou = false; p.espT = 0;
      if (h.especial === 'terremoto') { SOM.beep(80, 0.4, 'sawtooth', 0.35, -40); }
      else SOM.beep(600, 0.25, 'triangle', 0.2, -400);
    }
  }

  function especialFrame(p, dt) {
    var h = p.h;
    p.espT += dt;
    if (h.especial === 'terremoto') {
      if (!p.acertou && p.espT > 0.15) {
        p.acertou = true; tremor = 0.35; onda(p.x, p.y, 40);
        golpe(p, 40, 14, 16 * h.dano, true, 'especial', true);
      }
    } else if (h.especial === 'giro') {
      p.x += p.f * 40 * dt; limitaHeroi();
      if (Math.floor(p.espT * 10) !== Math.floor((p.espT - dt) * 10)) p.f = -p.f;
      if (Math.floor(p.espT * 8) !== Math.floor((p.espT - dt) * 8)) golpe(p, 22, 10, 7, p.espT > 0.38, 'especial', true);
    } else {
      if (!p.acertou && p.espT > 0.12) {
        p.acertou = true; onda(p.x + p.f * 18, p.y, 20);
        golpe(p, 32, 12, 18 * h.dano, true, 'especial');
      }
    }
  }

  function pegaItem(it, i) {
    var I = ITENS[it.tipo];
    itens.splice(i, 1);
    pontos += I.pontos;
    if (I.cura) {
      heroi.hp = Math.min(heroi.max, heroi.hp + I.cura);
      textoFlutua(heroi.x, heroi.y - 30, '+' + I.cura + ' VIDA', COR.verde);
      SOM.melodia([523, 659, 784], 70);
    } else {
      heroi.arma = I.arma; heroi.usos = I.usos;
      textoFlutua(heroi.x, heroi.y - 30, I.arma.toUpperCase() + '!', COR.amarelo);
      SOM.melodia([440, 660], 70);
    }
  }

  function perdeVida() {
    vidas--;
    if (vidas < 0) { fimDeJogo(); return; }
    heroi.hp = heroi.max; heroi.st = 'pulo'; heroi.z = 60; heroi.vz = 0; heroi.inv = 2.5; heroi.arma = heroi.h.look.arma || null;
    heroi.x = (travaCam !== null ? travaCam : cam) + 40; heroi.vx = 0; heroi.vy = 0;
    vivos().forEach(function (e) { if (!e.T.chefe) { e.st = 'cai'; e.vz = 50; e.z = 1; e.vx = (e.x > heroi.x ? 1 : -1) * 50; } });
    textoFlutua(heroi.x, 50, 'VAMOS LA!', COR.amarelo);
  }

  // =========================================================
  //  INTELIGÊNCIA DOS INIMIGOS
  // =========================================================
  function atualizaInimigo(e, dt) {
    var p = heroi, T = e.T;
    e.t -= dt; if (e.inv > 0) e.inv -= dt; if (e.flash > 0) e.flash -= dt;
    if (e.st === 'morto') { e.t -= 0; return; }
    if (e.st === 'cai') { fisicaQueda(e, dt); return; }
    if (e.st === 'caido') {
      if (e.t <= 0) {
        if (e.hp <= 0) { morre(e); return; }
        e.st = 'levanta'; e.t = 0.4;
      }
      return;
    }
    if (e.st === 'levanta') { if (e.t <= 0) { e.st = 'anda'; e.inv = 0.5; e.cool = rnd(0.3, 0.9); } return; }
    if (e.st === 'dor') { e.x += e.vx * dt; e.vx *= 0.85; if (e.t <= 0) { e.st = 'anda'; e.cool = Math.max(e.cool, 0.35); } return; }
    if (e.st === 'apresenta') { if (e.t <= 0) e.st = 'anda'; return; }
    if (e.st === 'entra') { if (e.t <= 0) e.st = 'anda'; else return; }

    var dx = p.x - e.x, dy = p.y - e.y;
    if (e.st === 'prepara') {
      if (e.t <= 0) {
        if (T.dino || e.tipo === 'garra') { e.st = 'investida'; e.t = e.tipo === 'garra' ? 0.9 : 0.55; e.vx = e.f * (e.tipo === 'garra' ? 130 : 115); e.acertou = false; rugido(); }
        else if (e.tipo === 'bronco' && e.ataque === 'chicote') { e.st = 'ataca'; e.t = 0.35; e.acertou = false; SOM.beep(900, 0.08, 'square', 0.2, -700); }
        else { e.st = 'ataca'; e.t = 0.22; e.acertou = false; }
      }
      return;
    }
    if (e.st === 'ataca') {
      if (!e.acertou && e.t < (e.ataque === 'chicote' ? 0.25 : 0.16)) {
        e.acertou = true;
        if (e.ataque === 'chicote') golpe(e, 38, 7, T.dano, true, 'chicote');
        else golpe(e, T.alc, 7, T.dano, e.tipo === 'brutao' || e.tipo === 'bronco', 'soco');
      }
      if (e.t <= 0) { e.st = 'anda'; e.cool = T.chefe ? rnd(0.6, 1.1) : rnd(0.8, 1.6); }
      return;
    }
    if (e.st === 'investida') {
      e.x += e.vx * dt; e.fr = Math.floor(relogio * 14);
      if (!e.acertou && golpe(e, 12, 8, T.dano, true, 'investida')) e.acertou = true;
      var minX = (travaCam !== null ? travaCam : cam) - 20, maxX = (travaCam !== null ? travaCam : cam) + W + 20;
      if (e.t <= 0 || e.x < minX || e.x > maxX) { e.st = 'anda'; e.cool = rnd(0.9, 1.6); e.x = clamp(e.x, minX + 8, maxX - 8); }
      return;
    }

    // ----- andando / se posicionando -----
    e.cool -= dt;
    var atacantes = vivos().filter(function (o) { return o !== e && (o.st === 'prepara' || o.st === 'ataca' || o.st === 'investida'); }).length;
    var lado = e.x < p.x ? -1 : 1;
    var dist = T.dino && !T.montado ? 56 : (e.tipo === 'bronco' ? 30 : T.alc - 2);
    if (e.tipo === 'garra') dist = 70;
    var viewL = (travaCam !== null ? travaCam : cam) + 10, viewR = viewL + W - 20;
    var distUsada = (atacantes >= 2 && !T.chefe) ? 44 : dist;
    var alvoX = p.x + lado * distUsada, alvoY = p.y;
    if (alvoX < viewL || alvoX > viewR) {                 // não fica fora da tela: troca de lado
      var outro = p.x - lado * distUsada;
      if (outro >= viewL && outro <= viewR) { alvoX = outro; lado = -lado; }
      else alvoX = clamp(alvoX, viewL, viewR);
    }
    if (atacantes >= 2 && !T.chefe) alvoY = p.y + (e.y < p.y ? -14 : 14);
    var ex = alvoX - e.x, ey = alvoY - e.y;
    var v = T.vel;
    if (Math.abs(ex) > 2) e.x += Math.sign(ex) * Math.min(Math.abs(ex), v * dt);
    if (Math.abs(ey) > 1) e.y += Math.sign(ey) * Math.min(Math.abs(ey), v * 0.6 * dt);
    e.y = clamp(e.y, CHAO_MIN, CHAO_MAX);
    e.f = dx >= 0 ? 1 : -1;
    e.anda = Math.abs(ex) > 2 || Math.abs(ey) > 1;
    if (e.anda) e.fr = Math.floor(relogio * 8);
    var alinhado = Math.abs(dy) < 5 && Math.abs(Math.abs(dx) - dist) < 8 && e.x >= viewL - 6 && e.x <= viewR + 6;
    if (alinhado && e.cool <= 0 && atacantes < 2 && p.st !== 'caido' && p.st !== 'cai') {
      e.st = 'prepara';
      e.ataque = null;
      if (e.tipo === 'bronco') { e.ataque = Math.abs(dx) > 20 ? 'chicote' : 'soco'; }
      e.t = T.dino ? 0.45 : (e.tipo === 'brutao' ? 0.5 : 0.35);
      if (T.dino) SOM.beep(200, 0.15, 'sawtooth', 0.15, 80);
    }
    // chefe chama reforços quando está fraco
    if (T.chefe && e.hp < e.max * 0.5) {
      reforcoT -= dt;
      if (reforcoT <= 0 && vivos().length < 3) {
        reforcoT = 7;
        ents.push(novoInimigo(Math.random() < 0.5 ? 'capanga' : 'capanga2', Math.random() < 0.5 ? -1 : 1));
      }
    }
  }

  function fisicaQueda(a, dt) {
    a.vz -= 300 * dt; a.z += a.vz * dt; a.x += a.vx * dt; a.vx *= 0.97;
    if (a.time === 'heroi') limitaHeroi();
    if (a.z <= 0) {
      a.z = 0;
      if (Math.abs(a.vz) > 50) { a.vz = -a.vz * 0.3; SOM.beep(90, 0.06, 'square', 0.2, -20); }
      else { a.vz = 0; a.vx = 0; a.st = 'caido'; a.t = a.time === 'heroi' ? 0.7 : (a.hp <= 0 ? 0.6 : 0.9); }
    }
  }

  // =========================================================
  //  FLUXO DO JOGO
  // =========================================================
  function novoJogo() {
    vidas = 3; pontos = 0; novoRecorde = false;
    comecaFase(0);
  }

  function comecaFase(n) {
    faseN = n; fase = FASES[n];
    cam = 0; travaCam = null; ondaN = 0; chefeAtivo = null; reforcoT = 0;
    ents = []; itens = []; efeitos = []; textos = [];
    barris = fase.barris.map(function (b) { return { x: b.x, y: b.y, item: b.item, quebrado: false }; });
    var hp = heroi ? heroi.hp : 100;
    heroi = novoHeroi(HEROIS[escolha]);
    if (n > 0) heroi.hp = Math.max(hp, 60);
    alvoHud = null;
    estado = 'cartaz'; tEstado = 0;
    SOM.melodia([262, 330, 392, 523], 120);
  }

  function atualizaFase(dt) {
    // dispara ondas
    var o = fase.ondas[ondaN];
    if (travaCam === null && o && heroi.x >= o.x + 60) {
      travaCam = clamp(o.x, 0, fase.comprimento);
      cam = travaCam;
      o.inimigos.forEach(function (tipo, i) {
        var lado = TIPOS[tipo].chefe ? 1 : (i % 2 ? -1 : 1);
        var e = novoInimigo(tipo, lado);
        if (!TIPOS[tipo].chefe) { e.t = i * 0.5; e.x = lado > 0 ? travaCam + W + 14 + i * 6 : travaCam - 14 - i * 6; }
        ents.push(e);
      });
    }
    // onda terminou
    if (travaCam !== null && vivos().length === 0) {
      var eraChefe = o && o.chefe;
      travaCam = null; ondaN++;
      if (eraChefe) { estado = 'vitoria'; tEstado = 0; pontos += 1000 + heroi.hp * 10; return; }
      goT = 2.5; SOM.melodia([523, 659], 90);
    }
    // câmera
    if (travaCam === null) {
      var alvo = clamp(heroi.x - 64, 0, fase.comprimento);
      if (alvo > cam) cam += Math.min(alvo - cam, 90 * dt);
    }
    ents = ents.filter(function (e) { return !(e.st === 'morto' && e.t < -0.3); });
  }

  function fimDeJogo() {
    estado = 'fim'; tEstado = 0;
    if (pontos > recorde) { recorde = pontos; novoRecorde = true; try { localStorage.setItem(CHAVE, String(recorde)); } catch (e) {} }
    SOM.melodia([392, 330, 262, 196], 180);
  }

  // ---------------- entrada ----------------
  IN.on('press', function (b) {
    if (estado === 'titulo') { if ((b === 'start' || b === 'a') && tEstado > 0.5) { estado = 'escolha'; tEstado = 0; SOM.beep(660, 0.08, 'square', 0.2); } return; }
    if (estado === 'escolha') {
      if (b === 'left') { escolha = (escolha + 2) % 3; SOM.beep(440, 0.05, 'square', 0.15); }
      if (b === 'right') { escolha = (escolha + 1) % 3; SOM.beep(440, 0.05, 'square', 0.15); }
      if ((b === 'a' || b === 'start') && tEstado > 0.3) novoJogo();
      return;
    }
    if (estado === 'cartaz') { if ((b === 'a' || b === 'start') && tEstado > 0.6) estado = 'jogo'; return; }
    if (estado === 'vitoria') {
      if ((b === 'a' || b === 'start') && tEstado > 1.5) {
        if (faseN + 1 < FASES.length) comecaFase(faseN + 1);
        else { estado = 'continua'; tEstado = 0; if (pontos > recorde) { recorde = pontos; novoRecorde = true; try { localStorage.setItem(CHAVE, String(recorde)); } catch (e) {} } }
      }
      return;
    }
    if (estado === 'continua' || estado === 'fim') { if ((b === 'a' || b === 'start') && tEstado > 1.2) { estado = 'titulo'; tEstado = 0; heroi = null; } return; }
    if (b === 'start') { if (estado === 'jogo') estado = 'pausa'; else if (estado === 'pausa') estado = 'jogo'; return; }
    if (estado === 'jogo') apertouHeroi(b);
  });
  IN.onPause(function () { if (estado === 'jogo') estado = 'pausa'; });

  // =========================================================
  //  DESENHO GERAL
  // =========================================================
  function desenhaEnt(e) {
    var sx = e.x - cam, sy = e.y;
    if (sx < -40 || sx > W + 40) return;
    var piscar = e.inv > 0 && e.st !== 'caido' && e.st !== 'levanta';
    if (e.st === 'morto') { if (Math.floor(relogio * 16) % 2) return; }
    var larg = e.T && e.T.dino ? 11 : (e.T && e.T.chefe ? 11 : (e.look && e.look.big ? 8 : 6));
    sombra(sx, sy, Math.max(3, larg - e.z / 8));
    var pose = poseDe(e);
    var fy = sy - e.z;
    if (e.T && e.T.dino) {
      var esc = e.tipo === 'garra' ? 1.25 : 1;
      desenhaRaptor(sx, fy, e.f, e.look, pose === 'caido' || e.st === 'morto' ? 'caido' : pose, e.fr, piscar, esc);
      if (e.T.montado && pose !== 'caido' && e.st !== 'morto') desenhaHumano(sx - e.f * 2, fy - 16, e.f, e.T.piloto, e.st === 'investida' ? 'soco' : 'idle', 0, null, piscar);
    } else {
      if (e.T && e.T.chefe) {
        g.save(); g.translate(Math.round(sx), Math.round(fy)); g.scale(1.4, 1.4);
        desenhaHumano(0, 0, e.f, e.look, e.st === 'morto' ? 'caido' : pose, e.fr, e.arma, piscar);
        g.restore();
      } else desenhaHumano(sx, fy, e.f, e.look, e.st === 'morto' ? 'caido' : pose, e.fr, e.arma, piscar);
      if (e.flash > 0) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(Math.round(sx - 6), Math.round(fy - 26), 12, 26); }
    }
    if (e.st === 'ataca' && e.ataque === 'chicote') {          // chicote do Bronco
      g.strokeStyle = '#5A3A1A'; g.lineWidth = 1; g.beginPath();
      var ox = sx + e.f * 8, oy = fy - 16;
      g.moveTo(ox, oy); g.quadraticCurveTo(ox + e.f * 18, oy - 8, ox + e.f * 38, oy + 4); g.stroke();
    }
  }

  function poseDe(e) {
    switch (e.st) {
      case 'cai': return e.z > 6 ? 'dor' : 'caido';
      case 'caido': case 'morto': return 'caido';
      case 'levanta': return 'prepara';
      case 'dor': return 'dor';
      case 'prepara': return e.T && e.T.dino ? 'prepara' : 'prepara';
      case 'ataca': return e.T && e.T.dino ? 'ataca' : (e.tipo === 'brutao' ? 'soco2' : 'soco');
      case 'investida': return 'investida';
      case 'apresenta': return e.T && e.T.dino ? 'ruge' : 'prepara';
      case 'soco': case 'soco2': case 'chute': case 'voadora': case 'especial': return e.st;
      case 'avanco': return 'soco';
      case 'pulo': return 'pulo';
      case 'pega': return 'dor';
      case 'anda': return 'anda';
      default: return e.anda ? 'anda' : 'idle';
    }
  }

  function desenhaHeroi() {
    var p = heroi, sx = p.x - cam;
    sombra(sx, p.y, Math.max(3, (p.look.big ? 8 : 6) - p.z / 8));
    var pose = poseDe(p);
    if (p.st === 'especial' && p.h.especial === 'terremoto') pose = p.espT < 0.15 ? 'prepara' : 'soco2';
    if (p.st === 'especial' && p.h.especial === 'giro') pose = 'chute';
    desenhaHumano(sx, p.y - p.z, p.f, p.look, pose, p.fr, p.arma, p.inv > 0 && p.st !== 'especial');
    if (p.st === 'especial' && p.h.especial === 'giro') {
      g.strokeStyle = 'rgba(57,255,136,.7)'; g.beginPath(); g.ellipse(sx, p.y - 10, 16, 5, 0, 0, Math.PI * 2); g.stroke();
    }
    if (p.correndo && p.st === 'anda' && Math.floor(relogio * 12) % 2) {
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(Math.round(sx - p.f * 10), p.y - 12, 4, 1); g.fillRect(Math.round(sx - p.f * 12), p.y - 7, 5, 1);
    }
  }

  function desenhaBarril(b) {
    if (b.quebrado) return;
    var sx = Math.round(b.x - cam), sy = Math.round(b.y);
    if (sx < -20 || sx > W + 20) return;
    sombra(sx, sy, 6);
    if (fase.tema === 'cidade') {
      g.fillStyle = '#3E6BB8'; g.fillRect(sx - 5, sy - 13, 10, 13);
      g.fillStyle = '#2A4A80'; g.fillRect(sx - 5, sy - 10, 10, 1); g.fillRect(sx - 5, sy - 4, 10, 1);
      g.fillStyle = '#FFD23F'; g.fillRect(sx - 2, sy - 8, 4, 2);
    } else {
      g.fillStyle = '#A8682E'; g.fillRect(sx - 6, sy - 11, 12, 11);
      g.fillStyle = '#7A4A1E'; g.fillRect(sx - 6, sy - 11, 12, 1); g.fillRect(sx - 6, sy - 6, 12, 1); g.fillRect(sx - 6, sy - 1, 12, 1);
      g.fillStyle = '#C8823A'; g.fillRect(sx - 1, sy - 10, 2, 9);
    }
  }

  function desenhaItem(it) {
    var sx = Math.round(it.x - cam), sy = Math.round(it.y - it.z);
    sombra(sx, it.y, 4);
    var pisca = it.t > 8 && Math.floor(relogio * 8) % 2;
    if (pisca) return;
    if (it.tipo === 'carne') {
      g.fillStyle = '#F4EED8'; g.fillRect(sx + 2, sy - 4, 4, 2);
      g.fillStyle = '#C8323C'; g.fillRect(sx - 5, sy - 6, 8, 6); g.fillStyle = '#E8604A'; g.fillRect(sx - 4, sy - 5, 4, 2);
    } else if (it.tipo === 'fruta') {
      g.fillStyle = '#FF8A1A'; g.fillRect(sx - 3, sy - 6, 6, 6); g.fillStyle = '#39FF88'; g.fillRect(sx, sy - 8, 2, 2);
    } else if (it.tipo === 'cano') {
      g.fillStyle = '#AEB9CF'; g.fillRect(sx - 7, sy - 3, 14, 2); g.fillStyle = '#6F7EA3'; g.fillRect(sx + 5, sy - 4, 2, 4);
    } else if (it.tipo === 'osso') {
      g.fillStyle = '#F4EED8'; g.fillRect(sx - 6, sy - 3, 12, 2); g.fillRect(sx - 7, sy - 5, 3, 2); g.fillRect(sx - 7, sy - 1, 3, 2); g.fillRect(sx + 4, sy - 5, 3, 2); g.fillRect(sx + 4, sy - 1, 3, 2);
    }
  }

  function desenhaHud() {
    g.fillStyle = COR.navy; g.fillRect(0, 0, W, HUD);
    g.fillStyle = COR.azul; g.fillRect(0, HUD - 1, W / 2, 1); g.fillStyle = COR.laranja; g.fillRect(W / 2, HUD - 1, W / 2, 1);
    // herói
    F.draw(g, heroi.h.nome, 2, 2, { cor: COR.amarelo });
    barra(2, 8, 52, heroi.hp / heroi.max, heroi.hp > 30 ? COR.verde : COR.vermelho);
    F.draw(g, 'X' + Math.max(0, vidas), 57, 8, { cor: COR.texto });
    F.draw(g, String(pontos).padStart(6, '0'), 18, 2, { cor: COR.texto });
    if (heroi.arma && heroi.arma !== heroi.h.look.arma) F.draw(g, heroi.arma.toUpperCase() + ' ' + heroi.usos, 44, 2, { cor: COR.apagado });
    // inimigo
    if (alvoHud && alvoHudT > 0 && alvoHud.hp > 0) {
      F.draw(g, alvoHud.T.nome, W - 2, 2, { cor: alvoHud.T.chefe ? COR.vermelho : COR.texto, align: 'right' });
      barra(W - 2 - 70, 8, 70, Math.max(0, alvoHud.hp) / alvoHud.max, alvoHud.T.chefe ? COR.vermelho : COR.laranja);
    }
  }

  function barra(x, y, w, f, cor) {
    g.fillStyle = '#2B2F45'; g.fillRect(x, y, w, 4);
    g.fillStyle = cor; g.fillRect(x, y, Math.round(w * clamp(f, 0, 1)), 4);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y, Math.round(w * clamp(f, 0, 1)), 1);
  }

  function desenhaEfeitos(dt) {
    efeitos.forEach(function (e) {
      e.t -= dt;
      if (e.onda) {
        e.r += (e.max - e.r) * 10 * dt;
        g.strokeStyle = 'rgba(255,210,63,' + clamp(e.t * 3, 0, 1) + ')'; g.lineWidth = 2;
        g.beginPath(); g.ellipse(e.x - cam, e.y, e.r, e.r * 0.3, 0, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1;
        return;
      }
      e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 200 * dt;
      g.fillStyle = e.cor; g.fillRect(Math.round(e.x - cam), Math.round(e.y), 2, 2);
    });
    efeitos = efeitos.filter(function (e) { return e.t > 0; });
    textos.forEach(function (t) {
      t.t -= dt; t.y -= 14 * dt;
      F.draw(g, t.txt, Math.round(t.x - cam), Math.round(t.y), { cor: t.cor, sombra: COR.navy, align: 'center' });
    });
    textos = textos.filter(function (t) { return t.t > 0; });
  }

  function painel(y, h) {
    g.fillStyle = COR.painel; g.fillRect(8, y, W - 16, h);
    g.fillStyle = COR.azul; g.fillRect(8, y, (W - 16) / 2, 1); g.fillStyle = COR.laranja; g.fillRect(W / 2, y, (W - 16) / 2, 1);
  }

  // "&" desenhado à mão (a fonte do sistema não tem esse símbolo)
  function eComercial(x, y, e, cor, sombraCor) {
    var M = ['.#.', '#.#', '.#.', '#.#', '.##'];
    [[sombraCor, 1], [cor, 0]].forEach(function (par) {
      if (!par[0]) return;
      g.fillStyle = par[0];
      M.forEach(function (lin, j) { for (var i = 0; i < 3; i++) if (lin[i] === '#') g.fillRect(x + i * e + par[1] * e, y + j * e + par[1] * e, e, e); });
    });
  }

  function desenhaTitulo() {
    var grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#2A1550'); grd.addColorStop(0.55, '#B8457A'); grd.addColorStop(1, '#FF9A4A');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = '#FFD7A0'; g.beginPath(); g.arc(80, 86, 30, 0, 6.3); g.fill();
    for (var i = 0; i < 6; i++) { g.fillStyle = '#B8457A'; g.fillRect(48, 76 + i * 5, 64, 1 + i * 0.4); }
    g.fillStyle = '#1E1530'; g.fillRect(0, 104, W, H - 104);
    // dinossauro e carro em silhueta
    desenhaRaptor(40, 112, 1, { corpo: '#1E1530', listra: '#1E1530', barriga: '#1E1530', olho: '#FF4D6D' }, 'ruge', 0, false, 1.6);
    PX = 0; PY = 0; PF = 1;
    g.fillStyle = '#1E1530'; g.fillRect(96, 96, 44, 9); g.fillRect(104, 89, 22, 7);
    g.fillStyle = '#FFD23F'; g.fillRect(138, 98, 3, 2);
    g.fillStyle = '#0A0F1C'; g.fillRect(100, 103, 9, 4); g.fillRect(126, 103, 9, 4);
    // título
    var t1 = 'MOTORS', t2 = 'DINOS';
    F.draw(g, t1, W / 2, 16, { escala: 4, cor: COR.laranja, sombra: '#5A1E00', align: 'center' });
    eComercial(W / 2 - 6, 39, 3, COR.amarelo, '#5A1E00');
    F.draw(g, t2, W / 2, 58, { escala: 4, cor: COR.verde, sombra: '#0B3D24', align: 'center' });
    if (Math.floor(relogio * 2) % 2) F.draw(g, 'APERTE START', W / 2, 118, { cor: COR.branco, align: 'center' });
    F.draw(g, 'RECORDE ' + recorde, W / 2, 128, { cor: COR.amarelo, align: 'center' });
    F.draw(g, 'GAB 3D', W / 2, 137, { cor: COR.apagado, align: 'center' });
  }

  function desenhaEscolha() {
    g.fillStyle = '#120C24'; g.fillRect(0, 0, W, H);
    F.draw(g, 'ESCOLHA SEU HEROI', W / 2, 6, { cor: COR.amarelo, escala: 1, align: 'center' });
    for (var i = 0; i < 3; i++) {
      var h = HEROIS[i], cx = 28 + i * 52, sel = i === escolha;
      g.fillStyle = sel ? '#2B2F45' : '#1A1530'; g.fillRect(cx - 22, 16, 44, 62);
      if (sel) { g.fillStyle = COR.laranja; g.fillRect(cx - 22, 16, 44, 1); g.fillRect(cx - 22, 77, 44, 1); g.fillRect(cx - 22, 16, 1, 62); g.fillRect(cx + 21, 16, 1, 62); }
      g.save(); g.translate(cx, 70); g.scale(2, 2);
      desenhaHumano(0, 0, 1, h.look, sel && Math.floor(relogio * 3) % 2 ? 'soco' : 'idle', 0, h.look.arma || null, false);
      g.restore();
      F.draw(g, h.nome, cx, 82, { cor: sel ? COR.amarelo : COR.apagado, align: 'center' });
    }
    var h2 = HEROIS[escolha];
    F.draw(g, h2.desc, W / 2, 92, { cor: COR.texto, align: 'center' });
    [['FORCA', h2.forca], ['VELOC', h2.veloc], ['ALCANCE', h2.alcance]].forEach(function (s, j) {
      F.draw(g, s[0], 34, 102 + j * 8, { cor: COR.apagado });
      for (var k = 0; k < 3; k++) { g.fillStyle = k < s[1] ? COR.verde : '#2B2F45'; g.fillRect(80 + k * 12, 102 + j * 8, 10, 5); }
    });
    F.draw(g, '< >  ESCOLHE   A  CONFIRMA', W / 2, 132, { cor: COR.apagado, align: 'center' });
  }

  function desenhaJogo(dt) {
    var tx = tremor > 0 ? Math.round(rnd(-2, 2)) : 0, ty = tremor > 0 ? Math.round(rnd(-1, 1)) : 0;
    g.save(); g.translate(tx, ty);
    desenhaCenario();
    // ordena tudo pela profundidade (y)
    var lista = [];
    barris.forEach(function (b) { if (!b.quebrado) lista.push({ y: b.y, d: function () { desenhaBarril(b); } }); });
    itens.forEach(function (it) { lista.push({ y: it.y - 1, d: function () { desenhaItem(it); } }); });
    ents.forEach(function (e) { lista.push({ y: e.y, d: function () { desenhaEnt(e); } }); });
    if (heroi) lista.push({ y: heroi.y + 0.1, d: desenhaHeroi });
    lista.sort(function (a, b) { return a.y - b.y; });
    lista.forEach(function (o) { o.d(); });
    desenhaEfeitos(dt);
    g.restore();
    desenhaHud();
    if (goT > 0 && Math.floor(relogio * 3) % 2) {
      F.draw(g, 'GO', W - 26, 40, { escala: 2, cor: COR.amarelo, sombra: COR.navy });
      g.fillStyle = COR.amarelo; g.fillRect(W - 12, 42, 6, 6); g.fillRect(W - 6, 44, 2, 2);
    }
  }

  function desenhaCartaz() {
    desenhaJogo(0);
    painel(46, 46);
    F.draw(g, fase.nome, W / 2, 54, { cor: COR.amarelo, align: 'center' });
    F.draw(g, fase.tema === 'selva' ? 'RESGATE OS DINOS DA SELVA' : 'A GANGUE FOGE PELA CIDADE', W / 2, 66, { cor: COR.texto, align: 'center' });
    if (Math.floor(relogio * 2) % 2) F.draw(g, 'APERTE A', W / 2, 80, { cor: COR.branco, align: 'center' });
  }

  // =========================================================
  //  LAÇO PRINCIPAL
  // =========================================================
  function quadro(agora) {
    var dt = Math.min(0.05, (agora - (ultimo || agora)) / 1000);
    ultimo = agora; relogio += dt; tEstado += dt;
    if (tremor > 0) tremor -= dt;
    if (goT > 0) goT -= dt;
    if (alvoHudT > 0 && alvoHudT < 900) alvoHudT -= dt;

    if (estado === 'titulo') desenhaTitulo();
    else if (estado === 'escolha') desenhaEscolha();
    else if (estado === 'cartaz') desenhaCartaz();
    else if (estado === 'jogo') {
      atualizaHeroi(dt);
      ents.forEach(function (e) { atualizaInimigo(e, dt); });
      itens.forEach(function (it) {
        it.t += dt;
        if (it.z > 0 || it.vz > 0) { it.vz -= 300 * dt; it.z = Math.max(0, it.z + it.vz * dt); if (it.z === 0) it.vz = 0; }
      });
      itens = itens.filter(function (it) { return it.t < 12; });
      if (estado === 'jogo') atualizaFase(dt);
      desenhaJogo(dt);
    } else if (estado === 'pausa') {
      desenhaJogo(0);
      painel(56, 30);
      F.draw(g, 'PAUSA', W / 2, 62, { escala: 2, cor: COR.amarelo, align: 'center' });
      F.draw(g, 'START CONTINUA', W / 2, 76, { cor: COR.texto, align: 'center' });
    } else if (estado === 'vitoria') {
      desenhaJogo(dt);
      painel(40, 56);
      F.draw(g, 'FASE CONCLUIDA!', W / 2, 48, { escala: 1, cor: COR.verde, align: 'center' });
      F.draw(g, 'OS DINOS FORAM SALVOS', W / 2, 60, { cor: COR.texto, align: 'center' });
      F.draw(g, 'PONTOS ' + pontos, W / 2, 72, { cor: COR.amarelo, align: 'center' });
      if (tEstado > 1.5 && Math.floor(relogio * 2) % 2) F.draw(g, 'APERTE A', W / 2, 84, { cor: COR.branco, align: 'center' });
    } else if (estado === 'continua') {
      g.fillStyle = '#120C24'; g.fillRect(0, 0, W, H);
      desenhaRaptor(50, 108, 1, TIPOS.raptor.look, 'ruge', 0, false, 1.4);
      g.save(); g.translate(108, 110); g.scale(1.7, 1.7); desenhaHumano(0, 0, -1, HEROIS[escolha].look, 'soco', 0, HEROIS[escolha].look.arma || null, false); g.restore();
      F.draw(g, 'PARABENS!', W / 2, 8, { escala: 2, cor: COR.amarelo, align: 'center' });
      F.draw(g, 'VOCE VENCEU A GANGUE', W / 2, 24, { cor: COR.texto, align: 'center' });
      F.draw(g, 'MAS O CHEFAO FUGIU...', W / 2, 32, { cor: COR.texto, align: 'center' });
      F.draw(g, 'CONTINUA EM BREVE!', W / 2, 42, { cor: COR.laranja, align: 'center' });
      F.draw(g, 'PONTOS ' + pontos, W / 2, 116, { cor: COR.amarelo, align: 'center' });
      if (novoRecorde) F.draw(g, 'NOVO RECORDE!', W / 2, 126, { cor: COR.verde, align: 'center' });
      if (tEstado > 1.2 && Math.floor(relogio * 2) % 2) F.draw(g, 'APERTE START', W / 2, 136, { cor: COR.branco, align: 'center' });
    } else if (estado === 'fim') {
      desenhaJogo(0);
      painel(44, 52);
      F.draw(g, 'FIM DE JOGO', W / 2, 52, { escala: 2, cor: COR.vermelho, align: 'center' });
      F.draw(g, 'PONTOS ' + pontos, W / 2, 70, { cor: COR.texto, align: 'center' });
      F.draw(g, novoRecorde ? 'NOVO RECORDE!' : 'RECORDE ' + recorde, W / 2, 80, { cor: COR.amarelo, align: 'center' });
      if (tEstado > 1.2 && Math.floor(relogio * 2) % 2) F.draw(g, 'APERTE START', W / 2, 90, { cor: COR.branco, align: 'center' });
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);

})();
