/* =========================================================
   Gab Jump — jogo de plataforma original da Gab 3D (2026)
   Arte: "Pixel Platformer" de Kenney (www.kenney.nl), licença CC0.
   Controles: direcional anda · A (Espaço) pula · B (X) corre · START (Enter) pausa
   ========================================================= */
'use strict';
(() => {
const W = 320, H = 180, TS = 18;
const cv = document.getElementById('tela');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;

// ---------- imagens ----------
const IMG = {};
let faltam = 3;
for (const n of ['tiles', 'chars', 'fundo']) {
  IMG[n] = new Image();
  IMG[n].onload = IMG[n].onerror = () => { if (--faltam === 0) { prepararCores(); iniciar(); } };
  IMG[n].src = 'img/' + n + '.png';
}
// cores extras do Mundo 2 (a mesma arte, recolorida)
function recolorir(img, fn) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  try {
    const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const r = fn(a[i], a[i + 1], a[i + 2]); a[i] = r[0]; a[i + 1] = r[1]; a[i + 2] = r[2]; }
    x.putImageData(d, 0, 0);
  } catch (e) { return img; }
  return c;
}
function prepararCores() {
  const lum = (r, g, b) => 0.3 * r + 0.55 * g + 0.15 * b;
  IMG.fundoNoite = recolorir(IMG.fundo, (r, g, b) => { const l = lum(r, g, b); return [l * 0.18 + 8, l * 0.24 + 14, l * 0.42 + 40]; });
  IMG.fundoTarde = recolorir(IMG.fundo, (r, g, b) => [Math.min(255, r * 1.05 + 10), g * 0.72, b * 0.7 + 20]);
  IMG.fundoCastelo = recolorir(IMG.fundo, (r, g, b) => { const l = lum(r, g, b); return [l * 0.42 + 30, l * 0.18 + 10, l * 0.3 + 26]; });
  IMG.tilesCastelo = recolorir(IMG.tiles, (r, g, b) => { const l = lum(r, g, b); return [l * 0.72 + 22, l * 0.72 + 24, l * 0.8 + 34]; });
  IMG.tilesGelo = recolorir(IMG.tiles, (r, g, b) => { const l = lum(r, g, b); return [l * 0.55 + 70, l * 0.7 + 80, Math.min(255, l * 0.6 + 120)]; });
}
function tile(i, x, y, virar) {          // peça 18x18 da folha de cenário (20 por linha)
  const sx = (i % 20) * 18, sy = Math.floor(i / 20) * 18;
  x = Math.round(x); y = Math.round(y);
  if (virar) { ctx.save(); ctx.translate(x + 18, y); ctx.scale(-1, 1); ctx.drawImage(IMG.tiles, sx, sy, 18, 18, 0, 0, 18, 18); ctx.restore(); }
  else ctx.drawImage(IMG.tiles, sx, sy, 18, 18, x, y, 18, 18);
}
function boneco(i, x, y, virar, alfa) {   // personagem 24x24 (9 por linha)
  const sx = (i % 9) * 24, sy = Math.floor(i / 9) * 24;
  x = Math.round(x); y = Math.round(y);
  ctx.save();
  if (alfa !== undefined) ctx.globalAlpha = alfa;
  if (virar) { ctx.translate(x + 24, y); ctx.scale(-1, 1); ctx.drawImage(IMG.chars, sx, sy, 24, 24, 0, 0, 24, 24); }
  else ctx.drawImage(IMG.chars, sx, sy, 24, 24, x, y, 24, 24);
  ctx.restore();
}

// ---------- texto (fonte própria 3x5, com acentos) ----------
const FONTE = {
  A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',
  G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'111001001101110',K:'101101110101101',L:'100100100100111',
  M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',Q:'010101101110011',R:'110101110101101',
  S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',
  Y:'101101010010010',Z:'111001010100111','0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110',
  '4':'101101111001001','5':'111100110001110','6':'011100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001110',
  '!':'010010010000010','?':'110001010000010','.':'000000000000010',',':'000000000010100',':':'000010000010000','-':'000000111000000',
  '/':'001001010100100','x':'000101010101000','+':'000010111010000',"'":'010010000000000','(':'010100100100010',')':'010001001001010',' ':'000000000000000'
};
const MARCAS = { '\u0301':[[2,0],[1,1]], '\u0300':[[0,0],[1,1]], '\u0302':[[1,0],[0,1],[2,1]], '\u0303':[[1,0],[2,0],[0,1],[1,1]] };
function larguraTexto(s, e) { return [...s.toUpperCase().normalize('NFD')].filter(c => FONTE[c]).length * 4 * e - e; }
function texto(s, x, y, cor, e, sombra) {
  e = e || 1;
  if (sombra !== false) texto1(s, x + e, y + e, 'rgba(0,0,0,.55)', e);
  texto1(s, x, y, cor, e);
}
function texto1(s, x, y, cor, e) {
  ctx.fillStyle = cor;
  let cx = Math.round(x);
  const chars = [...s.toUpperCase().normalize('NFD')];
  for (let k = 0; k < chars.length; k++) {
    const c = chars[k], g = FONTE[c];
    if (!g) {
      if (MARCAS[c]) for (const [px, py] of MARCAS[c]) ctx.fillRect(cx - 4 * e + px * e, y - 3 * e + py * e, e, e);
      else if (c === '\u0327') { ctx.fillRect(cx - 4 * e + e, y + 5 * e, e, e); ctx.fillRect(cx - 4 * e, y + 6 * e, e, e); }
      continue;
    }
    for (let i = 0; i < 15; i++) if (g[i] === '1') ctx.fillRect(cx + (i % 3) * e, y + Math.floor(i / 3) * e, e, e);
    cx += 4 * e;
  }
}
function centro(s, y, cor, e) { texto(s, Math.round((W - larguraTexto(s, e || 1)) / 2), y, cor, e); }

