/* Masmorra 1-Bit — regras do jogo (por turnos). Usado pelo jogo e pelo verificador de salas. */
(function (raiz) {
  'use strict';
  const DIRS = { cima: [0, -1], baixo: [0, 1], esq: [-1, 0], dir: [1, 0] };
  function carregar(texto) {
    const linhas = texto.map(l => l.split(''));
    const s = { w: linhas[0].length, h: linhas.length, mapa: [], p: null, inimigos: [], caixas: [], joias: 0, pegou: 0, chaves: 0, turno: 0, aberta: false, morto: false, venceu: false, moedas: 0, passos: 0 };
    for (let y = 0; y < s.h; y++) {
      const linha = [];
      for (let x = 0; x < s.w; x++) {
        let c = linhas[y][x];
        if (c === '@') { s.p = [x, y]; c = '.'; }
        else if (c === 'h') { s.inimigos.push({ t: 'h', x, y, dx: 1, dy: 0 }); c = '.'; }
        else if (c === 'g') { s.inimigos.push({ t: 'h', x, y, dx: -1, dy: 0 }); c = '.'; }
        else if (c === 'v') { s.inimigos.push({ t: 'v', x, y, dx: 0, dy: 1 }); c = '.'; }
        else if (c === 'u') { s.inimigos.push({ t: 'v', x, y, dx: 0, dy: -1 }); c = '.'; }
        else if (c === 'c') { s.inimigos.push({ t: 'c', x, y, dx: 0, dy: 0 }); c = '.'; }
        else if (c === 'B') { s.caixas.push([x, y]); c = '.'; }
        else if (c === '*') s.joias++;
        linha.push(c);
      }
      s.mapa.push(linha);
    }
    return s;
  }
  function copiar(s) {
    return Object.assign({}, s, { mapa: s.mapa.map(l => l.slice()), p: s.p.slice(), inimigos: s.inimigos.map(e => Object.assign({}, e)), caixas: s.caixas.map(c => c.slice()) });
  }
  const cel = (s, x, y) => (y < 0 || y >= s.h || x < 0 || x >= s.w) ? '#' : s.mapa[y][x];
  const caixaEm = (s, x, y) => s.caixas.findIndex(c => c[0] === x && c[1] === y);
  const inimigoEm = (s, x, y, menos) => s.inimigos.some(e => e !== menos && e.x === x && e.y === y);
  const espinhoAlto = (s, c) => c === 'x' || (c === '^' && s.turno % 2 === 0) || (c === ';' && s.turno % 2 === 1);
  function bloqueiaInimigo(s, x, y, e) {
    const c = cel(s, x, y);
    return c === '#' || c === 'L' || c === 'E' || c === 'e' || caixaEm(s, x, y) >= 0 || inimigoEm(s, x, y, e);
  }
  // um turno. devolve { s, andou }
  function passo(s0, dirNome) {
    const d = DIRS[dirNome]; if (!d || s0.morto || s0.venceu) return { s: s0, andou: false };
    const s = copiar(s0);
    const [px, py] = s.p, nx = px + d[0], ny = py + d[1];
    let c = cel(s, nx, ny);
    if (c === '#' || c === 'E') return { s: s0, andou: false };
    if (c === 'L') { if (!s.chaves) return { s: s0, andou: false }; s.chaves--; s.mapa[ny][nx] = '.'; c = '.'; s.abriu = [nx, ny]; }
    const bi = caixaEm(s, nx, ny);
    if (bi >= 0) {
      const bx = nx + d[0], by = ny + d[1], cb = cel(s, bx, by);
      if (cb === '#' || cb === 'L' || cb === 'E' || cb === 'e' || cb === '*' || cb === 'k' || caixaEm(s, bx, by) >= 0 || inimigoEm(s, bx, by)) return { s: s0, andou: false };
      if (cb === 'O') { s.mapa[by][bx] = '.'; s.caixas.splice(bi, 1); s.encheu = [bx, by]; }   // caixa tapa o buraco
      else s.caixas[bi] = [bx, by];
    }
    if (c === 'O') return { s: s0, andou: false };       // buraco: não dá pra andar
    s.p = [nx, ny]; s.passos++;
    if (c === '*') { s.mapa[ny][nx] = '.'; s.pegou++; s.pegouAgora = 'joia'; }
    else if (c === 'k') { s.mapa[ny][nx] = '.'; s.chaves++; s.pegouAgora = 'chave'; }
    else if (c === 'o') { s.mapa[ny][nx] = '.'; s.moedas++; s.pegouAgora = 'moeda'; }
    if (!s.aberta && s.pegou >= s.joias) { s.aberta = true; for (const l of s.mapa) for (let i = 0; i < l.length; i++) if (l[i] === 'E') l[i] = 'e'; }
    if (c === 'e') { s.venceu = true; return { s, andou: true }; }
    // inimigos
    s.turno++;
    const antes = s.inimigos.map(e => [e.x, e.y]);
    for (const e of s.inimigos) {
      if (e.t === 'c') {
        if (s.turno % 2) continue;             // o perseguidor anda a cada 2 turnos
        const ddx = Math.sign(s.p[0] - e.x), ddy = Math.sign(s.p[1] - e.y);
        const ops = Math.abs(s.p[0] - e.x) >= Math.abs(s.p[1] - e.y) ? [[ddx, 0], [0, ddy]] : [[0, ddy], [ddx, 0]];
        for (const [ax, ay] of ops) { if ((ax || ay) && !bloqueiaInimigo(s, e.x + ax, e.y + ay, e)) { e.x += ax; e.y += ay; break; } }
        continue;
      }
      if (bloqueiaInimigo(s, e.x + e.dx, e.y + e.dy, e)) { e.dx = -e.dx; e.dy = -e.dy; }
      if (!bloqueiaInimigo(s, e.x + e.dx, e.y + e.dy, e)) { e.x += e.dx; e.y += e.dy; }
    }
    s.inimigos.forEach((e, i) => {
      if (e.x === s.p[0] && e.y === s.p[1]) s.morto = 'inimigo';
      if (antes[i][0] === s.p[0] && antes[i][1] === s.p[1] && e.x === px && e.y === py) s.morto = 'inimigo';
    });
    if (espinhoAlto(s, cel(s, s.p[0], s.p[1]))) s.morto = 'espinho';
    return { s, andou: true };
  }
  const API = { carregar, passo, copiar, cel, caixaEm, espinhoAlto, DIRS };
  if (typeof module !== 'undefined') module.exports = API; else raiz.Masmorra = API;
})(this);
