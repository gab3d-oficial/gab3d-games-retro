/* =========================================================
   Gab Run — corrida infinita original da Gab 3D (2026)
   Arte: "Pixel Platformer" de Kenney (www.kenney.nl), licença CC0.
   Controles: A (Espaço) pula (de novo no ar = pulo duplo) · ← → escolhe o personagem · START (Enter) pausa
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
  IMG[n].onload = IMG[n].onerror = () => { if (--faltam === 0) iniciar(); };
  IMG[n].src = 'img/' + n + '.png';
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

// ---------- recorde e personagem salvos ----------
let recorde = 0, heroi = 0;
try { recorde = +(localStorage.getItem('gabrun.recorde') || 0); heroi = +(localStorage.getItem('gabrun.heroi') || 0) % 4; } catch (e) {}
function salvar() { try { localStorage.setItem('gabrun.recorde', String(recorde)); localStorage.setItem('gabrun.heroi', String(heroi)); } catch (e) {} }
const HEROIS = [{ q: 0, nome: 'VERDINHO' }, { q: 2, nome: 'AZULÃO' }, { q: 4, nome: 'ROSINHA' }, { q: 6, nome: 'AMARELO' }];
addEventListener('pointerdown', () => { if (estado === 'jogo') toque = true; });
let toque = false;

// ---------- mundos (mudam a cada 400 m) ----------
const MUNDOS = [
  { nome: 'CAMPO', solto: [0, 1, 2, 3], topo: [20, 21, 22, 23], fundo: [6, 14, 22], deco: [124, 125, 126, 128] },
  { nome: 'DESERTO', solto: [40, 41, 42, 43], topo: [60, 61, 62, 63], fundo: [4, 12, 20], deco: [127, 127, 144] },
  { nome: 'NEVE', solto: [80, 81, 82, 83], topo: [100, 101, 102, 103], fundo: [0, 8, 16], deco: [145, 126] },
];
const MEIO = [120, 121, 122, 123], BASE = [140, 141, 142, 143];
const LH = 10;                // linhas da tela (180 / 18)
const CHAO = 8;               // linha do chão "normal"

// ---------- estado ----------
let estado = 'carregando', quadro = 0, timer = 0;
let cols, colIni, ents, parts, popups, jog, cam, vel, dist, moedas, coracoes, gerX, ultimoTopo, mundoAtual, avisoMundo;

function novoJogo() {
  cols = []; colIni = 0; ents = []; parts = []; popups = [];
  jog = { x: 60, y: (CHAO - 1) * TS + 2, w: 12, h: 16, vy: 0, chao: false, pulos: 0, invul: 0, morto: 0, anda: 0 };
  cam = { x: 0 }; vel = 2.0; dist = 0; moedas = 0; coracoes = 3;
  gerX = 0; ultimoTopo = CHAO; mundoAtual = 0; avisoMundo = 90;
  for (let i = 0; i < 26; i++) addCol(CHAO, i % 7 === 3 ? 'g' : null);    // começo tranquilo
  while (gerX < 60) gerar();
  estado = 'jogo';
}

// cada coluna: { topo: linha do chão (ou -1 = buraco), plat: linha de plataforma (ou -1), deco, mundo }
function addCol(topo, deco, plat) {
  cols.push({ topo, plat: plat === undefined ? -1 : plat, deco: deco || null, mundo: mundoDe(gerX) });
  gerX++;
}
function mundoDe(x) { return Math.floor(x / 220) % MUNDOS.length; }   // ~400 m por mundo
function col(tx) { return cols[tx - colIni]; }
function cel(tx, ty) {
  const c = col(tx);
  if (!c) return ty >= CHAO ? '#' : ' ';
  if (c.topo >= 0 && ty >= c.topo) return '#';
  if (c.plat >= 0 && ty === c.plat) return '=';
  return ' ';
}
const solido = (tx, ty) => cel(tx, ty) === '#';
const umaVia = (tx, ty) => cel(tx, ty) === '=';

// ---------- gerador de pista ----------
// O tamanho dos buracos depende da velocidade, para o pulo sempre dar.
function alcance() { return Math.floor(vel * 34 / TS); }          // tiles alcançáveis num pulo simples
function gerar() {
  const dif = Math.min(1, dist / 15000);
  const r = Math.random();
  const x0 = gerX;
  if (r < 0.22) {                          // reta com moedas em arco
    const n = 6 + (Math.random() * 6 | 0);
    for (let i = 0; i < n; i++) addCol(ultimoTopo, Math.random() < 0.15 ? 'g' : null);
    const a = x0 + 1 + (Math.random() * 2 | 0);
    for (let i = 0; i < 4; i++) ents.push(item('o', a + i, ultimoTopo - 2 - (i === 1 || i === 2 ? 1 : 0)));
  } else if (r < 0.42) {                   // buraco
    const g = Math.max(2, Math.min(alcance() - 1, 2 + Math.round(dif * 2 + Math.random())));
    for (let i = 0; i < g; i++) addCol(-1);
    ents.push(item('o', x0 + (g >> 1), ultimoTopo - 3));
    for (let i = 0; i < 3; i++) addCol(ultimoTopo);
  } else if (r < 0.54) {                   // degrau sobe/desce
    const novo = Math.max(5, Math.min(CHAO + 1, ultimoTopo + (Math.random() < 0.5 ? -1 : 1) * (1 + (Math.random() < dif * 0.5 ? 1 : 0))));
    ultimoTopo = novo;
    for (let i = 0; i < 5; i++) addCol(ultimoTopo);
  } else if (r < 0.66) {                   // espinhos
    const n = 1 + (Math.random() < 0.3 + dif * 0.4 ? 1 : 0);
    addCol(ultimoTopo); addCol(ultimoTopo);
    for (let i = 0; i < n; i++) { ents.push({ tipo: '^', x: gerX * TS, y: (ultimoTopo - 1) * TS, w: 18, h: 18, vivo: true }); addCol(ultimoTopo); }
    for (let i = 0; i < 3; i++) addCol(ultimoTopo);
  } else if (r < 0.78) {                   // inimigo no chão
    for (let i = 0; i < 6; i++) addCol(ultimoTopo);
    const tipo = Math.random() < 0.55 - dif * 0.25 ? 'e' : 'c';
    ents.push(inimigo(tipo, (x0 + 4) * TS, (ultimoTopo - 1) * TS));
    for (let i = 0; i < 3; i++) addCol(ultimoTopo);
  } else if (r < 0.87 && dist > 2000) {     // morcego no alto
    for (let i = 0; i < 7; i++) addCol(ultimoTopo);
    ents.push(inimigo('b', (x0 + 4) * TS, (ultimoTopo - 4) * TS));
  } else {                                 // buraco com plataforma no meio
    const g = Math.max(3, Math.min(alcance() + 2, 4 + Math.round(dif * 2)));
    const py = ultimoTopo - 2, meio = g >> 1;
    for (let i = 0; i < g; i++) addCol(-1, null, (i >= meio - 1 && i <= meio + 1) ? py : -1);
    for (let i = -1; i <= 1; i++) ents.push(item('o', x0 + meio + i, py - 1));
    if (Math.random() < 0.15) ents.push(item(Math.random() < 0.5 ? 'h' : '*', x0 + meio, py - 3));
    for (let i = 0; i < 3; i++) addCol(ultimoTopo);
  }
}
function item(tipo, tx, ty) { return { tipo, x: tx * TS, y: ty * TS, w: 18, h: 18, vivo: true, t: Math.random() * 60 }; }
function inimigo(tipo, x, y) {
  if (tipo === 'e') return { tipo, x: x + 2, y: y + 6, w: 14, h: 12, vx: -0.4, vy: 0, vivo: true, t: 0, pisavel: true };
  if (tipo === 'c') return { tipo, x: x + 1, y: y + 6, w: 16, h: 12, vx: -0.3, vy: 0, vivo: true, t: 0, pisavel: false };
  return { tipo: 'b', x0: x, y0: y, x, y, w: 14, h: 10, vivo: true, t: Math.random() * 100, pisavel: true };
}

// ---------- física ----------
const G = 0.32, PULO = 6.0;
function moverY(o, jogador) {
  const yAntes = o.y;
  o.y += o.vy; o.chao = false;
  const t0 = Math.floor(o.x / TS), t1 = Math.floor((o.x + o.w - 1) / TS);
  if (o.vy > 0) {
    const ty = Math.floor((o.y + o.h) / TS);
    for (let tx = t0; tx <= t1; tx++) {
      if (solido(tx, ty) || (umaVia(tx, ty) && yAntes + o.h <= ty * TS + 0.5)) { o.y = ty * TS - o.h; o.vy = 0; o.chao = true; return; }
    }
  } else if (o.vy < 0) {
    const ty = Math.floor(o.y / TS);
    for (let tx = t0; tx <= t1; tx++) if (solido(tx, ty)) { o.y = (ty + 1) * TS; o.vy = 0; return; }
  }
}
function bateuParede(o) {             // algo sólido logo à frente?
  const tx = Math.floor((o.x + o.w) / TS);
  const t0 = Math.floor(o.y / TS), t1 = Math.floor((o.y + o.h - 1) / TS);
  for (let ty = t0; ty <= t1; ty++) if (solido(tx, ty)) return tx;
  return -1;
}
function atualizarJogador() {
  const p = jog;
  if (p.morto) { p.morto++; p.vy += G; p.y += p.vy; if (p.morto > 90) fimDeJogo(); return; }
  // corre sozinho
  p.x += vel;
  const parede = bateuParede(p);
  if (parede >= 0) {
    // degrau de 1 bloco: sobe sozinho; mais alto: bate e para
    const pe = Math.floor((p.y + p.h - 1) / TS);
    if (!solido(parede, pe - 1) && p.chao) p.y = pe * TS - p.h - 0.01;
    else p.x = parede * TS - p.w - 0.01;
  }
  const pular = apertou.pula || apertou.cima || toque;
  toque = false;
  if (pular) {
    if (p.chao || p.coyote > 0) { p.vy = -PULO; p.pulos = 1; p.coyote = 0; SOM.pulo(); }
    else if (p.pulos < 2) { p.vy = -PULO * 0.85; p.pulos = 2; SOM.pulo(); parts.push({ tipo: 'poeira', x: p.x - 3, y: p.y + 6, t: 12 }); }
  }
  if (!tecla.pula && !tecla.cima && !p.impulso && p.vy < -2.4) p.vy = -2.4;   // pulo curto se soltar
  if (p.vy >= 0) p.impulso = false;
  p.vy = Math.min(p.vy + G, 7);
  moverY(p, true);
  if (p.chao) { p.pulos = 0; p.coyote = 6; p.anda += vel; } else if (p.coyote > 0) p.coyote--;
  if (p.invul > 0) p.invul--;
  if (p.y > LH * TS + 10) { coracoes = 0; morrer(); }
}
function machucar() {
  const p = jog;
  if (p.invul > 0 || p.morto) return;
  coracoes--; SOM.dano();
  if (coracoes <= 0) { morrer(); return; }
  p.invul = 80; p.vy = -4;
}
function morrer() { if (jog.morto) return; jog.morto = 1; jog.vy = -5; SOM.fim(); }
function fimDeJogo() {
  const pts = pontos();
  estado = 'fim'; timer = 0;
  if (pts > recorde) { recorde = pts; salvar(); novoRecorde = true; } else novoRecorde = false;
}
let novoRecorde = false;
function pontos() { return Math.floor(dist / 10) + moedas * 10; }

function sobrepoe(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function atualizarEnts() {
  const p = jog;
  for (const e of ents) {
    if (!e.vivo) continue;
    e.t = (e.t || 0) + 1;
    if (e.x < cam.x - 60) { e.vivo = false; continue; }
    if (e.x > cam.x + W + 40) continue;
    if (e.tipo === 'e' || e.tipo === 'c') {
      if (e.esmagado) { if (--e.esmagado <= 0) e.vivo = false; continue; }
      e.x += e.vx;
      e.vy = Math.min(e.vy + G, 7); moverY(e, false);
      if (e.chao) {
        const frente = Math.floor((e.x - 1) / TS), abaixo = Math.floor((e.y + e.h + 2) / TS);
        if (!solido(frente, abaixo)) e.vx = Math.abs(e.vx); else if (bateuParede(e) >= 0) e.vx = -Math.abs(e.vx);
      }
    } else if (e.tipo === 'b') {
      e.x = e.x0 + Math.sin(e.t / 40) * 24; e.y = e.y0 + Math.sin(e.t / 12) * 8;
    }
    if (p.morto) continue;
    const caixa = e.tipo === 'o' || e.tipo === '*' || e.tipo === 'h' ? { x: e.x + 3, y: e.y + 3, w: 12, h: 12 }
      : e.tipo === '^' ? { x: e.x + 3, y: e.y + 10, w: 12, h: 8 } : e;
    if (!sobrepoe(p, caixa)) continue;
    if (e.tipo === 'o') { e.vivo = false; moedas++; SOM.moeda(); }
    else if (e.tipo === '*') { e.vivo = false; moedas += 10; SOM.vida(); popup('+10', e.x, e.y); }
    else if (e.tipo === 'h') { e.vivo = false; if (coracoes < 3) coracoes++; SOM.vida(); popup('+1', e.x, e.y); }
    else if (e.tipo === '^') machucar();
    else if (!e.esmagado) {
      const pisou = p.vy > 0 && (p.y + p.h) - e.y < 9;
      if (pisou && e.pisavel) {
        p.vy = -5.5; p.impulso = true; p.pulos = 1; SOM.pisa(); moedas++; popup('+1', e.x, e.y - 6);
        if (e.tipo === 'e') e.esmagado = 25; else { e.vivo = false; parts.push({ tipo: 'poeira', x: e.x, y: e.y, t: 14 }); }
      } else machucar();
    }
  }
  if (ents.length > 200) ents = ents.filter(e => e.vivo);
}
function popup(t, x, y) { popups.push({ t, x, y, v: 45 }); }

// ---------- desenho ----------
function desenharFundo() {
  const m = MUNDOS[mundoDe(Math.floor((cam.x + W / 2) / TS))];
  const f = m.fundo;
  ctx.drawImage(IMG.fundo, (f[0] % 8) * 24, Math.floor(f[0] / 8) * 24 + 2, 24, 2, 0, 0, W, H);
  const off = -((cam.x * 0.3) % 48);
  for (let x = off - 48; x < W + 48; x += 48) {
    const v = Math.floor((x - off + cam.x * 0.3) / 48) % 2 ? 1 : 0;
    const i = f[1] + v;
    ctx.drawImage(IMG.fundo, (i % 8) * 24, Math.floor(i / 8) * 24, 24, 24, Math.round(x), 70, 48, 48);
    ctx.drawImage(IMG.fundo, (f[2] % 8) * 24, Math.floor(f[2] / 8) * 24, 24, 24, Math.round(x), 118, 48, 48);
    ctx.drawImage(IMG.fundo, (f[2] % 8) * 24, Math.floor(f[2] / 8) * 24, 24, 24, Math.round(x), 166, 48, 48);
  }
}
function pecaChao(tx, ty) {
  const c = col(tx), m = MUNDOS[c ? c.mundo : 0];
  const e = solido(tx - 1, ty), d = solido(tx + 1, ty);
  const k = !e && !d ? 0 : !e ? 1 : !d ? 3 : 2;
  const cima = solido(tx, ty - 1), baixo = solido(tx, ty + 1) || ty === LH - 1;
  if (!cima) return baixo ? m.topo[k] : m.solto[k];
  return baixo ? MEIO[k] : BASE[k];
}
function desenharMapa() {
  const x0 = Math.floor(cam.x / TS), x1 = x0 + Math.ceil(W / TS) + 1;
  for (let tx = x0; tx <= x1; tx++) {
    const c = col(tx); if (!c) continue;
    const x = tx * TS - cam.x;
    if (c.topo >= 0) for (let ty = c.topo; ty < LH; ty++) tile(pecaChao(tx, ty), x, ty * TS);
    if (c.plat >= 0) tile(!umaVia(tx - 1, c.plat) ? 48 : !umaVia(tx + 1, c.plat) ? 50 : 49, x, c.plat * TS);
    if (c.deco === 'g' && c.topo > 0) { const d = MUNDOS[c.mundo].deco; tile(d[tx % d.length], x, (c.topo - 1) * TS); }
  }
}
function desenharEnts() {
  for (const e of ents) {
    if (!e.vivo) continue;
    const x = e.x - cam.x, y = e.y;
    if (x < -30 || x > W + 30) continue;
    switch (e.tipo) {
      case 'o': tile(Math.floor((e.t + quadro) / 12) % 4 === 3 ? 152 : 151, x, y + Math.sin((quadro + e.t) / 15) * 1.5); break;
      case '*': tile(67, x, y + Math.sin((quadro + e.t) / 12) * 2); break;
      case 'h': tile(44, x, y + Math.sin((quadro + e.t) / 12) * 2); break;
      case '^': tile(68, x, y); break;
      case 'e': boneco(e.esmagado ? 20 : (Math.floor(e.t / 10) % 2 ? 18 : 19), x - 5, y - 12, e.vx > 0); break;
      case 'c': boneco(15 + Math.floor(e.t / 8) % 3, x - 4, y - 12, e.vx > 0); break;
      case 'b': boneco(24 + Math.floor(e.t / 6) % 3, x - 5, y - 7, false); break;
    }
  }
  const p = jog;
  if (!(p.invul > 0 && Math.floor(p.invul / 4) % 2)) {
    const q = HEROIS[heroi].q + (!p.chao || p.morto ? 1 : Math.floor(p.anda / 10) % 2);
    boneco(q, p.x - cam.x - 6, p.y - 8, false);
  }
}
function desenharParts() {
  for (const q of parts) {
    q.t--;
    ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, q.t / 14) + ')';
    for (let k = 0; k < 5; k++) ctx.fillRect(q.x - cam.x + 9 + Math.cos(k * 1.3) * (16 - q.t), q.y + 9 + Math.sin(k * 1.3) * (16 - q.t), 2, 2);
  }
  parts = parts.filter(q => q.t > 0);
  for (const u of popups) { u.v--; u.y -= 0.5; texto(u.t, u.x - cam.x, u.y, '#fff'); }
  popups = popups.filter(u => u.v > 0);
}
function desenharHUD() {
  for (let i = 0; i < 3; i++) tile(i < coracoes ? 44 : 46, 4 + i * 15, 3);
  tile(151, 54, 3); texto('x' + moedas, 72, 9, '#fff');
  const m = Math.floor(dist / 10) + ' M';
  texto(m, W - larguraTexto(m, 2) - 6, 6, '#fff', 2);
  const r = 'RECORDE ' + recorde;
  texto(r, W - larguraTexto(r, 1) - 6, 20, '#ffd84a');
  if (avisoMundo > 0) {
    avisoMundo--;
    const n = MUNDOS[mundoAtual].nome;
    centro(n, 60, '#fff', 3);
  }
}

// ---------- telas ----------
function telaTitulo() {
  const f = MUNDOS[0].fundo;
  ctx.drawImage(IMG.fundo, (f[0] % 8) * 24, 2, 24, 2, 0, 0, W, H);
  const off = -((quadro * 1.2) % 48);
  for (let x = off - 48; x < W + 48; x += 48) {
    ctx.drawImage(IMG.fundo, ((f[1] + (Math.floor((x - off + quadro * 1.2) / 48) % 2)) % 8) * 24, Math.floor(f[1] / 8) * 24, 24, 24, Math.round(x), 70, 48, 48);
    ctx.drawImage(IMG.fundo, (f[2] % 8) * 24, Math.floor(f[2] / 8) * 24, 24, 24, Math.round(x), 118, 48, 48);
  }
  for (let x = -((quadro * 2) % 18) - 18; x < W + 18; x += 18) { tile(22, x, H - 36); tile(122, x, H - 18); }
  const tx = Math.round((W - larguraTexto('GAB RUN', 6)) / 2);
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [3, 3]]) texto1('GAB RUN', tx + dx, 16 + dy, '#5a2a0a', 6);
  texto1('GAB RUN', tx, 16, '#ff8a1a', 6);
  centro('corra, pule e bata o recorde!', 52, '#2b3550', 1);
  // escolha de personagem
  ctx.fillStyle = 'rgba(20,28,48,.7)'; ctx.fillRect(W / 2 - 74, 64, 148, 58);
  const h = HEROIS[heroi];
  boneco(h.q + (Math.floor(quadro / 8) % 2), W / 2 - 12, 70 - Math.abs(Math.sin(quadro / 10)) * 4);
  if (Math.floor(quadro / 20) % 2) { texto('<', W / 2 - 60, 80, '#ff8a1a', 2); texto('>', W / 2 + 52, 80, '#ff8a1a', 2); }
  centro(h.nome, 100, '#fff', 1);
  centro('RECORDE: ' + recorde, 111, '#ffd84a', 1);
  if (Math.floor(quadro / 25) % 2) centro('aperte A para correr', 130, '#fff', 1);
  centro('A: PULAR - NO AR, A DE NOVO: PULO DUPLO', H - 8, '#fff', 1);
}
function telaFim() {
  desenharFundo(); desenharMapa(); desenharEnts();
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 34, W, 112);
  centro('FIM DA CORRIDA', 44, '#ff5a5a', 2);
  centro('DISTÂNCIA: ' + Math.floor(dist / 10) + ' M', 66, '#fff', 1);
  centro('MOEDAS: ' + moedas + ' (x10)', 78, '#fff', 1);
  centro('PONTOS: ' + pontos(), 92, '#ffd84a', 2);
  if (novoRecorde && Math.floor(quadro / 15) % 2) centro('NOVO RECORDE!', 112, '#7dff7d', 2);
  else if (!novoRecorde) centro('RECORDE: ' + recorde, 114, '#cfd8ea', 1);
  if (timer > 50) centro('A: CORRER DE NOVO   START: MENU', 134, '#fff', 1);
}
function telaPausa() {
  desenharFundo(); desenharMapa(); desenharEnts(); desenharHUD();
  ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, W, H);
  centro('PAUSA', 70, '#fff', 3);
  centro('START: continuar', 104, '#cfd8ea', 1);
}

// ---------- laço ----------
function passo() {
  quadro++;
  switch (estado) {
    case 'titulo':
      if (apertou.esq) { heroi = (heroi + 3) % 4; salvar(); SOM.bloco(); }
      if (apertou.dir) { heroi = (heroi + 1) % 4; salvar(); SOM.bloco(); }
      if (apertou.pula || apertou.start) novoJogo();
      telaTitulo(); break;
    case 'jogo': {
      if (apertou.start && !jog.morto) { estado = 'pausa'; break; }
      if (!jog.morto) vel = Math.min(3.6, 2.0 + dist / 12000);
      atualizarJogador(); if (estado !== 'jogo') break;
      dist = Math.max(dist, jog.x - 60);
      atualizarEnts();
      cam.x = jog.x - 70;
      // gera pista à frente e apaga a de trás
      while (gerX < Math.floor((cam.x + W) / TS) + 30) gerar();
      while (colIni < Math.floor(cam.x / TS) - 4) { cols.shift(); colIni++; }
      const m = mundoDe(Math.floor(jog.x / TS));
      if (m !== mundoAtual) { mundoAtual = m; avisoMundo = 90; SOM.vida(); }
      desenharFundo(); desenharMapa(); desenharEnts(); desenharParts(); desenharHUD();
      break;
    }
    case 'pausa':
      if (apertou.start) estado = 'jogo';
      telaPausa(); break;
    case 'fim':
      timer++;
      if (timer > 50 && apertou.pula) novoJogo();
      else if (timer > 50 && apertou.start) estado = 'titulo';
      telaFim(); break;
  }
  for (const k in apertou) apertou[k] = false;
}
let ultimo = 0, acumulado = 0;
function laco(t) {
  if (!ultimo) ultimo = t;
  acumulado += Math.min(100, t - ultimo); ultimo = t;
  let n = 0;
  while (acumulado >= 1000 / 60 && n < 4) { passo(); acumulado -= 1000 / 60; n++; }
  requestAnimationFrame(laco);
}
function iniciar() { estado = 'titulo'; requestAnimationFrame(laco); }
window.__gabRun = { get estado() { return estado; }, get jog() { return jog; }, get dist() { return dist; }, get vel() { return vel; }, cel: (x, y) => cel(x, y), get ents() { return ents; }, get coracoes() { return coracoes; } };
})();