// ---------- som (bipes simples) ----------
let ac = null;
function audio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
function bip(freq, dur, tipo, vol, desliza) {
  const a = audio(); if (!a || a.state !== 'running') return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = tipo || 'square'; o.frequency.setValueAtTime(freq, t);
  if (desliza) o.frequency.exponentialRampToValueAtTime(desliza, t + dur);
  g.gain.setValueAtTime(vol || 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur);
}
const SOM = {
  pulo: () => bip(320, 0.15, 'square', 0.06, 640),
  moeda: () => { bip(990, 0.06, 'square', 0.05); setTimeout(() => bip(1320, 0.12, 'square', 0.05), 60); },
  pisa: () => bip(220, 0.12, 'square', 0.08, 90),
  dano: () => bip(200, 0.3, 'sawtooth', 0.08, 60),
  bloco: () => bip(160, 0.08, 'triangle', 0.12),
  mola: () => bip(200, 0.3, 'square', 0.06, 900),
  chave: () => { bip(660, 0.1); setTimeout(() => bip(880, 0.1), 90); setTimeout(() => bip(1100, 0.15), 180); },
  vida: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => bip(f, 0.12, 'square', 0.05), i * 80)); },
  vitoria: () => { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => setTimeout(() => bip(f, 0.14, 'square', 0.06), i * 110)); },
  fim: () => { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => bip(f, 0.2, 'triangle', 0.1), i * 160)); },
};

// ---------- teclado ----------
const tecla = {}, apertou = {};
const MAPA = { ArrowLeft: 'esq', ArrowRight: 'dir', ArrowUp: 'cima', ArrowDown: 'baixo', KeyA: 'esq', KeyD: 'dir', KeyW: 'cima', KeyS: 'baixo',
  Space: 'pula', KeyZ: 'pula', KeyX: 'corre', ShiftLeft: 'corre', Enter: 'start', Escape: 'start', KeyP: 'start' };
const CODIGO = { 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 32: 'Space', 13: 'Enter', 27: 'Escape', 90: 'KeyZ', 88: 'KeyX' };
function nomeDe(e) { return MAPA[e.code] || MAPA[CODIGO[e.keyCode]]; }
addEventListener('keydown', e => { const n = nomeDe(e); if (!n) return; e.preventDefault(); if (!tecla[n]) apertou[n] = true; tecla[n] = true; audio(); });
addEventListener('keyup', e => { const n = nomeDe(e); if (!n) return; e.preventDefault(); tecla[n] = false; });
addEventListener('pointerdown', () => { audio(); if (estado === 'titulo') apertou.start = true; });
addEventListener('blur', () => { for (const k in tecla) tecla[k] = false; });

// ---------- progresso salvo ----------
let melhorFase = 0;
try { melhorFase = +(localStorage.getItem('gabjump.fase') || 0); } catch (e) {}
function salvar() { try { localStorage.setItem('gabjump.fase', String(melhorFase)); } catch (e) {} }

// ---------- temas ----------
const TEMAS = {
  grama: { solto: [0, 1, 2, 3], topo: [20, 21, 22, 23] },
  areia: { solto: [40, 41, 42, 43], topo: [60, 61, 62, 63] },
  neve:  { solto: [80, 81, 82, 83], topo: [100, 101, 102, 103] },
  gelo:  { solto: [80, 81, 82, 83], topo: [100, 101, 102, 103], folha: 'tilesGelo' },
  castelo: { solto: [40, 41, 42, 43], topo: [60, 61, 62, 63], folha: 'tilesCastelo' },
};
const MEIO = [120, 121, 122, 123], BASE = [140, 141, 142, 143];
const FUNDOS = { verde: [6, 14, 22], deserto: [4, 12, 20], neve: [0, 8, 16], nuvem: [0, 8, 16],
  noite: [6, 14, 22, 'fundoNoite', 1], tarde: [4, 12, 20, 'fundoTarde'], estrelas: [0, 8, 16, 'fundoNoite', 1], castelo: [4, 12, 20, 'fundoCastelo', 1] };
const MUNDO1 = 6;
function nomeFase(n) { return n < MUNDO1 ? '1-' + (n + 1) : '2-' + (n - MUNDO1 + 1); }
const SOLIDO = '#BC?LD', UMA_VIA = '=n';

// ---------- estado do jogo ----------
let estado = 'carregando', faseN = 0, fase = null, mapa = null, LW = 0, LH = 15;
let cam = { x: 0, y: 0 }, quadro = 0, timer = 0, menuSel = 0;
let vidas = 3, moedas = 0, coracoes = 3, temChave = false;
let jog, ents, parts, popups, chefe = null, tremor = 0;

function carregarFase(n) {
  faseN = n; fase = FASES[n];
  mapa = fase.mapa.map(r => r.split(''));
  LH = mapa.length; LW = mapa[0].length;
  ents = []; parts = []; popups = [];
  temChave = false; coracoes = 3;
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    const c = mapa[y][x], px = x * TS, py = y * TS;
    if (c === 'P') { jog = novoJogador(px + 3, py + 2); mapa[y][x] = ' '; }
    else if ('ecbtx'.includes(c)) { ents.push(novoInimigo(c, px, py)); mapa[y][x] = ' '; }
    else if (c === 'M' || c === 'V') { ents.push({ tipo: c, x: px, y: py + 4, x0: px, y0: py + 4, w: 54, h: 10, vivo: true, t: (x * 37) % 200, dx: 0 }); mapa[y][x] = ' '; }
    else if (c === 'Z') { ents.push({ tipo: 'Z', x: px, y: py - 16, w: 40, h: 34, vx: -0.7, vy: 0, vivo: true, t: 0, hp: 3, invul: 0, dir: -1 }); mapa[y][x] = ' '; }
    else if ('oh*Ks'.includes(c)) { ents.push({ tipo: c, x: px, y: py, w: 18, h: 18, vivo: true, t: Math.random() * 60 }); mapa[y][x] = ' '; }
    else if (c === 'F') { ents.push({ tipo: 'F', x: px, y: py - 36, w: 18, h: 54, vivo: true }); mapa[y][x] = ' '; }
  }
  chefe = ents.find(e => e.tipo === 'Z') || null;
  if (chefe) for (const e of ents) if (e.tipo === 'F') e.escondido = true;
  // decoração aleatória fixa
  fase.deco = {};
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) if (mapa[y][x] === 'g') fase.deco[x + ',' + y] = (x * 7 + y) % 2 ? 124 : 125;
  cam.x = Math.max(0, jog.x - 120); cam.y = alvoCamY();
  estado = 'entrada'; timer = 110;
}
function novoJogador(x, y) { return { x, y, w: 12, h: 16, vx: 0, vy: 0, chao: false, dir: 1, coyote: 0, buffer: 0, invul: 0, anda: 0, morto: 0 }; }
function novoInimigo(c, x, y) {
  const base = { tipo: c, x, y, vivo: true, t: 0, dir: -1, vx: 0, vy: 0 };
  if (c === 'e') return Object.assign(base, { w: 14, h: 12, x: x + 2, y: y + 6, vx: -0.5, pisavel: true });
  if (c === 'c') return Object.assign(base, { w: 16, h: 12, x: x + 1, y: y + 6, vx: -0.6, pisavel: false });
  if (c === 'b') return Object.assign(base, { w: 14, h: 10, x0: x, y0: y + 4, x, y: y + 4, pisavel: true, voa: true });
  if (c === 't') return Object.assign(base, { w: 18, h: 18, y0: y, fase: 'espera', pisavel: false });
  if (c === 'x') return Object.assign(base, { w: 14, h: 14, x: x + 2, y0: y + 2, y: y + 2, pisavel: false, voa: true });
  return base;
}

// ---------- mapa ----------
function cel(tx, ty) {
  if (tx < 0 || tx >= LW) return '#';
  if (ty < 0) return ' ';
  if (ty >= LH) return ' ';
  return mapa[ty][tx];
}
const ehChao = c => c === '#';
function solido(tx, ty) { return SOLIDO.includes(cel(tx, ty)); }
function umaVia(tx, ty) { return UMA_VIA.includes(cel(tx, ty)); }

// colisão em eixos separados
function moverX(o) {
  o.x += o.vx;
  const t0 = Math.floor(o.y / TS), t1 = Math.floor((o.y + o.h - 1) / TS);
  if (o.vx > 0) {
    const tx = Math.floor((o.x + o.w) / TS);
    for (let ty = t0; ty <= t1; ty++) if (solido(tx, ty)) { o.x = tx * TS - o.w - 0.01; o.bateu = 1; return; }
  } else if (o.vx < 0) {
    const tx = Math.floor(o.x / TS);
    for (let ty = t0; ty <= t1; ty++) if (solido(tx, ty)) { o.x = (tx + 1) * TS + 0.01; o.bateu = -1; return; }
  }
}
function moverY(o, ehJogador) {
  const yAntes = o.y;
  o.y += o.vy; o.chao = false;
  const t0 = Math.floor(o.x / TS), t1 = Math.floor((o.x + o.w - 1) / TS);
  if (o.vy > 0) {
    const ty = Math.floor((o.y + o.h) / TS);
    for (let tx = t0; tx <= t1; tx++) {
      if (solido(tx, ty) || (umaVia(tx, ty) && yAntes + o.h <= ty * TS + 0.5 && !(ehJogador && tecla.baixo))) {
        o.y = ty * TS - o.h; o.vy = 0; o.chao = true; return;
      }
    }
  } else if (o.vy < 0) {
    const ty = Math.floor(o.y / TS);
    for (let tx = t0; tx <= t1; tx++) if (solido(tx, ty)) {
      o.y = (ty + 1) * TS; o.vy = 0;
      if (ehJogador) baterCabeca(t0, t1, ty, o);
      return;
    }
  }
}
function baterCabeca(t0, t1, ty, o) {
  // escolhe o bloco mais perto do centro do jogador
  const cx = Math.floor((o.x + o.w / 2) / TS);
  const tx = solido(cx, ty) ? cx : (solido(t0, ty) ? t0 : t1);
  const c = cel(tx, ty);
  if (c === '?') {
    mapa[ty][tx] = 'D';
    moedas++; SOM.moeda(); ganhouMoeda();
    parts.push({ tipo: 'moedaSobe', x: tx * TS, y: ty * TS - 18, t: 24 });
    parts.push({ tipo: 'pulo', x: tx * TS, y: ty * TS, t: 8 });
  } else if (c === 'B') { SOM.bloco(); parts.push({ tipo: 'pulo', x: tx * TS, y: ty * TS, t: 8 }); }
  else SOM.bloco();
}
function ganhouMoeda() { if (moedas >= 100) { moedas -= 100; vidas++; SOM.vida(); popup('+1 VIDA', jog.x, jog.y - 10); } }
function popup(t, x, y) { popups.push({ t, x, y, v: 50 }); }

// ---------- jogador ----------
const G = 0.3, PULO = 6.0, ANDA = 1.5, CORRE = 2.3, QUEDA_MAX = 6;
function atualizarJogador() {
  const p = jog;
  if (p.morto) {
    p.morto++; p.vy += G * 0.8; p.y += p.vy;
    if (p.morto > 100) perderVida();
    return;
  }
  const max = tecla.corre ? CORRE : ANDA;
  const ac = p.chao ? 0.25 : 0.18;
  if (tecla.esq && !tecla.dir) { p.vx = Math.max(p.vx - ac, -max); p.dir = -1; }
  else if (tecla.dir && !tecla.esq) { p.vx = Math.min(p.vx + ac, max); p.dir = 1; }
  else { p.vx *= p.chao ? 0.7 : 0.88; if (Math.abs(p.vx) < 0.05) p.vx = 0; }

  if (apertou.pula) p.buffer = 7;
  if (p.chao) p.coyote = 6; else if (p.coyote > 0) p.coyote--;
  if (p.buffer > 0) {
    p.buffer--;
    if (p.coyote > 0) { p.vy = -PULO - Math.abs(p.vx) * 0.15; p.coyote = 0; p.buffer = 0; SOM.pulo(); }
  }
  if (p.vy >= 0) p.impulso = false;
  if (!tecla.pula && !p.impulso && p.vy < -2.2) p.vy = -2.2;   // pulo curto se soltar o botão
  p.vy = Math.min(p.vy + G, QUEDA_MAX);
  p.bateu = 0;
  moverX(p); moverY(p, true);
  if (p.x < 0) { p.x = 0; p.vx = 0; }
  if (p.x > LW * TS - p.w) p.x = LW * TS - p.w;
  if (p.chao && Math.abs(p.vx) > 0.2) p.anda += Math.abs(p.vx); else if (p.chao) p.anda = 0;
  if (p.invul > 0) p.invul--;

  // espinhos e água
  const cx0 = Math.floor((p.x + 2) / TS), cx1 = Math.floor((p.x + p.w - 3) / TS);
  const pe = Math.floor((p.y + p.h - 2) / TS), meio = Math.floor((p.y + p.h / 2) / TS);
  for (let tx = cx0; tx <= cx1; tx++) {
    const c1 = cel(tx, pe), c2 = cel(tx, meio);
    if (c1 === '~' || c1 === 'w' || c2 === 'w') { morrer(); return; }
    if ((c1 === '^' && (p.y + p.h) % TS > 8) || c2 === '^') machucar();
  }
  if (p.y > LH * TS + 20) morrer();
}
function machucar() {
  const p = jog;
  if (p.invul > 0 || p.morto || window.__semDano) return;
  coracoes--; SOM.dano();
  if (coracoes <= 0) { morrer(); return; }
  p.invul = 90; p.vy = -3.5; p.vx = -p.dir * 1.5;
}
function morrer() {
  const p = jog;
  if (p.morto) return;
  coracoes = 0; p.morto = 1; p.vy = -5; p.vx = 0; SOM.fim();
}
function perderVida() {
  vidas--;
  if (vidas <= 0) { estado = 'gameover'; timer = 0; return; }
  const m = moedas; carregarFase(faseN); moedas = m;
}

// ---------- inimigos e itens ----------
function sobrepoe(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function atualizarEnts() {
  const p = jog;
  for (const e of ents) {
    if (!e.vivo) continue;
    e.t++;
    if (Math.abs(e.x - p.x) > 360 && e.tipo !== 'M' && e.tipo !== 'V') continue;   // longe da tela: parado
    switch (e.tipo) {
      case 'e': case 'c': {
        if (e.esmagado) { if (--e.esmagado <= 0) e.vivo = false; continue; }
        e.vy = Math.min(e.vy + G, QUEDA_MAX);
        e.bateu = 0; moverX(e);
        if (e.bateu) e.vx = -e.vx;
        moverY(e, false);
        if (e.chao) {   // vira na beira do buraco
          const frente = e.vx > 0 ? Math.floor((e.x + e.w + 1) / TS) : Math.floor((e.x - 1) / TS);
          const abaixo = Math.floor((e.y + e.h + 2) / TS);
          if (!solido(frente, abaixo) && !umaVia(frente, abaixo)) e.vx = -e.vx;
        }
        if (e.y > LH * TS) e.vivo = false;
        break;
      }
      case 'b': e.x = e.x0 + Math.sin(e.t / 50) * 40; e.y = e.y0 + Math.sin(e.t / 13) * 10; e.dir = Math.cos(e.t / 50) > 0 ? 1 : -1; break;
      case 'x': e.y = e.y0 + (Math.sin(e.t / 40) + 1) * 18; break;
      case 't': {
        if (e.fase === 'espera') {
          if (Math.abs((p.x + p.w / 2) - (e.x + 9)) < 26 && p.y > e.y) { e.fase = 'cai'; e.vy = 0; }
        } else if (e.fase === 'cai') {
          e.vy = Math.min(e.vy + 0.5, 7); moverY(e, false);
          if (e.chao) { e.fase = 'parado'; e.espera = 40; SOM.bloco(); parts.push({ tipo: 'poeira', x: e.x, y: e.y + 12, t: 14 }); }
        } else if (e.fase === 'parado') { if (--e.espera <= 0) e.fase = 'sobe'; }
        else if (e.fase === 'sobe') { e.y -= 0.8; if (e.y <= e.y0) { e.y = e.y0; e.fase = 'espera'; } }
        break;
      }
      case 'o': case '*': case 'h': case 'K':
        if (!p.morto && sobrepoe(p, { x: e.x + 3, y: e.y + 3, w: 12, h: 12 })) pegar(e);
        continue;
      case 's':
        if (!p.morto && p.vy >= 0 && p.y + p.h <= e.y + 19 && sobrepoe(p, { x: e.x + 2, y: e.y + 8, w: 14, h: 10 })) {
          p.vy = -9.2; p.impulso = true; p.y = e.y - p.h + 6; e.aperta = 10; SOM.mola();
        }
        if (e.aperta) e.aperta--;
        continue;
      case 'F':
        if (!e.escondido && !p.morto && sobrepoe(p, e) && estado === 'jogo') vencerFase();
        continue;
      case 'M': case 'V': {
        const ax = e.x, ay = e.y;
        if (e.tipo === 'M') e.x = e.x0 + Math.sin(e.t / 70) * 54; else e.y = e.y0 + Math.sin(e.t / 70) * 45;
        e.dx = e.x - ax;
        if (!p.morto && p.vy >= 0 && p.x + p.w > e.x + 1 && p.x < e.x + e.w - 1) {
          const pe = p.y + p.h;
          if (pe >= ay - 1 && pe <= e.y + 7 && !(tecla.baixo)) { p.y = e.y - p.h; p.vy = 0; p.chao = true; const q = { x: p.x, y: p.y, w: p.w, h: p.h, vx: e.dx }; moverX(q); p.x = q.x; }
        }
        continue;
      }
      case 'Z': { atualizarChefe(e, p); continue; }
    }
    // contato com o jogador
    if (p.morto || e.esmagado) continue;
    if (sobrepoe(p, e)) {
      const pisou = p.vy > 0 && (p.y + p.h) - e.y < 9;
      if (pisou && e.pisavel) {
        p.vy = tecla.pula ? -6.5 : -4; p.impulso = true; SOM.pisa();
        if (e.tipo === 'e') { e.esmagado = 30; e.vx = 0; } else { e.vivo = false; parts.push({ tipo: 'poeira', x: e.x, y: e.y, t: 14 }); }
        moedas++; ganhouMoeda(); popup('+1', e.x, e.y - 6);
      } else machucar();
    }
  }
}
function atualizarChefe(e, p) {
  if (e.invul > 0) e.invul--;
  if (e.tonto > 0) {          // tonto depois da pisada: fica parado, sem machucar
    e.tonto--; e.vx = 0; e.vy = Math.min(e.vy + G, QUEDA_MAX); moverY(e, false);
    if (!p.morto && sobrepoe(p, e) && p.vy > 0 && (p.y + p.h) - e.y < 16 && e.invul <= 0) { e.tonto = 0; }
    else { if (sobrepoe(p, e) && p.vy > 0) { p.vy = -4; p.impulso = true; } return; }
  }
  const perto = Math.abs(e.x - p.x) < 260;
  if (!perto && !e.acordou) return;
  e.acordou = true;
  const vel = 0.55 + (3 - e.hp) * 0.25;
  if (e.chao) e.vx = (p.x + p.w / 2 < e.x + e.w / 2 ? -1 : 1) * vel;
  e.dir = e.vx > 0 ? 1 : -1;
  if (e.chao && e.t % Math.max(110, 170 - (3 - e.hp) * 30) === 0) { e.vy = -6; SOM.pulo(); }
  e.vy = Math.min(e.vy + G, QUEDA_MAX); e.bateu = 0;
  const noAr = !e.chao;
  moverX(e); moverY(e, false);
  if (noAr && e.chao) { tremor = 14; SOM.bloco(); parts.push({ tipo: 'poeira', x: e.x, y: e.y + 24, t: 14 }, { tipo: 'poeira', x: e.x + 24, y: e.y + 24, t: 14 }); }
  if (p.morto) return;
  if (sobrepoe(p, e)) {
    const pisou = p.vy > 0 && (p.y + p.h) - e.y < 16;
    if (pisou) {
      p.vy = -7; p.impulso = true;
      if (e.invul <= 0) {
        e.hp--; e.invul = 30; e.tonto = 100; SOM.pisa(); tremor = 10; popup('POW!', e.x + 8, e.y - 8);
        if (e.hp <= 0) {
          e.vivo = false; SOM.vitoria(); moedas += 20; ganhouMoeda(); popup('+20', e.x + 8, e.y);
          for (let k = 0; k < 6; k++) parts.push({ tipo: 'poeira', x: e.x + (k % 3) * 14, y: e.y + Math.floor(k / 3) * 14, t: 20 });
          for (const f of ents) if (f.tipo === 'F') { f.escondido = false; parts.push({ tipo: 'poeira', x: f.x, y: f.y + 30, t: 20 }); }
          for (const m of ents) if (m.tipo === 'e' || m.tipo === 'b') m.vivo = false;
        } else {
          const lado = e.x > LW * TS / 2 ? -1 : 1;    // chama um ajudante
          ents.push(Object.assign(novoInimigo('e', e.x + lado * 60, e.y - 40), { vx: lado * 0.5 }));
        }
      }
    } else if (e.invul < 60) machucar();
  }
}
function pegar(e) {
  e.vivo = false;
  if (e.tipo === 'o') { moedas++; SOM.moeda(); ganhouMoeda(); }
  else if (e.tipo === '*') { moedas += 10; SOM.vida(); popup('+10', e.x, e.y); ganhouMoeda(); }
  else if (e.tipo === 'h') { if (coracoes < 3) coracoes++; else { vidas++; popup('+1 VIDA', e.x, e.y); } SOM.vida(); }
  else if (e.tipo === 'K') {
    temChave = true; SOM.chave(); popup('CHAVE!', e.x - 6, e.y);
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) if (mapa[y][x] === 'L') { mapa[y][x] = ' '; parts.push({ tipo: 'poeira', x: x * TS, y: y * TS, t: 18 }); }
  }
}
function vencerFase() {
  estado = 'vitoria'; timer = 150; SOM.vitoria();
  if (faseN + 1 > melhorFase) { melhorFase = Math.min(faseN + 1, FASES.length - 1); salvar(); }
}

// ---------- câmera ----------
function alvoCamY() { return Math.max(0, Math.min(LH * TS - H, jog.y - 100)); }
function atualizarCam() {
  const alvoX = Math.max(0, Math.min(LW * TS - W, jog.x + jog.w / 2 - W / 2 + jog.dir * 24));
  cam.x += (alvoX - cam.x) * 0.12;
  cam.y += (alvoCamY() - cam.y) * 0.1;
}

// ---------- desenho ----------
function desenharFundo() {
  const f = FUNDOS[fase.fundo] || FUNDOS.verde, FD = IMG[f[3]] || IMG.fundo;
  const sx = (f[0] % 8) * 24, sy = Math.floor(f[0] / 8) * 24;
  // céu
  ctx.drawImage(FD, sx, sy + 2, 24, 2, 0, 0, W, H);
  if (f[4]) {
    for (let i = 0; i < 46; i++) { const ex = ((i * 71 - cam.x * 0.05) % W + W) % W, ey = (i * 29) % 70; ctx.fillStyle = (i + Math.floor(quadro / 20)) % 7 ? '#dfe8ff' : '#ffffff'; ctx.fillRect(Math.round(ex), ey, 1, 1); }
    ctx.fillStyle = fase.fundo === 'castelo' ? '#ffb0a0' : '#fff6cf'; ctx.beginPath(); ctx.arc(250, 26, 10, 0, 7); ctx.fill();
  }
  const off = -((cam.x * 0.35) % 48);
  const linhaY = Math.round(62 - (cam.y - (LH * TS - H)) * 0.25);
  for (let x = off - 48; x < W + 48; x += 48) {
    const v = Math.floor((x - off + cam.x * 0.35) / 48) % 2 ? 1 : 0;
    const i = f[1] + v, ix = (i % 8) * 24, iy = Math.floor(i / 8) * 24;
    ctx.drawImage(FD, ix, iy, 24, 24, Math.round(x), linhaY, 48, 48);
    const j = f[2], jx = (j % 8) * 24, jy = Math.floor(j / 8) * 24;
    for (let y = linhaY + 48; y < H; y += 48) ctx.drawImage(FD, jx, jy, 24, 24, Math.round(x), y, 48, 48);
  }
}
function pecaChao(tx, ty) {
  const t = TEMAS[fase.tema] || TEMAS.grama;
  const e = ehChao(cel(tx - 1, ty)) || tx === 0, d = ehChao(cel(tx + 1, ty)) || tx === LW - 1;
  const col = !e && !d ? 0 : !e ? 1 : !d ? 3 : 2;
  const cima = ehChao(cel(tx, ty - 1)), baixo = ehChao(cel(tx, ty + 1)) || ty === LH - 1;
  if (!cima) return baixo ? t.topo[col] : t.solto[col];
  return baixo ? MEIO[col] : BASE[col];
}
function desenharMapa() {
  const x0 = Math.floor(cam.x / TS), x1 = Math.ceil((cam.x + W) / TS);
  const y0 = Math.floor(cam.y / TS), y1 = Math.ceil((cam.y + H) / TS);
  const nuvem = fase.fundo === 'nuvem';
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const c = cel(tx, ty); if (c === ' ' || tx < 0 || tx >= LW) continue;
    const x = tx * TS - cam.x, y = ty * TS - cam.y;
    let i = -1;
    switch (c) {
      case '#': i = pecaChao(tx, ty); break;
      case 'B': i = 6; break;
      case 'C': i = 26; break;
      case '?': i = 10; break;
      case 'D': i = 29; break;
      case 'L': i = 28; break;
      case '^': i = 68; break;
      case '~': i = 33 + ((tx + Math.floor(quadro / 20)) % 3); break;
      case 'w': i = 53 + (tx % 3); break;
      case '=': i = !umaVia(tx - 1, ty) ? 48 : !umaVia(tx + 1, ty) ? 50 : 49; break;
      case 'n': i = !umaVia(tx - 1, ty) ? 153 : !umaVia(tx + 1, ty) ? 155 : 154; break;
      case 'g': i = fase.deco[tx + ',' + ty] || 124; break;
      case 'T': i = 126; break; case 'y': i = 127; break; case 'm': i = 128; break;
      case 'S': i = 145; break; case '>': i = 88; break;
    }
    if (i >= 0) { if (c === '#' && (TEMAS[fase.tema] || {}).folha) tileDe(IMG[TEMAS[fase.tema].folha], i, x, y); else tile(i, x, y); }
  }
}
function tileDe(img, i, x, y) { ctx.drawImage(img, (i % 20) * 18, Math.floor(i / 20) * 18, 18, 18, Math.round(x), Math.round(y), 18, 18); }
function desenharEnts() {
  const p = jog;
  for (const e of ents) {
    if (!e.vivo) continue;
    const x = e.x - cam.x, y = e.y - cam.y;
    if (x < -60 || x > W + 60) continue;
    switch (e.tipo) {
      case 'o': tile(Math.floor((e.t + quadro) / 12) % 4 === 3 ? 152 : 151, x, y + Math.sin((quadro + e.t) / 15) * 1.5); break;
      case '*': tile(67, x, y + Math.sin((quadro + e.t) / 12) * 2); break;
      case 'h': tile(44, x, y + Math.sin((quadro + e.t) / 12) * 2); break;
      case 'K': tile(27, x, y + Math.sin((quadro + e.t) / 12) * 2); break;
      case 's': tile(e.aperta ? 107 : 108, x, y); break;
      case 'M': case 'V': {
        const nuv = fase.fundo === 'nuvem' || fase.fundo === 'estrelas';
        const a = nuv ? 153 : 48;
        tile(a, x, y - 4); tile(a + 1, x + 18, y - 4); tile(a + 2, x + 36, y - 4); break;
      }
      case 'Z': {
        if (e.invul > 0 && Math.floor(e.invul / 4) % 2) break;
        if (e.tonto > 0) { ctx.fillStyle = '#ffd84a'; for (let k = 0; k < 3; k++) { const a = quadro / 8 + k * 2.1; ctx.fillRect(Math.round(x + 20 + Math.cos(a) * 16), Math.round(y - 22 + Math.sin(a) * 4), 2, 2); } }
        const q = !e.chao ? 20 : (Math.floor(e.t / 10) % 2 ? 18 : 19), sxq = (q % 9) * 24, syq = Math.floor(q / 9) * 24;
        ctx.save(); ctx.translate(Math.round(x - 16 + (e.dir > 0 ? 72 : 0)), Math.round(y - 38)); if (e.dir > 0) ctx.scale(-1, 1);
        ctx.drawImage(IMG.chars, sxq, syq, 24, 24, 0, 0, 72, 72); ctx.restore();
        // coroa
        const cx = Math.round(x + 8), cy = Math.round(y - 10 + (q === 20 ? 8 : 0));
        ctx.fillStyle = '#5a3a00'; ctx.fillRect(cx - 1, cy - 1, 26, 9);
        ctx.fillStyle = '#ffd84a'; ctx.fillRect(cx, cy + 3, 24, 5);
        for (let k = 0; k < 3; k++) ctx.fillRect(cx + k * 10, cy - 3 + (k === 1 ? -2 : 0), 4, 6 + (k === 1 ? 2 : 0));
        ctx.fillStyle = '#ff4d6d'; ctx.fillRect(cx + 11, cy + 4, 2, 2);
        break;
      }
      case 'F':
        if (e.escondido) break;
        tile(131, x, y + 18); tile(131, x, y + 36);
        tile(Math.floor(quadro / 15) % 2 ? 111 : 112, x, y);
        break;
      case 'e': boneco(e.esmagado ? 20 : (Math.floor(e.t / 10) % 2 ? 18 : 19), x - 5, y - 12, e.vx > 0); break;
      case 'c': boneco(15 + Math.floor(e.t / 8) % 3, x - 4, y - 12, e.vx > 0); break;
      case 'b': boneco(24 + Math.floor(e.t / 6) % 3, x - 5, y - 7, e.dir > 0); break;
      case 'x': boneco(8, x - 5, y - 5); break;
      case 't': boneco(e.fase === 'espera' ? 11 : 12, x - 3, y - 6); break;
    }
  }
  // jogador
  if (!(p.invul > 0 && Math.floor(p.invul / 4) % 2)) {
    const quadroJ = !p.chao || p.morto ? 1 : (Math.floor(p.anda / 9) % 2);
    boneco(quadroJ, p.x - cam.x - 6, p.y - cam.y - 8, p.dir < 0);
  }
}
function desenharParts() {
  for (const q of parts) {
    q.t--;
    const x = q.x - cam.x, y = q.y - cam.y;
    if (q.tipo === 'moedaSobe') { tile(151, x, y - (24 - q.t)); }
    else if (q.tipo === 'poeira') { ctx.fillStyle = 'rgba(255,255,255,' + q.t / 14 + ')'; for (let k = 0; k < 5; k++) ctx.fillRect(x + 9 + Math.cos(k * 1.3) * (16 - q.t), y + 9 + Math.sin(k * 1.3) * (16 - q.t), 2, 2); }
  }
  parts = parts.filter(q => q.t > 0);
  for (const u of popups) { u.v--; u.y -= 0.5; texto(u.t, u.x - cam.x, u.y - cam.y, '#fff'); }
  popups = popups.filter(u => u.v > 0);
}
function desenharHUD() {
  for (let i = 0; i < 3; i++) tile(i < coracoes ? 44 : 46, 4 + i * 15, 3);
  tile(151, 58, 3); texto('x' + String(moedas).padStart(2, '0'), 76, 9, '#fff');
  boneco(0, 110, -1); texto('x' + vidas, 132, 9, '#fff');
  if (temChave) tile(27, 154, 3);
  const n = 'FASE ' + nomeFase(faseN);
  texto(n, W - larguraTexto(n, 1) - 6, 9, '#fff');
}
function desenharFase() {
  ctx.save();
  if (tremor > 0) { tremor--; ctx.translate(Math.round(Math.sin(tremor * 2.3) * 2), Math.round(Math.cos(tremor * 1.7) * 2)); }
  desenharFundo(); desenharMapa(); desenharEnts(); desenharParts();
  ctx.restore(); desenharHUD();
  if (chefe && chefe.acordou && chefe.vivo) {
    ctx.fillStyle = 'rgba(20,10,30,.75)'; ctx.fillRect(W / 2 - 50, H - 18, 100, 14);
    texto('REI BLOB', W / 2 - 44, H - 13, '#ffd84a');
    for (let i = 0; i < 3; i++) tile(i < chefe.hp ? 44 : 46, W / 2 + 0 + i * 15, H - 20);
  }
}

// ---------- telas ----------
function telaTitulo() {
  // cenário de fundo animado
  ctx.fillStyle = '#cfefff'; ctx.fillRect(0, 0, W, H);
  const f = FUNDOS.verde;
  for (let x = -((quadro * 0.4) % 48) - 48; x < W + 48; x += 48) {
    const i = f[1] + (Math.floor((x + quadro * 0.4) / 48) % 2 ? 1 : 0);
    ctx.drawImage(IMG.fundo, (i % 8) * 24, Math.floor(i / 8) * 24, 24, 24, Math.round(x), 80, 48, 48);
    ctx.drawImage(IMG.fundo, (f[2] % 8) * 24, Math.floor(f[2] / 8) * 24, 24, 24, Math.round(x), 128, 48, 48);
  }
  for (let x = 0; x < W; x += 18) { tile(22, x, H - 30); tile(122, x, H - 12); }
  // título grande
  const tx = Math.round((W - larguraTexto('GAB JUMP', 5)) / 2);
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [3, 3]]) texto1('GAB JUMP', tx + dx, 24 + dy, '#5a2a0a', 5);
  texto1('GAB JUMP', tx, 24, '#ff8a1a', 5);
  centro('uma aventura gab 3d', 62, '#2b3550', 1);
  // personagens
  const pul = Math.abs(Math.sin(quadro / 18)) * 18;
  boneco(Math.floor(quadro / 12) % 2, 150, H - 54 - pul);
  boneco(18 + Math.floor(quadro / 10) % 2, 210 - (quadro * 0.5 % 60), H - 54);
  tile(151, 110, 96 + Math.sin(quadro / 10) * 3); tile(151, 196, 92 + Math.sin(quadro / 10 + 1) * 3);
  // menu
  const ops = melhorFase > 0 ? ['NOVO JOGO', 'CONTINUAR (FASE ' + nomeFase(melhorFase) + ')'] : ['COMEÇAR'];
  if (menuSel >= ops.length) menuSel = 0;
  ctx.fillStyle = 'rgba(20,28,48,.72)'; ctx.fillRect(W / 2 - 70, 94, 140, 8 + ops.length * 12);
  ops.forEach((o, i) => {
    const y = 100 + i * 12, cor = i === menuSel ? '#fff' : '#cfd8ea';
    centro(o, y, cor, 1);
    if (i === menuSel && Math.floor(quadro / 15) % 2) texto('>', Math.round((W - larguraTexto(o, 1)) / 2) - 10, y, '#ff8a1a');
  });
  centro('A: PULAR   B: CORRER   START: PAUSA', H - 8, '#fff', 1);
}
function telaEntrada() {
  ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, W, H);
  if (faseN >= MUNDO1) centro('MUNDO 2', 30, '#7fd4ff', 2);
  centro('FASE ' + nomeFase(faseN), 56, '#ff8a1a', 3);
  centro(fase.nome, 84, '#fff', 2);
  boneco(0, W / 2 - 30, 112); texto('x ' + vidas, W / 2, 121, '#fff', 1);
}
function telaVitoria() {
  desenharFase();
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 60, W, 60);
  if (faseN === MUNDO1 - 1) { centro('MUNDO 1 COMPLETO!', 72, '#ffd84a', 2); centro('agora: MUNDO 2!', 108, '#7fd4ff', 1); }
  else if (faseN === FASES.length - 1) centro('O REI BLOB CAIU!', 72, '#ffd84a', 2);
  else centro('FASE COMPLETA!', 72, '#ffd84a', 2);
  centro('MOEDAS: ' + moedas, 96, '#fff', 1);
}
function telaFinal() {
  ctx.fillStyle = '#0f1f3a'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = '#fff'; ctx.fillRect((i * 53 + quadro) % W, (i * 37) % H, 1, 1); }
  centro('PARABÉNS!', 30, '#ffd84a', 4);
  centro('você venceu os 2 mundos e o rei blob!', 70, '#fff', 1);
  centro('MOEDAS: ' + moedas, 88, '#fff', 1);
  boneco(Math.floor(quadro / 12) % 2, W / 2 - 12, 104 - Math.abs(Math.sin(quadro / 15)) * 12);
  centro('jogo gab 3d · arte kenney.nl', 146, '#9fb3d9', 1);
  centro('aperte START', 162, '#ff8a1a', 1);
}
function telaGameOver() {
  ctx.fillStyle = '#1a0f14'; ctx.fillRect(0, 0, W, H);
  centro('FIM DE JOGO', 60, '#ff5a5a', 3);
  centro('aperte START para tentar de novo', 104, '#fff', 1);
}
function telaPausa() {
  desenharFase();
  ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, W, H);
  centro('PAUSA', 70, '#fff', 3);
  centro('START: continuar', 104, '#cfd8ea', 1);
}

// ---------- laço principal ----------
function passo() {
  quadro++;
  switch (estado) {
    case 'titulo': {
      const n = melhorFase > 0 ? 2 : 1;
      if (apertou.cima || apertou.baixo) menuSel = (menuSel + 1) % n;
      if (apertou.start || apertou.pula) {
        vidas = 3; moedas = 0;
        carregarFase(menuSel === 1 ? melhorFase : 0);
      }
      telaTitulo(); break;
    }
    case 'entrada':
      if (--timer <= 0 || (timer < 80 && (apertou.start || apertou.pula))) estado = 'jogo';
      telaEntrada(); break;
    case 'jogo':
      if (apertou.start && !jog.morto) { estado = 'pausa'; break; }
      atualizarJogador(); if (estado !== 'jogo') break;
      atualizarEnts(); atualizarCam(); desenharFase(); break;
    case 'pausa':
      if (apertou.start) estado = 'jogo';
      telaPausa(); break;
    case 'vitoria':
      if (--timer <= 0) {
        if (faseN + 1 < FASES.length) { const m = moedas; carregarFase(faseN + 1); moedas = m; }
        else { estado = 'final'; melhorFase = 0; salvar(); }
      }
      if (estado === 'vitoria') telaVitoria(); else if (estado === 'entrada') telaEntrada();
      break;
    case 'gameover':
      timer++;
      if (timer > 40 && (apertou.start || apertou.pula)) { estado = 'titulo'; menuSel = melhorFase > 0 ? 1 : 0; }
      telaGameOver(); break;
    case 'final':
      if (apertou.start) estado = 'titulo';
      telaFinal(); break;
  }
  for (const k in apertou) apertou[k] = false;
}
let ultimo = 0, acumulado = 0;
function laco(t) {
  // passo fixo de 60 por segundo, mesmo em telas de 90/120 Hz
  if (!ultimo) ultimo = t;
  acumulado += Math.min(100, t - ultimo); ultimo = t;
  let n = 0;
  while (acumulado >= 1000 / 60 && n < 4) { if (!window.__gabParado) passo(); acumulado -= 1000 / 60; n++; }
  requestAnimationFrame(laco);
}
function iniciar() { estado = 'titulo'; requestAnimationFrame(laco); }
window.__gabJump = { get estado() { return estado; }, get jog() { return jog; }, carregarFase, get fase() { return faseN; }, get mapa() { return mapa; }, get ents() { return ents; }, get vidas() { return vidas; }, set vidas(v) { vidas = v; }, get chefe() { return chefe; },
  // ganchos de teste (só usados pelo robô de testes)
  teste: { passo, tecla, apertou,
    foto: () => JSON.stringify({ jog, ents, mapa, estado, timer, coracoes, temChave, moedas, vidas }),
    volta: (t) => { const o = JSON.parse(t); jog = o.jog; ents = o.ents; mapa = o.mapa; estado = o.estado; timer = o.timer; coracoes = o.coracoes; temChave = o.temChave; moedas = o.moedas; vidas = o.vidas; chefe = ents.find(e => e.tipo === 'Z') || null; },
    get coracoes() { return coracoes; } } };
})();
